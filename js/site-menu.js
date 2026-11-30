const button = document.querySelector('.site-header__menu');
const menu = document.getElementById('site-menu');

if (button && menu) {
  const toggle = (open) => {
    menu.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  };

  button.addEventListener('click', () => toggle(menu.hidden));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) toggle(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) {
      toggle(false);
      button.focus();
    }
  });

  const current = document.querySelector('.site-nav__link[aria-current]');
  menu.querySelectorAll('a').forEach((link) => {
    if ((current && link.href === current.href) || link.pathname === location.pathname) link.setAttribute('aria-current', 'page');
  });
}
