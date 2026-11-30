import './switcher-entry.js';
import './image-reveal.js';
import './label-reserve.js';
import { fillPages } from './cms-pages.js';
document.addEventListener('touchstart', () => {}, { passive: true });

const header = document.querySelector('.site-header');

if (header) {
  let isFirstMeasure = true;
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--size-header', `${header.getBoundingClientRect().height}px`);

    if (isFirstMeasure && location.hash) {
      const target = document.querySelector(location.hash);
      if (!target?.matches('.hero__panel')) target?.scrollIntoView({ behavior: 'instant' });
    }
    isFirstMeasure = false;
  }).observe(header, { box: 'border-box' });
}

const trigger = document.querySelector('#biography');

if (header && trigger) {
  const update = () => {
    const line = header.offsetHeight + 1;
    header.classList.toggle('site-header--compact', trigger.getBoundingClientRect().top <= line);
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

fillPages();
