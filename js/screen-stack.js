const stack = document.querySelector('.screen-stack');
const header = document.querySelector('.site-header');
const screens = [...document.querySelectorAll('.screen')];

if (stack && screens.length) {
  const headerHeight = () => (header ? header.getBoundingClientRect().height - 1 : 0);
  const large = document.createElement('div');
  large.className = 'screen-stack__probe';
  document.body.append(large);
  const viewHeight = () => Math.max(window.innerHeight, large.offsetHeight);

  const setStickTops = () => {
    screens.forEach((screen) => {
      const top = Math.min(headerHeight(), viewHeight() - screen.offsetHeight);
      screen.style.setProperty('--stick-top', `${top}px`);
    });
  };

  const observer = new ResizeObserver(setStickTops);
  screens.forEach((screen) => observer.observe(screen));
  if (header) observer.observe(header);

  let size = `${window.innerWidth}x${large.offsetHeight}`;
  window.addEventListener('resize', () => {
    const next = `${window.innerWidth}x${large.offsetHeight}`;
    if (next === size) return;
    size = next;
    setStickTops();
  });

  const pageTop = (target) => {
    let top = stack.getBoundingClientRect().top + window.scrollY;
    const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
    for (let el = target.previousElementSibling; el; el = el.previousElementSibling) {
      if (getComputedStyle(el).position !== 'absolute') top += el.offsetHeight + gap;
    }
    return top;
  };

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    const target = link && document.querySelector(link.hash);
    if (!target || !screens.includes(target)) return;

    event.preventDefault();
    window.scrollTo({ top: pageTop(target) - headerHeight() });
    history.pushState(null, '', link.hash);
  });
}
