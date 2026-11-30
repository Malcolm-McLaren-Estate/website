import { cms, sanity, imageUrl, loadData } from './content.js';

const element = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const plain = (blocks = []) => blocks
  .filter((block) => block._type === 'block')
  .map((block) => block.children.map((span) => span.text).join(''));

const rich = (block, className) => {
  const paragraph = element('p', className);
  const defs = Object.fromEntries((block.markDefs || []).map((def) => [def._key, def]));
  block.children.forEach((span) => {
    let node = document.createTextNode(span.text);
    (span.marks || []).forEach((mark) => {
      const def = defs[mark];
      const wrap = def?._type === 'link' ? element('a') : ['em', 'strong'].includes(mark) ? element(mark) : null;
      if (!wrap) return;
      if (def) wrap.href = def.href;
      wrap.append(node);
      node = wrap;
    });
    paragraph.append(node);
  });
  return paragraph;
};

let pages = null;
const pageData = () => {
  pages ||= sanity(`{
    "hero": *[_id == "hero"][0].slides[]{"alt": coalesce(alt, caption), caption, "image": image.asset->url, "phone": phoneImage.asset->url},
    "news": *[_type == "news"] | order(date desc){title, text, "links": links[]{text, url}, "image": image.asset->url},
    "bio": *[_id == "biography"][0]{"portraitAlt": coalesce(portraitAlt, "Malcolm McLaren"), "portrait": portrait.asset->url, text},
    "quotes": *[_type == "quote"] | order(order asc){text, source, link, section},
    "eras": *[_type == "era"] | order(order asc){"slug": slug.current, title, years, intro, "hasPage": hasPage != false, "cover": cover.asset->url, "coverAlt": coalesce(cover.alt, title)}
  }`).catch(() => ({}));
  return pages;
};

const done = Promise.resolve();

export const fillHero = () => {
  const box = document.querySelector('.hero__slides');
  if (!cms || !box) return done;
  return pageData().then(({ hero }) => {
    if (!hero?.length) return;
    box.replaceChildren(...hero.map((slide, index) => {
      const picture = element('picture', 'hero__picture');
      if (slide.phone) {
        const source = document.createElement('source');
        source.media = '(max-width: 767px)';
        source.srcset = imageUrl(slide.phone, 1400);
        picture.append(source);
      }
      const img = element('img', `hero__image${index === 0 ? ' hero__image--active' : ''}`);
      img.src = imageUrl(slide.image, 2400);
      img.alt = slide.alt || '';
      picture.append(img);
      return picture;
    }));
    const captions = document.querySelector('.hero__captions');
    captions?.replaceChildren(...hero.map((slide, index) => (
      element('p', `hero__caption${index === 0 ? ' hero__caption--active' : ''}`, slide.caption || ''))));
  });
};

const newsArticle = (item) => {
  const article = element('article', 'event');
  if (item.image) {
    const img = element('img', 'event__image');
    img.src = imageUrl(item.image, 1200);
    img.alt = '';
    img.loading = 'lazy';
    article.append(img);
  }
  const body = element('div', 'event__body text-page__section');
  const text = element('div', 'text-page__body');
  text.append(...(item.text || []).filter((block) => block._type === 'block').map((block) => rich(block, 'text-page__text')));
  if (item.links?.length) {
    const line = element('p', 'text-page__text');
    item.links.forEach((link, index) => {
      const anchor = element('a', '', link.text);
      anchor.href = link.url;
      line.append(...(index ? [', ', anchor] : [anchor]));
    });
    text.append(line);
  }
  body.append(element('h2', 'text-page__title', item.title), text);
  article.append(body);
  return article;
};

export const fillNews = (list) => {
  if (!cms || !list) return done;
  return pageData().then(({ news }) => {
    if (news) list.replaceChildren(...news.map(newsArticle));
  });
};

const fillCurrentEvent = (news) => {
  const link = document.querySelector('.hero__news-link');
  if (link && news?.length) link.textContent = `Current event: ${news[0].title}`;
};

const fillBio = (bio) => {
  if (!bio) return;
  document.querySelectorAll('.biography__image').forEach((img) => {
    if (bio.portrait) img.src = imageUrl(bio.portrait, 1200);
    img.alt = bio.portraitAlt || '';
  });
  document.querySelectorAll('.biography__text').forEach((box) => {
    const more = box.querySelector('.biography__more');
    const onPage = Boolean(box.querySelector('[id^="bio-"]'));
    const paragraphs = plain(bio.text).map((text, index) => {
      const p = element('p', '', text);
      if (onPage) p.id = `bio-${index + 1}`;
      return p;
    });
    box.querySelectorAll('p').forEach((p) => p.remove());
    if (more) more.before(...paragraphs);
    else box.append(...paragraphs);
  });
};

const quoteFigure = (quote, index) => {
  const figure = element('figure', 'quote');
  figure.dataset.about = quote.section || 'malcolm';
  if (index !== undefined) figure.id = `quote-${index + 1}`;
  const block = element('blockquote', 'quote__text');
  block.append(element('p', '', quote.text));
  const source = element('figcaption', 'quote__source', `— ${quote.source || ''}`);
  if (quote.link?.url && quote.link.text && quote.source?.includes(quote.link.text)) {
    const [before, after] = `— ${quote.source}`.split(quote.link.text);
    const a = element('a', 'quote__link', quote.link.text);
    a.href = quote.link.url;
    source.replaceChildren(before, a, after);
  }
  figure.append(block, source);
  return figure;
};

const fillPress = (quotes) => {
  if (!quotes) return;
  const page = document.querySelector('.press__quotes');
  if (page) {
    const about = new URLSearchParams(location.search).get('about');
    page.replaceChildren(...quotes.map((quote, index) => {
      const figure = quoteFigure(quote, index);
      figure.hidden = Boolean(about) && figure.dataset.about !== about;
      return figure;
    }));
  }
  document.querySelectorAll('.press__half').forEach((half) => {
    const section = new URL(half.href).searchParams.get('about');
    const first = quotes.find((quote) => quote.section === section);
    half.querySelector('.quote')?.remove();
    if (first) half.append(quoteFigure(first));
  });
};

const setTitle = (title) => {
  if (title) document.title = `${title} – ${document.title.split(' – ').pop()}`;
};

const fillEras = (eras) => {
  if (!eras) return;
  const bySlug = Object.fromEntries(eras.map((era) => [era.slug, era]));

  const rebuild = (list, fill) => {
    const template = list?.firstElementChild;
    if (!template) return;
    list.replaceChildren(...eras.map((era) => {
      const item = template.cloneNode(true);
      fill(item, era);
      return item;
    }));
  };

  const setCover = (img, era) => {
    if (!img || !era.cover) return;
    img.src = imageUrl(era.cover, 1000);
    img.removeAttribute('srcset');
    img.alt = era.coverAlt || '';
  };

  rebuild(document.querySelector('.timeline--all .filter-list--eras'), (item, era) => {
    item.id = `era-${era.slug}`;
    item.querySelector('a').href = `timeline/${era.slug}.html`;
    setCover(item.querySelector('.filter-list__picture'), era);
    item.querySelector('.filter-list__title').textContent = era.title;
    item.querySelector('.filter-list__years').textContent = era.years || '';
    const info = item.querySelector('.filter-list__info');
    info.textContent = era.intro || '';
    info.hidden = !era.intro;
  });

  rebuild(document.querySelector('.timeline__list'), (item, era) => {
    item.querySelector('a').href = `pages/timeline/${era.slug}.html`;
    setCover(item.querySelector('.timeline__image'), era);
    item.querySelector('.timeline__period').textContent = era.years || '';
    item.querySelector('.timeline__title').replaceChildren(element('span', 'timeline__line', era.title));
  });

  const page = document.querySelector('main.era[data-era]:not(.era--project)');
  const current = page && bySlug[page.dataset.era || location.pathname.match(/\/timeline\/([\w-]+)\.html$/)?.[1]];
  if (current) {
    page.querySelector('.era__heading').textContent = current.title;
    setTitle(current.years ? `${current.years}: ${current.title}` : current.title);
  }
};

export const fillPages = () => {
  if (!cms) return done;
  return pageData().then(({ news, bio, quotes, eras }) => {
    fillEras(eras);
    fillCurrentEvent(news);
    document.querySelectorAll('main .event-list').forEach((list) => list.replaceChildren(...(news || []).map(newsArticle)));
    fillBio(bio);
    fillPress(quotes);
    document.dispatchEvent(new Event('content:ready'));
  });
};

export const fillWork = () => {
  const stack = document.querySelector('.era--project .era-stack');
  const slug = location.pathname.match(/\/works\/([\w-]+)\.html$/)?.[1];
  if (!cms || !stack || !slug) return done;
  return Promise.all([
    loadData('../../', `data/works/${slug}.json`),
    sanity('*[_type == "work" && slug.current == $slug][0]{title, intro, facts, fields, "era": era->{years, "slug": slug.current}}', { slug }),
    fetch('../../data/works.json').then((response) => response.json()).then((data) => data.fields),
  ]).then(([work, texts, fields]) => {
    if (!texts) return;
    const tag = (label, href, text) => {
      const item = element('li', '', `${label}: `);
      const link = element('a', '', text);
      link.href = href;
      item.append(link);
      return item;
    };
    const field = fields.find((entry) => entry.slug === (texts.fields || [])[0]);
    document.querySelector('.era__tags')?.replaceChildren(...[
      texts.era && tag('Era', `../timeline/${texts.era.slug}.html`, texts.era.years),
      field && tag('Type', `../works.html?field=${field.slug}#${slug}`, field.label),
    ].filter(Boolean));
    document.querySelector('.era__forward')?.setAttribute('href', `../gallery.html?work=${slug}`);
    document.querySelector('.era--project .era__close')?.setAttribute('href', `../works.html#${slug}`);
    document.querySelector('.era__heading').textContent = texts.title;
    setTitle(texts.title);
    const intro = document.querySelector('.era__intro');
    const facts = document.querySelector('.era__facts');
    if (intro) {
      intro.textContent = texts.intro || '';
      intro.hidden = !texts.intro;
    }
    if (facts) {
      facts.replaceChildren(...(texts.facts || '').split('\n').flatMap((line, index) => (index ? [element('br'), line] : [line])));
      facts.hidden = !texts.facts;
    }
    stack.replaceChildren(...work.media.map((media) => {
      const item = element('li', 'era-stack__item');
      const link = element('a', 'photo-link');
      link.href = `../detail.html?work=${slug}&photo=${media.id}`;
      const img = element('img', 'era-stack__image');
      img.src = media.poster || media.src || '';
      img.alt = media.alt;
      link.append(img);
      item.append(link);
      return item;
    }));
  });
};
