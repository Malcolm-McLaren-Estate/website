const cache = {};

export const appleTrack = (id) => {
  cache[id] ||= fetch(`https://itunes.apple.com/lookup?id=${id}`)
    .then((response) => response.json())
    .then(({ results: [track] = [] }) => ({
      cover: track ? track.artworkUrl100.replace('100x100bb', '600x600bb') : '',
      preview: track ? track.previewUrl : '',
    }))
    .catch(() => ({ cover: '', preview: '' }));
  return cache[id];
};

export const appleLink = (id) => `https://music.apple.com/song/${id}`;
