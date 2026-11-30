const button = document.querySelector('.detail__more');
const info = document.getElementById('detail-info');

if (button && info) {
  const toggle = (open) => {
    info.classList.toggle('detail__info--open', open);
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Close' : 'More info';
  };

  button.addEventListener('click', () => toggle(!info.classList.contains('detail__info--open')));
  info.addEventListener('click', (event) => {
    if (event.target.closest('a')) toggle(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && info.classList.contains('detail__info--open')) {
      toggle(false);
      button.focus();
    }
  });
}
