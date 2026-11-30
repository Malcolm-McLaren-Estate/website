const nav = document.querySelector('.works-page__nav, .photo-grid__nav, .press__nav, .era__nav');
const kind = nav ? nav.classList[0] : '';

const readPrevious = () => {
  try {
    const previous = sessionStorage.getItem('switcher-page');
    sessionStorage.setItem('switcher-page', kind);
    return previous;
  } catch {
    return null;
  }
};

if (readPrevious() === kind && nav) nav.classList.add('switcher--still');

const sameSection = (url) => url.pathname === location.pathname
  || (kind === 'era__nav' && url.pathname.includes('/pages/timeline/'));

addEventListener('pageswap', (event) => {
  const next = event.activation?.entry?.url;
  if (!nav || !next || !sameSection(new URL(next))) return;
  nav.classList.add('switcher--persist');
  nav.querySelectorAll('.switcher__link').forEach((link) => {
    if (link.href === next) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
});
