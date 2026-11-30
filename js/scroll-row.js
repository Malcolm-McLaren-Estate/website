const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.scroll-row').forEach((row) => {
  const list = row.querySelector('.scroll-row__list');
  const next = row.querySelector('.scroll-row__next');
  const item = list?.querySelector('.scroll-row__item');
  if (!list || !next || !item) return;

  next.addEventListener('click', () => {
    const behavior = reduceMotion.matches ? 'instant' : 'smooth';
    const isAtEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 1;

    if (isAtEnd) {
      list.scrollTo({ left: 0, behavior });
    } else {
      const step = item.offsetWidth + parseFloat(getComputedStyle(list).columnGap);
      list.scrollBy({ left: step, behavior });
    }
  });
});
