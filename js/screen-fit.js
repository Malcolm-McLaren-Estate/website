const screens = [...document.querySelectorAll('.screen + .screen')];

const fit = (screen) => {
  const paragraphs = [...screen.querySelectorAll('.biography__text p')];
  const quotes = [...screen.querySelectorAll('.press__quotes .quote')];
  [...paragraphs, ...quotes].forEach((item) => { item.hidden = false; });
  paragraphs.forEach((item) => item.style.removeProperty('--lines'));
  const bottom = screen.getBoundingClientRect().bottom - parseFloat(getComputedStyle(screen).paddingBottom);
  const more = screen.querySelector('.biography__more');
  const tooLow = (item) => item.getBoundingClientRect().bottom > bottom + 1;

  const limit = bottom - (more ? more.getBoundingClientRect().height + parseFloat(getComputedStyle(more.parentElement).rowGap) : 0);
  const cut = paragraphs.findIndex((item) => item.getBoundingClientRect().bottom > limit + 1);
  if (cut >= 0) {
    const line = (item) => parseFloat(getComputedStyle(item).lineHeight);
    let item = paragraphs[cut];
    let lines = Math.floor((limit - item.getBoundingClientRect().top) / line(item));
    let last = cut;
    if (lines < 1 && cut > 0) {
      last = cut - 1;
      item = paragraphs[last];
      lines = Math.round(item.offsetHeight / line(item)) - 1;
    }
    item.style.setProperty('--lines', Math.max(1, lines));
    paragraphs.slice(last + 1).forEach((rest) => { rest.hidden = true; });
  }
  quotes.forEach((item) => { if (tooLow(item)) item.hidden = true; });

  screen.querySelectorAll('.press__half').forEach((half) => {
    const text = half.querySelector('.quote__text p');
    const quote = half.querySelector('.quote');
    if (!text) return;
    text.style.removeProperty('--lines');
    const over = quote.scrollHeight - quote.clientHeight;
    if (over <= 0) return;
    const line = parseFloat(getComputedStyle(text).lineHeight);
    text.style.setProperty('--lines', Math.max(1, Math.floor((text.offsetHeight - over) / line)));
  });
};

const observer = new ResizeObserver((entries) => entries.forEach((entry) => fit(entry.target)));
screens.forEach((screen) => observer.observe(screen));
document.fonts.ready.then(() => screens.forEach(fit));
document.addEventListener('content:ready', () => screens.forEach(fit));
