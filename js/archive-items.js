import { loadData } from './content.js';

export const loadSet = (root, kind, slug) => loadData(root, `data/${kind}/${slug}.json`)
  .then((data) => ({ kind, slug, data, media: data.media || [] }));

export const archiveSets = (root) => Promise.all([loadData(root, 'data/eras.json'), loadData(root, 'data/works.json')])
  .then(([eras, works]) => Promise.all([
    ...eras.map((entry) => loadSet(root, 'eras', entry.slug)),
    ...works.projects.filter((entry) => entry.hasPage).map((entry) => loadSet(root, 'works', entry.slug)),
  ]));

export const flatten = (sets, category) => {
  const seen = new Set();
  return sets.flatMap(({ kind, slug, data, media }) => media
    .filter((item) => {
      if (seen.has(item.id) || (category && ![].concat(item.category).includes(category))) return false;
      seen.add(item.id);
      return true;
    })
    .map((item) => ({ kind, slug, data, item })));
};
