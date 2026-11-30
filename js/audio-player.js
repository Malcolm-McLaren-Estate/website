const time = (seconds) => {
  const whole = Math.floor(Number.isFinite(seconds) ? seconds : 0);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

export const audioPlayer = (audio) => {
  const root = document.createElement('div');
  root.className = 'player';

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'player__toggle';
  toggle.setAttribute('aria-label', 'Play');

  const track = document.createElement('div');
  track.className = 'player__track';
  const seek = document.createElement('input');
  seek.type = 'range';
  seek.className = 'player__seek';
  seek.min = '0';
  seek.max = '1000';
  seek.value = '0';
  seek.setAttribute('aria-label', 'Position');
  const part = (name) => {
    const span = document.createElement('span');
    span.className = `player__${name}`;
    return span;
  };
  track.append(part('rail'), part('fill'), part('knob'), seek);

  const clock = document.createElement('span');
  clock.className = 'player__time';

  const update = () => {
    const progress = audio.duration ? audio.currentTime / audio.duration : 0;
    root.style.setProperty('--player-progress', progress);
    seek.value = String(Math.round(progress * 1000));
    clock.textContent = time(audio.currentTime);
  };

  toggle.addEventListener('click', () => {
    if (audio.paused) audio.play();
    else audio.pause();
  });
  seek.addEventListener('input', () => {
    if (audio.duration) audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
    update();
  });
  const playing = (state) => {
    root.classList.toggle('player--playing', state);
    toggle.setAttribute('aria-label', state ? 'Pause' : 'Play');
  };
  audio.addEventListener('play', () => playing(true));
  ['pause', 'ended', 'emptied'].forEach((type) => audio.addEventListener(type, () => playing(false)));
  ['timeupdate', 'loadedmetadata', 'durationchange', 'emptied'].forEach((type) => audio.addEventListener(type, update));

  root.append(audio, toggle, track, clock);
  update();
  return root;
};
