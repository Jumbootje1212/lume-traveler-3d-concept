(() => {
  const film = document.querySelector('.film-player video');
  const player = film.parentElement;
  const booth = document.documentElement.classList.contains('booth');
  const fallback = document.querySelector('#fallback, #error');
  const bar = document.createElement('div');
  bar.className = 'film-bar';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Filmbediening');
  bar.innerHTML = `
    <button type="button" class="film-play"></button>
    <span aria-hidden="true"></span>
    <input type="range" min="0" value="0" step="0.05" aria-label="Afspeelpositie">
    <button type="button" class="film-sound"></button>
    <button type="button" class="film-expand"></button>`;
  const [play, sound, expand] = bar.querySelectorAll('button');
  const seek = bar.querySelector('input');
  const clock = bar.querySelector('span');

  function icon(button, label, path, fill = 'none') {
    if (button.title === label) return;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill}"
      stroke="currentColor" stroke-width="1.7" stroke-linecap="round"
      stroke-linejoin="round"><path d="${path}"/></svg>`;
  }

  const time = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  function progress() {
    const duration = Number.isFinite(film.duration) ? film.duration : Number(film.dataset.seconds);
    const t = film.ended ? duration : film.currentTime;
    seek.max = duration;
    seek.value = t;
    seek.style.setProperty('--played', (100 * t / duration) + '%');
    const label = time(t) + ' / ' + time(duration);
    if (clock.textContent !== label) {
      clock.textContent = label;
      seek.setAttribute('aria-valuetext', Math.floor(t) + ' van ' + Math.round(duration) + ' seconden');
    }
  }
  function playback() {
    if (film.paused || film.ended) {
      icon(play, film.ended ? 'Opnieuw afspelen' : 'Afspelen', 'M6 4v16l13-8Z', 'currentColor');
    } else {
      icon(play, 'Pauzeren', 'M6 5h3v14H6zM15 5h3v14h-3z', 'currentColor');
    }
    progress();
  }
  function volume() {
    const silent = film.muted || film.volume === 0;
    icon(sound, silent ? 'Geluid aanzetten' : 'Geluid uitzetten',
      'M3 9h4l5-4v14l-5-4H3Z' + (silent ? 'M16 9l6 6m0-6-6 6' : 'M16 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14'));
  }
  function toggleSound() {
    if (film.volume === 0) {
      film.volume = 1;
      film.muted = false;
    } else {
      film.muted = !film.muted;
    }
  }
  function failed() {
    film.controls = true;
    bar.remove();
    if (fallback) fallback.hidden = false;
  }
  async function togglePlay() {
    if (film.controls) return;
    if (!film.paused) return film.pause();
    if (film.ended) film.currentTime = 0;
    try {
      await film.play();
    } catch (e) {
      if (e.name !== 'AbortError' && e.name !== 'NotAllowedError') failed();
      else playback();
    }
  }
  function screenState() {
    const wide = document.fullscreenElement === player || player.classList.contains('is-wide');
    icon(expand, wide ? 'Volledig scherm sluiten' : 'Volledig scherm',
      wide ? 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');
  }
  async function toggleScreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    if (!player.classList.contains('is-wide') && document.fullscreenEnabled && player.requestFullscreen) {
      try { await player.requestFullscreen(); return; } catch { /* Use viewport mode. */ }
    }
    player.classList.toggle('is-wide');
    screenState();
  }
  film.muted = true;
  play.addEventListener('click', togglePlay);
  sound.addEventListener('click', toggleSound);
  expand.addEventListener('click', toggleScreen);
  seek.addEventListener('input', () => { film.currentTime = seek.valueAsNumber; progress(); });
  film.addEventListener('click', togglePlay);
  for (const event of ['play','pause','ended']) film.addEventListener(event, playback);
  for (const event of ['loadedmetadata','durationchange','timeupdate','seeked']) film.addEventListener(event, progress);
  film.addEventListener('volumechange', volume);
  film.addEventListener('error', failed);
  film.querySelector('source')?.addEventListener('error', failed);
  document.addEventListener('fullscreenchange', screenState);
  document.addEventListener('keydown', e => {
    if (!bar.isConnected || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    const key = e.key.toLowerCase();
    if (key === 'm') toggleSound();
    else if (key === 'f') toggleScreen();
    else if (key === 'escape' && player.classList.contains('is-wide')) toggleScreen();
    else if (key === 'k' || (key === ' ' && !e.target.closest('button,a'))) togglePlay();
    else if (key === 'arrowleft' || key === 'arrowright') {
      film.currentTime = Math.min(Number(seek.max), Math.max(0, film.currentTime + (key === 'arrowright' ? 1 : -1)));
      progress();
    } else return;
    e.preventDefault();
  });
  screenState();
  playback();
  volume();
  film.after(bar);
  film.controls = false;
  if (film.error) return failed();
  if (booth) {
    film.loop = true;
    film.removeAttribute('poster');
    togglePlay();
  }
})();
