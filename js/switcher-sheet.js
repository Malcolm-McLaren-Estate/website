document.querySelectorAll('.switcher:has(.switcher__toggle)').forEach((nav) => {
  const button = nav.querySelector('.switcher__toggle');
  const list = nav.querySelector('.switcher__list');
  const label = () => list.querySelector('[aria-current]')?.textContent || 'Filters';

  const toggle = (open) => {
    nav.classList.toggle('switcher--open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : label();
  };

  button.addEventListener('click', () => toggle(!nav.classList.contains('switcher--open')));
  list.addEventListener('click', (event) => {
    if (event.target.closest('.switcher__link')) toggle(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('switcher--open')) {
      toggle(false);
      button.focus();
    }
  });

  new MutationObserver(() => toggle(nav.classList.contains('switcher--open'))).observe(list, { childList: true, subtree: true, attributeFilter: ['aria-current'] });
  toggle(false);
});
