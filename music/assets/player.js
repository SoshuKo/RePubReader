(() => {
  'use strict';

  const $ = selector => document.querySelector(selector);
  const tracks = JSON.parse($('#music-data').textContent);
  const byId = new Map(tracks.map(track => [track.id, track]));
  const rows = [...document.querySelectorAll('[data-track]')];
  const languageButtons = [...document.querySelectorAll('[data-language]')];
  const audio = $('#music-audio');
  const start = $('#music-start');
  const play = $('#music-play');
  const seek = $('#music-seek');
  const mute = $('#music-mute');
  const volume = $('#music-volume');
  const repeat = $('#music-repeat');
  const shuffle = $('#music-shuffle');
  const scroller = $('#music-lyric-scroll');
  const lyricList = $('#music-lyric-lines');
  const follow = $('#music-follow');
  const saveAll = $('#music-save-all');
  const install = $('#music-install');
  const checkpoint = 'repubs-music-preferences-v1';
  const languages = ['ja', 'latin', 'ardia'];
  const currentTrackId = new URL(location.href).searchParams.get('track');
  const appRoot = new URL('../', location.href);
  const audioPath = track => new URL(`music/audio/${track.id}.mp3`, appRoot).href;
  const coverPath = track => new URL(`music/assets/covers/${track.id}.webp`, appRoot).href;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let queue = tracks;
  let current = byId.get(currentTrackId) || tracks[0];
  let repetition = 'off';
  let following = true;
  let lyrics = [];
  let activeLine = null;
  let downloadCache;
  let busy = false;
  let installPrompt;
  let mediaPlayRequest = 0;
  let preferences = {};
  try { preferences = JSON.parse(localStorage.getItem(checkpoint)) || {}; } catch {}
  let language = languages.includes(preferences.language) ? preferences.language : 'ja';
  if (Number.isFinite(preferences.volume)) audio.volume = Math.min(1, Math.max(0, preferences.volume));

  function storePreferences() {
    try { localStorage.setItem(checkpoint, JSON.stringify({language, volume: audio.volume})); } catch {}
  }

  function timeText(seconds) {
    const whole = Math.max(0, Math.floor(seconds || 0));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  }

  function status(message) {
    $('#music-status').textContent = message;
  }

  function syncTimeline() {
    const duration = Number.isFinite(audio.duration) ? audio.duration : current.duration;
    seek.max = duration;
    seek.value = audio.currentTime;
    $('#music-elapsed').textContent = timeText(audio.currentTime);
    $('#music-duration').textContent = timeText(duration);
    seek.setAttribute('aria-valuetext', `${timeText(audio.currentTime)} / ${timeText(duration)}`);
    if ('mediaSession' in navigator && navigator.mediaSession.setPositionState && duration > 0) {
      navigator.mediaSession.setPositionState({
        duration,
        position: Math.min(audio.currentTime, duration),
        playbackRate: audio.playbackRate,
      });
    }
  }

  function scrollToLine(line, smooth) {
    if (!line) return;
    const distance = line.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollTo({
      top: scroller.scrollTop + distance - (scroller.clientHeight - line.offsetHeight) / 2,
      behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant',
    });
  }

  function syncLyrics(force = false) {
    const position = audio.currentTime;
    let next = null;
    if (!audio.ended) {
      for (const cue of lyrics) {
        if (cue.time > position) break;
        next = cue;
      }
      if (next && next.end !== null && position >= next.end) next = null;
    }
    if (next === activeLine && !force) return;
    activeLine?.element.removeAttribute('aria-current');
    activeLine = next;
    if (activeLine) {
      activeLine.element.setAttribute('aria-current', 'true');
      if (following) scrollToLine(activeLine.element, !force);
    }
  }

  function setFollowing(value) {
    following = value;
    follow.setAttribute('aria-pressed', String(value));
    if (following) scrollToLine(activeLine?.element, true);
  }

  function renderLyrics() {
    activeLine = null;
    lyrics = [];
    lyricList.replaceChildren();
    lyricList.dataset.language = language;
    scroller.scrollTop = 0;
    $('#music-lyric-empty').hidden = current.lyrics.length !== 0;
    for (const [time, ja, latin, end] of current.lyrics) {
      const item = document.createElement('li');
      const line = document.createElement(time === null ? 'div' : 'button');
      const stamp = document.createElement('span');
      const copy = document.createElement('span');
      line.className = 'music-lyric-line';
      stamp.className = 'music-lyric-time';
      stamp.textContent = time === null ? '—' : timeText(time);
      copy.className = 'music-lyric-copy';
      copy.textContent = language === 'ja' ? ja : language === 'ardia' ? latin.replaceAll('　', ' ') : latin;
      copy.lang = language === 'ja' ? 'ja' : 'art';
      line.append(stamp, copy);
      item.append(line);
      lyricList.append(item);
      if (time !== null) {
        line.type = 'button';
        line.addEventListener('click', () => jumpTo(time));
        lyrics.push({time, end, element: line});
      }
    }
    for (const button of languageButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
      button.disabled = current.lyrics.length === 0;
    }
    follow.disabled = current.lyrics.length === 0;
    syncLyrics(true);
  }

  function syncPlay() {
    const playing = !audio.paused && !audio.ended;
    const label = playing ? '一時停止' : '再生';
    start.querySelector('span').textContent = label;
    for (const button of [start, play]) {
      button.toggleAttribute('data-playing', playing);
      button.setAttribute('aria-label', label);
      button.title = label;
    }
    for (const row of rows) {
      const track = byId.get(row.dataset.track);
      const rowPlaying = playing && track === current;
      row.toggleAttribute('data-playing', rowPlaying);
      row.querySelector('a').setAttribute('aria-label', `${track.title}、${track.artist}を${rowPlaying ? '一時停止' : '再生'}`);
    }
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }

  function syncVolume() {
    volume.value = audio.volume;
    mute.setAttribute('aria-pressed', String(audio.muted));
    volume.setAttribute('aria-valuetext', `${Math.round(audio.volume * 100)}%`);
  }

  function select(track, updateUrl = true) {
    ++mediaPlayRequest;
    current = track;
    audio.src = audioPath(track);
    for (const row of rows) {
      const selected = row.dataset.track === track.id;
      row.toggleAttribute('data-current', selected);
      const link = row.querySelector('a');
      if (selected) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    for (const id of ['#music-cover', '#music-mini-cover']) $(id).src = coverPath(track);
    for (const id of ['#music-current-title', '#music-lyric-title']) $(id).textContent = track.title;
    for (const id of ['#music-current-artist', '#music-lyric-artist']) $(id).textContent = track.artist;
    if ('mediaSession' in navigator && typeof MediaMetadata === 'function') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'アルモナとウォールの音楽史',
        artwork: [{src: coverPath(track), type: 'image/webp'}],
      });
    }
    if (updateUrl) {
      const url = new URL(location.href);
      url.searchParams.set('track', track.id);
      history.replaceState(null, '', url);
    }
    renderLyrics();
    syncPlay();
    syncTimeline();
  }

  async function resume() {
    const request = ++mediaPlayRequest;
    const track = current;
    try {
      if (audio.error) audio.load();
      await audio.play();
    } catch (error) {
      if (request === mediaPlayRequest && error.name !== 'AbortError') {
        status(`「${track.title}」を再生できません。オフラインの場合は保存済みの曲を選んでください。`);
      }
    }
  }

  function togglePlayback() {
    if (audio.paused || audio.ended) resume();
    else audio.pause();
  }

  function jumpTo(seconds) {
    const duration = Number.isFinite(audio.duration) ? audio.duration : current.duration;
    audio.currentTime = Math.max(0, Math.min(seconds, duration));
    syncTimeline();
    syncLyrics(true);
  }

  function move(direction, automatic = false) {
    if (direction === -1 && audio.currentTime > 3) {
      jumpTo(0);
      return;
    }
    const index = queue.indexOf(current) + direction;
    if (automatic && index >= queue.length && repetition === 'off') return;
    const next = queue[(index + queue.length) % queue.length];
    select(next);
    resume();
  }

  function setShuffle(enabled) {
    shuffle.setAttribute('aria-pressed', String(enabled));
    if (!enabled) {
      queue = tracks;
      return;
    }
    const other = tracks.filter(track => track !== current);
    for (let i = other.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i + 1));
      [other[i], other[j]] = [other[j], other[i]];
    }
    queue = [current, ...other];
  }

  function cycleRepeat() {
    const modes = ['off', 'all', 'one'];
    repetition = modes[(modes.indexOf(repetition) + 1) % modes.length];
    const label = {off: 'リピートなし', all: '全曲リピート', one: '1曲リピート'}[repetition];
    repeat.setAttribute('aria-pressed', String(repetition !== 'off'));
    repeat.setAttribute('aria-label', label);
    repeat.title = label;
    repeat.querySelector('span').hidden = repetition !== 'one';
    audio.loop = repetition === 'one';
  }

  async function showDownloads() {
    const cached = new Set((await downloadCache.keys()).map(request => request.url));
    let count = 0;
    for (const row of rows) {
      const track = byId.get(row.dataset.track);
      const button = row.querySelector('[data-save]');
      const saved = cached.has(audioPath(track));
      if (saved) ++count;
      button.toggleAttribute('data-saved', saved);
      button.title = `${track.title}${saved ? 'のオフライン保存を削除' : 'をオフライン保存'}`;
      button.setAttribute('aria-label', button.title);
      button.disabled = busy;
    }
    const allSaved = count === tracks.length;
    $('#music-offline-count').textContent = `オフライン保存 ${count} / ${tracks.length}曲`;
    saveAll.toggleAttribute('data-saved', allSaved);
    saveAll.querySelector('span').textContent = allSaved ? '全曲のオフライン保存を削除' : '全曲をオフライン保存';
    saveAll.disabled = busy;
  }

  async function updateDownloads(selected, remove) {
    if (busy || !downloadCache) return;
    busy = true;
    let complete = 0;
    try {
      await showDownloads();
      for (const track of selected) {
        const url = audioPath(track);
        status(remove ? 'オフライン保存を削除中…' : `「${track.title}」を保存中（${complete + 1} / ${selected.length}）…`);
        if (remove) {
          await downloadCache.delete(url);
        } else if (!await downloadCache.match(url)) {
          const response = await fetch(url, {cache: 'no-store'});
          if (response.status !== 200 || !response.headers.get('Content-Type')?.startsWith('audio/')) {
            throw new Error('Unable to fetch complete audio');
          }
          await downloadCache.put(url, response);
        }
        ++complete;
      }
      status(remove ? 'オフライン保存を削除しました。' : `${complete}曲をオフラインで再生できます。`);
    } catch {
      status(`${remove ? '削除' : '保存'}できた曲は ${complete} / ${selected.length} 曲です。接続状況と端末の空き容量を確認してください。`);
    } finally {
      busy = false;
      await showDownloads().catch(() => {});
    }
  }

  async function activateDownloads() {
    try {
      const registration = await navigator.serviceWorker.ready;
      downloadCache = await caches.open(`repubs-music-audio-v1:${registration.scope}`);
      await showDownloads();
    } catch {
      $('#music-offline-count').textContent = 'この環境ではオフライン保存を利用できません。';
    }
  }

  for (const row of rows) {
    const track = byId.get(row.dataset.track);
    row.querySelector('[data-select]').addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (track === current) togglePlayback();
      else {
        select(track);
        resume();
      }
    });
    const button = row.querySelector('[data-save]');
    button.disabled = true;
    button.addEventListener('click', () => updateDownloads([track], button.hasAttribute('data-saved')));
  }
  saveAll.disabled = true;
  saveAll.addEventListener('click', () => updateDownloads(tracks, saveAll.hasAttribute('data-saved')));
  for (const button of languageButtons) {
    button.addEventListener('click', () => {
      language = button.dataset.language;
      storePreferences();
      renderLyrics();
    });
  }
  for (const event of ['wheel', 'touchmove']) scroller.addEventListener(event, () => setFollowing(false), {passive: true});
  follow.addEventListener('click', () => setFollowing(!following));

  start.addEventListener('click', togglePlayback);
  play.addEventListener('click', togglePlayback);
  $('#music-previous').addEventListener('click', () => move(-1));
  $('#music-next').addEventListener('click', () => move(1));
  shuffle.addEventListener('click', () => setShuffle(shuffle.getAttribute('aria-pressed') !== 'true'));
  repeat.addEventListener('click', cycleRepeat);
  seek.addEventListener('input', () => jumpTo(Number(seek.value)));
  volume.addEventListener('input', () => {
    audio.volume = Number(volume.value);
    audio.muted = false;
    storePreferences();
  });
  mute.addEventListener('click', () => { audio.muted = !audio.muted; });

  for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked']) {
    audio.addEventListener(event, () => { syncTimeline(); syncLyrics(); });
  }
  audio.addEventListener('playing', () => { syncPlay(); syncLyrics(); });
  audio.addEventListener('pause', syncPlay);
  audio.addEventListener('volumechange', syncVolume);
  audio.addEventListener('ended', () => { syncPlay(); syncLyrics(); move(1, true); });

  if ('mediaSession' in navigator) {
    const actions = {
      play: resume,
      pause: () => audio.pause(),
      previoustrack: () => move(-1),
      nexttrack: () => move(1),
      seekto: ({seekTime}) => jumpTo(seekTime),
      seekbackward: ({seekOffset = 10}) => jumpTo(audio.currentTime - seekOffset),
      seekforward: ({seekOffset = 10}) => jumpTo(audio.currentTime + seekOffset),
    };
    for (const [action, handler] of Object.entries(actions)) {
      try { navigator.mediaSession.setActionHandler(action, handler); } catch {}
    }
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    install.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = undefined;
    install.hidden = true;
    status('RePubSをインストールしました。');
  });
  install.addEventListener('click', async () => {
    if (!installPrompt) {
      status('ブラウザのメニューから「アプリをインストール」または「ホーム画面に追加」を選んでください。');
      return;
    }
    const prompt = installPrompt;
    installPrompt = undefined;
    try { await prompt.prompt(); } catch { status('ブラウザのメニューからインストールできます。'); }
  });

  $('#music-page-tools').hidden = false;
  install.hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  $('#music-offline-count').textContent = 'オフライン保存を準備中…';
  if ('serviceWorker' in navigator && 'caches' in window) activateDownloads();
  else $('#music-offline-count').textContent = 'この環境ではオフライン保存を利用できません。';
  $('#music-dock').hidden = false;
  $('#main').classList.add('music-ready');
  select(current, false);
  syncVolume();
  window.addEventListener('pageshow', () => { if (downloadCache) showDownloads().catch(() => {}); });
})();
