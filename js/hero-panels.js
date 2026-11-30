import { cms } from './content.js';
import { fillNews } from './cms-pages.js';

const header = document.querySelector('.site-header');
const biography = document.getElementById('biography');
const panels = {
  about: document.getElementById('about'),
  contact: document.getElementById('contact'),
  news: document.getElementById('news'),
};
const pagePaths = { about: 'pages/about.html', contact: 'pages/contact.html', news: 'pages/news.html' };

const newsList = panels.news?.querySelector('.event-list');
if (newsList && cms) fillNews(newsList);
else if (newsList) {
  const source = new URL(pagePaths.news, location.href);
  fetch(source).then((response) => response.text()).then((html) => {
    const list = new DOMParser().parseFromString(html, 'text/html').querySelector('.event-list');
    if (!list) return;
    list.querySelectorAll('[src]').forEach((item) => { item.src = new URL(item.getAttribute('src'), source).href; });
    list.querySelectorAll('[href]').forEach((item) => { item.href = new URL(item.getAttribute('href'), source).href; });
    newsList.replaceChildren(...list.children);
  });
}

const phone = matchMedia('(max-width: 767px)');

if (Object.values(panels).every(Boolean)) {
  const lifeAndWork = document.querySelector('.site-nav__list--primary .site-nav__link');
  let openName = null;
  let opener = null;

  const navLink = (name) => document.querySelector(`.site-nav__link[href="${pagePaths[name]}"]`);
  const mark = (name, on) => document.querySelectorAll(`.site-nav__link[href="${pagePaths[name]}"], .site-menu__link[href="${pagePaths[name]}"]`)
    .forEach((item) => (on ? item.setAttribute('aria-current', 'page') : item.removeAttribute('aria-current')));

  const close = ({ returnFocus = false } = {}) => {
    if (!openName) return;
    const link = navLink(openName);
    panels[openName].hidden = true;
    panels[openName].classList.remove('hero__panel--still');
    mark(openName, false);
    lifeAndWork?.setAttribute('aria-current', 'page');
    history.replaceState(null, '', location.pathname + location.search);

    if (returnFocus) (link || opener)?.focus({ preventScroll: true });
    openName = null;
    opener = null;
  };

  const open = (name, trigger, still = false) => {
    if (openName === name) return;
    const previous = openName ? panels[openName] : null;
    if (previous) mark(openName, false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    const panel = panels[name];
    panel.hidden = false;
    panel.classList.toggle('hero__panel--still', still);
    panel.scrollTop = 0;
    if (previous) panel.classList.add('hero__panel--top');
    const done = () => {
      if (previous) {
        previous.hidden = true;
        previous.classList.remove('hero__panel--still');
      }
      panel.classList.remove('hero__panel--top', 'hero__panel--rising');
    };
    if (still || getComputedStyle(panel).animationName === 'none') done();
    else {
      panel.classList.add('hero__panel--rising');
      panel.addEventListener('animationend', done, { once: true });
    }
    lifeAndWork?.removeAttribute('aria-current');
    mark(name, true);
    history.replaceState(null, '', `#${name}`);
    panels[name].querySelector('[tabindex="-1"]')?.focus({ preventScroll: true });
    openName = name;
    opener = trigger || null;
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || phone.matches || link.closest('.site-footer')) return;
    const name = Object.keys(pagePaths).find((key) => link.getAttribute('href') === pagePaths[key]);
    if (!name) return;
    event.preventDefault();
    open(name, link);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && openName) close({ returnFocus: true });
  });

  window.addEventListener('scroll', () => {
    if (openName && biography && header
      && biography.getBoundingClientRect().top <= header.offsetHeight) {
      close();
    }
  }, { passive: true });

  const fromAddress = location.hash.slice(1);
  if (panels[fromAddress] && phone.matches) location.replace(pagePaths[fromAddress]);
  else if (panels[fromAddress]) open(fromAddress, null, true);
}
