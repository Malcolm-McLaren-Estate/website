import { archiveSets, flatten } from './archive-items.js';
import { appleTrack } from './apple-track.js';
import { mediaUrl } from './content.js';

const MAX_IMAGES = 12;
const counts = [...document.querySelectorAll('.gallery__count[data-category]')];
const strips = [...document.querySelectorAll('.gallery__category-strip[data-category]')];

const image = ({ kind, slug, item }) => {
  const img = document.createElement('img');
  img.className = 'gallery__category-image';
  img.alt = '';
  img.loading = 'lazy';
  if (item.apple && !item.poster) appleTrack(item.apple).then(({ cover }) => { img.src = cover; });
  else img.src = mediaUrl('', `${kind}/${slug}`, item.poster || item.src);
  return img;
};

if (counts.length || strips.length) {
  archiveSets('').then((sets) => {
    counts.forEach((count) => {
      const n = flatten(sets, count.dataset.category).length;
      count.textContent = `${n} ${n === 1 ? 'file' : 'files'}`;
    });
    strips.forEach((strip) => {
      const items = flatten(sets, strip.dataset.category).slice(0, MAX_IMAGES);
      if (items.length) strip.replaceChildren(...items.map(image));
    });
  });
}
