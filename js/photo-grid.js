import { appleTrack } from './apple-track.js';
import { loadSet, archiveSets, flatten } from './archive-items.js';
import { loadData, mediaUrl } from './content.js';

const main = document.querySelector('.photo-grid');

const element = (tag, className) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  return el;
};

if (main) {
  const root = main.dataset.root || '';
  const params = new URLSearchParams(window.location.search);
  const era = params.get('era');
  const work = params.get('work');
  const category = params.get('category');
  const list = main.querySelector('.photo-grid__list');
  const nav = main.querySelector('.photo-grid__nav');

  if (nav && (era || work)) nav.hidden = true;
  if (era || work) {
    document.querySelectorAll('.site-nav__link[aria-current]').forEach((link) => link.removeAttribute('aria-current'));
    document.querySelector(`.site-nav__link[href^="${work ? 'works' : 'timeline'}"]`)?.setAttribute('aria-current', 'page');
  }
  const links = nav && !nav.hidden ? [...nav.querySelectorAll('.switcher__link')] : [];
  links.forEach((link) => {
    const linkParams = new URLSearchParams();
    if (era) linkParams.set('era', era);
    if (work) linkParams.set('work', work);
    const linkCategory = new URL(link.href).searchParams.get('category');
    if (linkCategory) linkParams.set('category', linkCategory);
    link.href = linkParams.size ? `?${linkParams}` : '?';
    if ((linkCategory || null) === category) link.setAttribute('aria-current', 'page');
  });
  nav?.classList.add('switcher--ready');

  if (era || work) {
    loadData(root, work ? `data/works/${work}.json` : 'data/eras.json')
      .then((data) => {
        const item = work ? data : data.find((entry) => entry.slug === era);
        if (!item) return;
        const href = `${root}pages/${work ? `works/${work}.html` : (item.hasPage ? `timeline/${era}.html` : `timeline.html#era-${era}`)}`;
        const heading = element('h1', 'photo-grid__heading');
        heading.textContent = `${item.title} Gallery`;
        const actions = element('div', 'photo-grid__actions');
        const back = element('a', 'back-link photo-grid__close');
        back.href = href;
        back.setAttribute('aria-label', work ? 'Back to Work' : 'Back to Timeline');
        back.textContent = 'Back';
        actions.append(back);
        document.querySelector('body > .page-bar')?.remove();
        main.classList.add('photo-grid--set');
        main.prepend(heading, actions);
      });
  }

  const sets = work || era ? Promise.all([loadSet(root, work ? 'works' : 'eras', work || era)]) : archiveSets(root);

  sets.then((all) => flatten(all, category).forEach(({ kind, slug, item: photo }) => {
    const item = element('li', 'photo-grid__item');
    const link = element('a', 'photo-link');

    const query = new URLSearchParams({ [kind === 'works' ? 'work' : 'era']: slug, photo: photo.id, from: era || work ? 'gallery' : 'gallery-all' });
    if (category && !era && !work) query.set('category', category);
    link.href = `${root}pages/detail.html?${query}`;
    const img = element('img', 'photo-grid__image');
    if (photo.apple) appleTrack(photo.apple).then(({ cover }) => { img.src = cover; });
    else img.src = mediaUrl(root, `${kind}/${slug}`, photo.poster || photo.src);
    img.alt = photo.alt;
    img.loading = 'lazy';
    const types = [].concat(photo.category);
    const type = ['video', 'audio'].find((name) => types.includes(name));
    link.append(img);
    if (type) {
      const icon = element('img', 'photo-grid__type');
      icon.src = `${root}assets/images/icon-${type}.svg`;
      icon.alt = type === 'video' ? 'Video' : 'Audio';
      link.append(icon);
    }
    item.append(link);
    list.append(item);
  }));
}
