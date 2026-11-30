const sharedPhoto = (url) => {
  if (!url) return null;
  const link = [...document.querySelectorAll('.photo-grid__item > .photo-link')]
    .find((item) => item.href === url && !item.querySelector('.photo-grid__type'));
  return link?.querySelector('.photo-grid__image') || null;
};

addEventListener('pageswap', (event) => {
  const url = event.activation?.entry?.url;
  const photo = sharedPhoto(url);
  if (!photo || !event.viewTransition) return;
  photo.classList.add('photo-grid__image--shared');
  event.viewTransition.finished.finally(() => photo.classList.remove('photo-grid__image--shared'));
  try {
    sessionStorage.setItem('shared-photo', JSON.stringify({ url, src: photo.currentSrc }));
  } catch {
    photo.classList.remove('photo-grid__image--shared');
  }
});

addEventListener('pagereveal', () => {
  document.querySelectorAll('.photo-grid__image--shared').forEach((photo) => photo.classList.remove('photo-grid__image--shared'));
});
