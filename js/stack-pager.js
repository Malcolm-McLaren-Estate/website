import { fillWork } from './cms-pages.js';

const MAX = 5;

export const stackPager = (stack, items, { onSelect } = {}) => {
  const shown = items.slice(0, MAX);
  items.slice(MAX).forEach((item) => item.remove());
  const numbers = shown.map((item, index) => {
    const number = document.createElement('button');
    number.className = 'stack-pager__number';
    number.type = 'button';
    number.textContent = index + 1;
    number.dataset.label = index + 1;
    number.setAttribute('aria-label', `Image ${index + 1}`);
    return number;
  });

  const show = (current) => {
    shown.forEach((item, index) => { item.hidden = index !== current; });
    numbers.forEach((number, index) => {
      if (index === current) number.setAttribute('aria-current', 'true');
      else number.removeAttribute('aria-current');
    });
  };

  if (numbers.length > 1) {
    const pager = document.createElement('div');
    pager.className = 'stack-pager';
    pager.append(...numbers);
    stack.before(pager);
    numbers.forEach((number, index) => number.addEventListener('click', () => (onSelect || show)(index)));
  }

  show(0);
  return show;
};

fillWork().then(() => document.querySelectorAll('.era--project .era-stack').forEach((stack) => {
  stackPager(stack, [...stack.children]);
}));
