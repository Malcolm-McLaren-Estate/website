const nav = document.querySelector('.press__nav');

if (nav) {
  const about = new URLSearchParams(location.search).get('about');
  nav.querySelectorAll('.switcher__link').forEach((link) => {
    if (new URL(link.href).searchParams.get('about') === about) link.setAttribute('aria-current', 'page');
  });
  nav.classList.add('switcher--ready');
  document.querySelectorAll('.press__quotes [data-about]').forEach((quote) => {
    quote.hidden = Boolean(about) && quote.dataset.about !== about;
  });
}
