const COLUMNS = 24;
const ROWS = 12;
const PER_ROW = 5;
const MIN_SPAN = 3;
const MAX_SPAN = 6;
const SHUFFLE = true;

const collage = document.querySelector('.gallery__collage');
const pieces = collage ? [...collage.querySelectorAll('.gallery__piece')] : [];

const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

if (pieces.length) {
  if (SHUFFLE) {
    for (let i = pieces.length - 1; i > 0; i -= 1) {
      const j = randomInt(0, i);
      [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
    }
  }

  const bands = Math.ceil(pieces.length / PER_ROW);
  const slotWidth = COLUMNS / PER_ROW;
  const bandHeight = ROWS / bands;

  const choices = pieces.map((piece, index) => {
    const span = randomInt(MIN_SPAN, MAX_SPAN);
    const slotStart = Math.floor((index % PER_ROW) * slotWidth) + 1;
    const col = Math.min(
      Math.max(1, slotStart + randomInt(-1, Math.max(0, Math.floor(slotWidth) - span + 1))),
      COLUMNS - span + 1,
    );
    return { piece, span, col, band: Math.floor(index / PER_ROW), jitter: Math.random() };
  });

  const place = () => {
    const box = collage.getBoundingClientRect();
    const cellWidth = box.width / COLUMNS;
    const cellHeight = box.height / ROWS;

    choices.forEach(({ piece, span, col, band, jitter }) => {
      const img = piece.querySelector('img');
      const ratio = img ? img.getAttribute('height') / img.getAttribute('width') : 1;

      const rowsNeeded = Math.ceil((span * cellWidth * ratio) / cellHeight);
      const bandStart = Math.floor(band * bandHeight) + 1;
      const free = Math.max(0, Math.floor(bandHeight) - rowsNeeded);
      const row = Math.min(bandStart + Math.round(jitter * free), Math.max(1, ROWS - rowsNeeded + 1));

      piece.style.setProperty('--col', col);
      piece.style.setProperty('--span', span);
      piece.style.setProperty('--row', row);
    });
  };

  new ResizeObserver(place).observe(collage);
}
