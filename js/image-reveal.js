const skip = '.site-header img, .site-menu img, .hero__image';

const reveal = (img) => {
  if (img.tagName !== 'IMG' || img.matches(skip)) return;
  img.classList.remove('image-reveal--done');
  if (!img.getAttribute('src') || (img.complete && img.naturalWidth)) {
    img.classList.remove('image-reveal');
    return;
  }
  img.classList.add('image-reveal');
  const src = img.currentSrc || img.src;
  img.decode().catch(() => {}).finally(() => {
    if ((img.currentSrc || img.src) === src) img.classList.add('image-reveal--done');
  });
};

const done = (event) => {
  if (event.target.tagName === 'IMG') event.target.classList.add('image-reveal--done');
};

document.addEventListener('load', done, true);
document.addEventListener('error', done, true);
document.querySelectorAll('img').forEach(reveal);

new MutationObserver((records) => records.forEach((record) => {
  if (record.type === 'attributes') {
    reveal(record.target);
    return;
  }
  record.addedNodes.forEach((node) => {
    if (node.nodeType !== 1) return;
    if (node.tagName === 'IMG') reveal(node);
    node.querySelectorAll?.('img').forEach(reveal);
  });
})).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
