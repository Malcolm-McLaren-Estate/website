(() => {
  document.documentElement.dataset.type = '8';

  const pick = (count) => Math.floor(Math.random() * count);

  const letterKey = 'type-lab-letters';

  const canvas = document.createElement('canvas').getContext('2d');

  const ink = (letter) => {
    const style = getComputedStyle(letter);
    canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const glyph = canvas.measureText(letter.textContent);
    const width = letter.offsetWidth;
    const inkHeight = glyph.actualBoundingBoxAscent + glyph.actualBoundingBoxDescent;
    const [a, , c, , e] = (style.transform.match(/matrix\(([^)]+)\)/)?.[1] || '1,0,0,1,0,0').split(',').map(Number);
    const xs = [-glyph.actualBoundingBoxLeft, glyph.actualBoundingBoxRight].flatMap((x) => [-inkHeight / 2, inkHeight / 2]
      .map((y) => a * (x - width / 2) + c * y + e));
    return { left: letter.offsetLeft + width / 2 + Math.min(...xs), right: letter.offsetLeft + width / 2 + Math.max(...xs) };
  };

  const place = (target, letters) => {
    const word = document.createElement('span');
    word.className = 'ransom';
    word.setAttribute('aria-hidden', 'true');
    letters.forEach(([char, className]) => {
      const letter = document.createElement('span');
      letter.className = className;
      letter.textContent = char;
      word.append(letter);
    });
    target.querySelector('.ransom')?.remove();
    target.append(word);
    const shown = [...word.children];
    shown.forEach((letter, index) => {
      if (!index || !letter.textContent.trim()) return;
      const previous = shown.slice(0, index).reverse().find((item) => item.textContent.trim());
      if (!previous) return;
      const overlap = ink(previous).right - ink(letter).left;
      if (overlap > 0) letter.style.marginLeft = `${Math.ceil(overlap * 10) / 10}px`;
    });
  };

  const ransom = (target) => {
    const chars = [...target.dataset.label];
    const boxes = chars.map(() => Math.random() < 0.35);
    if (!boxes.includes(true)) boxes[pick(boxes.length)] = true;
    place(target, chars.map((char, index) => [char, `ransom__letter ransom__letter--tilt-${1 + pick(5)}${boxes[index] && char.trim() ? ' ransom__letter--box' : ''}`]));
  };

  const saved = () => {
    try {
      return JSON.parse(sessionStorage.getItem(letterKey));
    } catch {
      return null;
    }
  };

  const save = (target) => {
    const letters = [...target.querySelectorAll('.ransom__letter')].map((letter) => [letter.textContent, letter.className]);
    try {
      sessionStorage.setItem(letterKey, JSON.stringify({ label: target.dataset.label, letters }));
    } catch {
      return false;
    }
    return true;
  };

  let started = false;
  const start = () => {
    if (started || !document.querySelector('.site-header')) return;
    started = true;
    const kept = saved();
    document.querySelectorAll('.site-header [data-label]').forEach((target) => {
      const current = target.matches('[aria-current]');
      if (current && kept?.label === target.dataset.label) place(target, kept.letters);
      else ransom(target);
      if (current) save(target);
      const host = target.closest('a, button');
      host?.addEventListener('pointerenter', () => {
        const searchOpen = target.matches('.site-header__search-text, .site-nav__search') && document.querySelector('.search:not([hidden])');
        if (!target.matches('[aria-current]') && !searchOpen) ransom(target);
      });
      host?.addEventListener('click', () => save(target));
    });
  };

  addEventListener('pagereveal', start);
  document.addEventListener('DOMContentLoaded', start);
})();
