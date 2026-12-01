const endpoint = 'https://rlii86l6.apicdn.sanity.io/v2025-08-15/data/query/production';

const readFlag = () => {
  const value = new URLSearchParams(location.search).get('cms');
  let chosen = value;
  try {
    if (value) sessionStorage.setItem('cms', value);
    chosen = value || sessionStorage.getItem('cms');
  } catch {
    chosen = value;
  }
  return chosen ? chosen === 'on' : !location.hostname.endsWith('github.io');
};

export const cms = readFlag();

export const sanity = (query, params = {}) => {
  const url = new URL(endpoint);
  url.searchParams.set('query', query);
  Object.entries(params).forEach(([name, value]) => url.searchParams.set(`$${name}`, JSON.stringify(value)));
  return fetch(url).then((response) => response.json()).then((data) => data.result);
};

export const imageUrl = (url, width = 1600) => (url ? `${url}?w=${width}&auto=format` : '');

export const mediaUrl = (root, folder, file) => (/^https?:/.test(file) ? file : `${root}assets/images/${folder}/${file}`);

const ITEM = `{
  _id, _createdAt, "alt": coalesce(image.alt, alt, description), description, credit, types, year, vimeo, appleMusic, spotify, source,
  "image": image.asset->url, "ratio": image.asset->metadata.dimensions.aspectRatio
}`;

const itemId = (id) => id.replace(/^item-/, '');

const toMedia = (doc) => {
  const media = {
    id: itemId(doc._id),
    alt: doc.alt || '',
    description: doc.description || '',
    credit: doc.credit || '',
    category: (doc.types || []).length > 1 ? doc.types : (doc.types || ['images'])[0],
  };
  const picture = imageUrl(doc.image);
  const vimeo = doc.vimeo?.match(/vimeo\.com\/(\d+)(?:\/([\w]+))?/);
  if (vimeo) {
    media.type = 'video';
    media.vimeo = vimeo[1];
    if (vimeo[2]) media.vimeoHash = vimeo[2];
    media.poster = picture;
    media.src = picture;
    if (doc.ratio) media.ratio = `${doc.ratio} / 1`;
  } else if ((doc.types || []).includes('audio')) {
    media.type = 'audio';
    const apple = doc.appleMusic?.match(/(\d+)(?:\?.*)?$/);
    if (apple) media.apple = apple[1];
    if (picture) media.poster = picture;
  } else {
    media.src = picture;
  }
  if (doc.spotify) media.spotify = doc.spotify;
  if (doc.source?.url) media.source = { href: doc.source.url, text: doc.source.text || doc.source.url };
  return media;
};

const sortItems = (items, order = []) => {
  const position = (doc) => {
    const index = order.indexOf(doc._id);
    return index < 0 ? Infinity : index;
  };
  return [...items].sort((a, b) => position(a) - position(b)
    || (a.year ?? Infinity) - (b.year ?? Infinity)
    || a._createdAt.localeCompare(b._createdAt));
};

const toParagraphs = (blocks = [], links) => blocks
  .filter((block) => block._type === 'block')
  .map((block) => block.children.map((span) => {
    const marks = span.marks || [];
    const photos = marks.map((mark) => (block.markDefs || []).find((def) => def._key === mark)).find((def) => def?._type === 'photos');
    let text = marks.includes('em') ? `*${span.text}*` : span.text;
    if (photos) {
      links[photos._key] = (photos.items || []).map((ref) => itemId(ref._ref));
      text = `[${span.text}](${photos._key})`;
    }
    return text;
  }).join(''));

const loadEras = () => sanity('*[_type == "era"] | order(order asc){"slug": slug.current, years, title, "hasPage": hasPage != false}');

const loadEra = (slug) => sanity(`*[_type == "era" && slug.current == $slug][0]{
  title, years, "slug": slug.current, hasPage, intro,
  events[]{date, text, "highlight": highlight._ref},
  "introPhoto": introPhoto._ref,
  "items": *[_type == "archiveItem" && era._ref == ^._id] ${ITEM}
}`, { slug }).then((era) => {
  if (!era) return { media: [], events: [] };
  const links = {};
  const events = (era.events || []).map((event) => ({ date: event.date, text: toParagraphs(event.text, links) }));
  return {
    slug: era.slug,
    years: era.years,
    title: era.title,
    intro: era.intro || '',
    events,
    links,
    keyImages: [
      ...(era.introPhoto ? [{ media: itemId(era.introPhoto), at: '' }] : []),
      ...(era.events || []).filter((event) => event.highlight).map((event) => ({ media: itemId(event.highlight), at: event.date })),
    ],
    media: sortItems(era.items || [], era.order || []).map(toMedia),
  };
});

const loadWorks = (root) => Promise.all([
  fetch(`${root}data/works.json`).then((response) => response.json()),
  sanity('*[_type == "work"]{"slug": slug.current, title, type, years, fields, "hasPage": hasPage != false, "cover": cover.asset->url}'),
]).then(([local, works]) => {
  const localOrder = local.projects.map((project) => project.slug);
  const position = (slug) => (localOrder.includes(slug) ? localOrder.indexOf(slug) : Infinity);
  return {
    fields: local.fields,
    projects: works
      .sort((a, b) => position(a.slug) - position(b.slug))
      .map(({ cover, ...work }) => ({
        ...work,
        fields: work.fields || [],
        image: cover ? `${cover}?w=800&auto=format` : undefined,
      })),
  };
});

const loadWork = (slug) => sanity(`*[_type == "work" && slug.current == $slug][0]{
  title, years, "slug": slug.current, "era": era->slug.current, fields,
  "order": highlights[]._ref,
  "items": *[_type == "archiveItem" && ^._id in works[]._ref] ${ITEM}
}`, { slug }).then((work) => (work ? {
  slug: work.slug,
  title: work.title,
  years: work.years,
  era: work.era,
  field: (work.fields || [])[0],
  media: sortItems(work.items || [], work.order || []).map(toMedia),
} : { media: [] }));

const cache = {};

const fromSanity = (root, path) => {
  const era = path.match(/^data\/eras\/([\w-]+)\.json$/);
  const work = path.match(/^data\/works\/([\w-]+)\.json$/);
  if (path === 'data/eras.json') return loadEras();
  if (path === 'data/works.json') return loadWorks(root);
  if (era) return loadEra(era[1]);
  if (work) return loadWork(work[1]);
  return fetch(`${root}${path}`).then((response) => (response.ok ? response.json() : {}));
};

export const loadData = (root, path) => {
  if (!cms) return fetch(`${root}${path}`).then((response) => (response.ok ? response.json() : {}));
  cache[path] ||= fromSanity(root, path);
  return cache[path];
};
