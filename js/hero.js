import { fillHero } from './cms-pages.js';

const INTERVAL_MS = 3000;
const FIRST_MS = 5000;

const hero = document.querySelector('.hero');
const info = hero?.querySelector('.hero__info');
const captionBox = hero?.querySelector('.hero__captions');
const news = hero?.querySelector('.hero__news');

if (info && captionBox) {
  info.addEventListener('click', () => {
    captionBox.hidden = !captionBox.hidden;
    info.setAttribute('aria-expanded', String(!captionBox.hidden));
  });
}

fillHero().then(() => {
  const images = hero ? [...hero.querySelectorAll('.hero__image')] : [];
  const captions = hero ? [...hero.querySelectorAll('.hero__caption')] : [];
  if (images.length < 2) return;

  let index = 0;
  let timer = null;

  const show = (next) => {
    index = next;
    images.forEach((image, i) => image.classList.toggle('hero__image--active', i === index));
    captions.forEach((caption, i) => caption.classList.toggle('hero__caption--active', i === index));
    if (news) news.hidden = true;
  };

  const start = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      show((index + 1) % images.length);
      start();
    }, index === 0 || images[index].classList.contains('hero__image--long') ? FIRST_MS : INTERVAL_MS);
  };

  start();
});
