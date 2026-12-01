import { appleTrack, appleLink } from './apple-track.js';
import { loadSet, archiveSets, flatten } from './archive-items.js';
import { audioPlayer } from './audio-player.js';
import { loadData, mediaUrl } from './content.js';

const main = document.querySelector('.detail');
const params = new URLSearchParams(location.search);
const work = params.get('work');
const era = params.get('era');

const from = params.get('from');
const category = params.get('category');
const inArchive = from === 'gallery-all';
const typeName = { documents: 'Document' };
const categoryName = (value) => value.charAt(0).toUpperCase() + value.slice(1);

const image = document.createElement('img');
image.className = 'detail__image';

try {
  const hint = JSON.parse(sessionStorage.getItem('shared-photo'));
  sessionStorage.removeItem('shared-photo');
  if (main && hint?.url === location.href) {
    image.src = hint.src;
    image.classList.add('detail__image--shared');
    main.querySelector('.detail__media').append(image);
  }
} catch {
  image.classList.remove('detail__image--shared');
}

if (main && (work || era)) {
  const sets = inArchive ? archiveSets('../') : loadSet('../', work ? 'works' : 'eras', work || era).then((set) => [set]);

  Promise.all([sets, loadData('../', 'data/eras.json'), loadData('../', 'data/works.json')]).then(([all, eras, works]) => {
    const media = flatten(all, inArchive ? category : null);
    const kind = work ? 'works' : 'eras';
    const slug = work || era;
    const photo = params.get('photo');
    let index = media.findIndex((entry) => entry.kind === kind && entry.slug === slug && entry.item.id === photo);
    if (index < 0) index = Math.max(0, media.findIndex((entry) => entry.item.id === photo));

    const eraHasPage = era && eras.find((entry) => entry.slug === era)?.hasPage;
    const where = inArchive
      ? { page: category ? `gallery.html?category=${category}` : 'gallery.html', back: 'Back to Archive', part: 'gallery' }
      : {
        page: from === 'gallery' ? `gallery.html?${work ? 'work' : 'era'}=${slug}` : (work ? `works/${work}.html` : (eraHasPage ? `timeline/${era}.html` : `timeline.html#era-${era}`)),
        back: from === 'gallery' ? 'Back to Gallery' : (work ? 'Back to Work' : 'Back to Timeline'),
        part: work ? 'works' : 'timeline',
      };

    document.querySelectorAll('.site-nav__link[aria-current]').forEach((link) => link.removeAttribute('aria-current'));
    document.querySelector(`.site-nav__link[href^="${where.part}"]`)?.setAttribute('aria-current', 'true');
    const back = main.querySelector('.detail__close');
    back.href = where.page;
    back.setAttribute('aria-label', where.back);

    const tags = main.querySelector('.detail__links');

    const tag = (label, ...links) => {
      const item = document.createElement('li');
      item.append(`${label}: `);
      links.forEach(([href, text], index) => {
        const a = document.createElement('a');
        a.className = 'hover-pink';
        a.href = href;
        if (href.startsWith('http')) {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        a.textContent = text;
        item.append(...(index ? [', ', a] : [a]));
      });
      return item;
    };

    const typeLinks = (item) => [].concat(item.category || 'documents').map((category) => [
      `gallery.html?category=${category}`,
      typeName[category] || category.charAt(0).toUpperCase() + category.slice(1),
    ]);
    const showTags = ({ kind: itemKind, slug: itemSlug, data, item }) => {
      const eraInfo = eras.find((entry) => entry.slug === (itemKind === 'works' ? data.era : itemSlug));
      const projectSlug = itemKind === 'works' ? itemSlug : item.project;
      const project = works.projects.find((entry) => entry.slug === projectSlug);
      tags.replaceChildren(...[
        eraInfo && tag('Era', [eraInfo.hasPage ? `timeline/${eraInfo.slug}.html` : `timeline.html#era-${eraInfo.slug}`, eraInfo.years]),
        project && tag('Project', [project.hasPage ? `works/${project.slug}.html` : `works.html#${project.slug}`, itemKind === 'works' ? data.title : project.title]),
        tag('Type', ...typeLinks(item)),
        (item.spotify || item.apple) && tag('Listen', ...[
          item.spotify && [item.spotify, 'Spotify'],
          item.apple && [appleLink(item.apple), 'Apple Music'],
        ].filter(Boolean)),
      ].filter(Boolean));
    };

    const video = document.createElement('video');
    video.className = 'detail__image';
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';

    const frame = document.createElement('iframe');
    frame.className = 'detail__image detail__frame';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.hidden = true;

    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    const player = audioPlayer(audio);
    player.classList.add('detail__audio');
    audio.addEventListener('play', () => image.classList.add('detail__image--spinning'));
    ['pause', 'ended'].forEach((type) => audio.addEventListener(type, () => image.classList.remove('detail__image--spinning')));
    main.querySelector('.detail__media').append(image, video, frame, player);

    const show = (next) => {
      index = (next + media.length) % media.length;
      const entry = media[index];
      const { item } = entry;
      const file = (name) => mediaUrl('../', `${entry.kind}/${entry.slug}`, name);
      main.querySelector('.detail__count').textContent = `${index + 1}/${media.length}`;
      const isVimeo = Boolean(item.vimeo);
      const isVideo = item.type === 'video' && !isVimeo;
      const isAudio = item.type === 'audio';
      video.pause();
      audio.pause();
      image.hidden = isVideo || isVimeo;
      video.hidden = !isVideo;
      frame.hidden = !isVimeo;
      if (isVimeo) {
        const color = getComputedStyle(document.documentElement).getPropertyValue('--color-highlight').trim().replace('#', '');
        const query = new URLSearchParams({ title: 0, byline: 0, portrait: 0, color });
        if (item.vimeoHash) query.set('h', item.vimeoHash);
        frame.src = `https://player.vimeo.com/video/${item.vimeo}?${query}`;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.title = item.alt;
        const [w, h] = (item.ratio || '16 / 9').split('/').map(Number);
        frame.classList.toggle('detail__frame--portrait', h > w);
        frame.style.setProperty('--ratio', `${w} / ${h}`);
      } else if (frame.src) {
        frame.removeAttribute('src');
      }
      player.hidden = !isAudio;
      if (isVideo) {
        video.src = file(item.src);
        video.poster = item.poster ? file(item.poster) : '';
        video.setAttribute('aria-label', item.alt);
      } else if (!isVimeo && !item.apple) {
        image.src = file(isAudio ? item.poster : item.src);
        image.alt = item.alt;
      }
      image.classList.toggle('detail__image--record', Boolean(item.apple));
      image.getAnimations().forEach((animation) => {
        animation.currentTime = 0;
      });
      if (isAudio && item.apple) {
        image.removeAttribute('src');
        image.alt = item.alt;
        audio.removeAttribute('src');
        audio.setAttribute('aria-label', item.alt);
        appleTrack(item.apple).then(({ cover, preview }) => {
          if (media[index] !== entry) return;
          image.src = cover;
          audio.src = preview;
        });
      } else if (isAudio) {
        audio.src = file(item.src);
        audio.setAttribute('aria-label', item.alt);
      } else {
        audio.removeAttribute('src');
      }
      const heading = inArchive
        ? (category ? `Archive: ${categoryName(category)}` : 'Archive')
        : (work ? entry.data.title : eras.find((eraEntry) => eraEntry.slug === era)?.title || entry.data.title);
      main.querySelector('.detail__heading').textContent = heading;
      main.querySelector('.detail__description').textContent = item.description || '';
      main.querySelector('.detail__credit').textContent = `Photographer (${item.credit || 'name of photographer'})`;
      const source = main.querySelector('.detail__source');
      source.replaceChildren();
      if (item.source) {
        const link = document.createElement('a');
        link.href = item.source.href;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = item.source.text;
        source.append(link);
      }
      showTags(entry);
      params.delete('era');
      params.delete('work');
      params.set(entry.kind === 'works' ? 'work' : 'era', entry.slug);
      params.set('photo', item.id);
      history.replaceState(null, '', `?${params}`);
    };

    main.querySelector('.detail__arrow--prev').addEventListener('click', () => show(index - 1));
    main.querySelector('.detail__arrow--next').addEventListener('click', () => show(index + 1));

    const phone = matchMedia('(max-width: 767px)');
    main.querySelector('.detail__media').addEventListener('click', (event) => {
      if (!phone.matches || event.target === video || player.contains(event.target) || event.target === frame) return;
      const box = event.currentTarget.getBoundingClientRect();
      show(event.clientX < box.left + box.width / 2 ? index - 1 : index + 1);
    });
    document.addEventListener('keydown', (event) => {
      if (player.contains(event.target)) return;
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'ArrowRight') show(index + 1);
    });
    show(index);
  });
}
