/* =========================================================
   Mobile UX Lab · HCI — lógica del laboratorio
   - Cambiar de plataforma sin interrumpir la música
   - Condiciones de uso (oscuro, texto, Safe Areas, movimiento, notch)
   - TODO 1 (resuelto): color semilla de Material Design
   - TODO 2 (resuelto): botón "Reiniciar pista"
   - Audio local original: se sintetiza en el navegador (Web Audio)
   ========================================================= */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const phone = $('#phone');
  const STORE = 'mobile-ux-lab-v1';

  /* ---------- Pistas (todas originales, generadas por código) ---------- */
  const TRACKS = [
    { title: 'Electric Sunset', artist: 'Pulse Lab', genre: 'Synthwave', num: '01', bpm: 100,
      prog: [[57, 'm'], [53, 'M'], [48, 'M'], [55, 'M']],
      art: { sky1: '#2b1055', sky2: '#7b2c8f', sky3: '#ff6a5a', sun1: '#ffe27a', sun2: '#ff7a3d', ring: '#ffd1f2', hill: '#2a0e45', floor: '#160a2c', grid: '#ff4fd8' } },
    { title: 'Neon Tides', artist: 'Pulse Lab', genre: 'Chillwave', num: '02', bpm: 88,
      prog: [[50, 'm'], [46, 'M'], [53, 'M'], [48, 'M']],
      art: { sky1: '#06243f', sky2: '#0f6a8a', sky3: '#4fe3c1', sun1: '#effffb', sun2: '#56d6e8', ring: '#b5fff0', hill: '#062033', floor: '#03131f', grid: '#2ff0d2' } },
    { title: 'Midnight Grid', artist: 'Pulse Lab', genre: 'Darksynth', num: '03', bpm: 112,
      prog: [[52, 'm'], [48, 'M'], [55, 'M'], [50, 'M']],
      art: { sky1: '#07040f', sky2: '#2a0b3d', sky3: '#c2185b', sun1: '#ff9bd2', sun2: '#e0115f', ring: '#ff9bd2', hill: '#100618', floor: '#07030c', grid: '#7c4dff' } }
  ];

  /* ---------- Síntesis del audio ---------- */
  const mtof = m => 440 * 2 ** ((m - 69) / 12);
  const triad = (root, type) => [0, type === 'm' ? 3 : 4, 7].map(i => {
    let n = root + i; while (n < 55) n += 12; while (n > 67) n -= 12; return n;
  }).sort((a, b) => a - b);

  async function renderTrack(t) {
    const sr = 32000, spb = 60 / t.bpm, bar = 4 * spb, bars = 16, len = bars * bar + 2;
    const ctx = new OfflineAudioContext(2, Math.ceil(len * sr), sr);
    const master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    master.gain.setValueAtTime(0.75, 0);
    master.gain.setValueAtTime(0.75, (bars - 1) * bar);
    master.gain.linearRampToValueAtTime(0.0001, len - 0.1);

    // Eco para el arpegio
    const dly = ctx.createDelay(1.5), fb = ctx.createGain(), wet = ctx.createGain(), dlp = ctx.createBiquadFilter();
    dly.delayTime.value = spb * 0.75; fb.gain.value = 0.36; wet.gain.value = 0.32; dlp.frequency.value = 2800;
    dly.connect(dlp).connect(fb).connect(dly); dlp.connect(wet).connect(master);

    const noise = ctx.createBuffer(1, sr, sr);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    const env = (g, t0, peak, decay) => {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    };
    const kick = t0 => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(140, t0); o.frequency.exponentialRampToValueAtTime(42, t0 + 0.12);
      env(g, t0, 1, 0.34); o.connect(g).connect(master); o.start(t0); o.stop(t0 + 0.4);
    };
    const snare = t0 => {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8;
      env(g, t0, 0.42, 0.18); n.connect(f).connect(g).connect(master); n.start(t0); n.stop(t0 + 0.2);
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = 190; env(og, t0, 0.25, 0.08);
      o.connect(og).connect(master); o.start(t0); o.stop(t0 + 0.1);
      g.connect(dly);
    };
    const hat = (t0, v) => {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = noise; f.type = 'highpass'; f.frequency.value = 8000;
      env(g, t0, v, 0.05); n.connect(f).connect(g).connect(master); n.start(t0, Math.random() * 0.5); n.stop(t0 + 0.06);
    };
    const bass = (t0, m, d) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = mtof(m);
      f.type = 'lowpass'; f.Q.value = 5; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(220, t0 + d);
      env(g, t0, 0.3, d); o.connect(f).connect(g).connect(master); o.start(t0); o.stop(t0 + d + 0.02);
    };
    const pad = (t0, notes, d) => {
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.frequency.value = 1300;
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.05, t0 + 0.6);
      g.gain.setValueAtTime(0.05, t0 + d - 0.25); g.gain.linearRampToValueAtTime(0.0001, t0 + d + 0.15);
      f.connect(g).connect(master);
      notes.forEach(n => [-8, 8].forEach(cents => {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n); o.detune.value = cents;
        o.connect(f); o.start(t0); o.stop(t0 + d + 0.2);
      }));
    };
    const arp = (t0, m, pan) => {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner();
      o.type = 'square'; o.frequency.value = mtof(m); f.frequency.value = 2400; p.pan.value = pan;
      env(g, t0, 0.06, 0.17); o.connect(f).connect(g).connect(p); p.connect(master); p.connect(dly);
      o.start(t0); o.stop(t0 + 0.2);
    };

    for (let b = 0; b < bars; b++) {
      const t0 = b * bar + 0.02, [root, type] = t.prog[b % 4], notes = triad(root, type);
      let r = root; while (r > 45) r -= 12; while (r < 33) r += 12;
      pad(t0, notes, bar);
      if (b >= 2 && b < 15) for (let i = 0; i < 8; i++) hat(t0 + i * spb / 2, i % 2 ? 0.11 : 0.05);
      if (b >= 4 && b < 15) {
        for (let i = 0; i < 4; i++) { kick(t0 + i * spb); if (i % 2) snare(t0 + i * spb); }
        [0, 0, 12, 0, 0, 12, 0, 7].forEach((o, i) => bass(t0 + i * spb / 2, r + o, spb / 2 * 0.9));
      }
      if (b >= 4) {
        const seq = [...notes, notes[0] + 12];
        const shift = b >= 8 && b < 12 ? 24 : 12;
        for (let i = 0; i < 16; i++) arp(t0 + i * spb / 4, seq[[0, 1, 2, 3, 2, 1, 2, 3][i % 8]] + shift, i % 2 ? 0.35 : -0.35);
      }
    }
    return toWav(await ctx.startRendering());
  }

  function toWav(buf) {
    const ch = 2, n = buf.length, sr = buf.sampleRate, size = n * ch * 2;
    const ab = new ArrayBuffer(44 + size), v = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + size, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, size, true);
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    for (let i = 0, o = 44; i < n; i++) for (const d of [L, R]) {
      const s = Math.max(-1, Math.min(1, d[i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2;
    }
    return new Blob([ab], { type: 'audio/wav' });
  }

  const cache = {};
  const getUrl = i => cache[i] ||= renderTrack(TRACKS[i]).then(b => URL.createObjectURL(b));

  /* ---------- Estado persistente ---------- */
  const state = { platform: 'android', conds: {}, seed: '#6750a4', reto: [false, false, false, false], track: 0 };
  try { Object.assign(state, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) { /* sin almacenamiento */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* ignorar */ } };

  const announce = msg => { const a = $('#announce'); a.textContent = ''; setTimeout(() => (a.textContent = msg), 30); };
  const fmt = s => !isFinite(s) ? '0:00' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const fill = el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%');

  /* ---------- Reproductor ---------- */
  const audio = new Audio();
  audio.preload = 'auto';
  const playBtn = $('#playBtn'), seek = $('#seek'), vol = $('#vol'), loading = $('#loading');
  let dragging = false, wantPlay = false, ready = false;

  function paintTrack() {
    const t = TRACKS[state.track];
    $('#tTitle').textContent = t.title;
    $('#tSub').textContent = `${t.artist} · ${t.genre}`;
    $('#artNum').textContent = t.num;
    const art = $('#art');
    Object.entries(t.art).forEach(([k, v]) => art.style.setProperty('--' + k, v));
    $$('#lib button').forEach((b, i) => b.setAttribute('aria-current', i === state.track));
  }

  async function load(i, autoplay) {
    state.track = (i + TRACKS.length) % TRACKS.length; save();
    const mine = state.track;
    paintTrack();
    audio.pause();
    seek.value = 0; fill(seek); $('#cur').textContent = '0:00';
    ready = false; wantPlay = !!autoplay; loading.textContent = 'Preparando audio…';
    try {
      const url = await getUrl(mine);
      if (mine !== state.track) return;
      audio.src = url;
      loading.textContent = '';
      ready = true;
      if (wantPlay) play();
    } catch (e) {
      loading.textContent = 'Este navegador no permite generar el audio.';
    }
  }
  function play() { audio.play().catch(() => {}); }
  function toggle() {
    if (!ready) { wantPlay = !wantPlay; loading.textContent = wantPlay ? 'Preparando audio… sonará en cuanto esté listo' : 'Preparando audio…'; return; }
    audio.paused ? play() : audio.pause();
  }
  function restart() { // TODO 2 (resuelto)
    if (!ready) return;
    audio.currentTime = 0; play(); announce('Pista reiniciada');
  }

  audio.addEventListener('play', () => {
    phone.classList.add('playing');
    playBtn.setAttribute('aria-label', 'Pausar'); playBtn.setAttribute('aria-pressed', 'true');
    $('#playIcon').setAttribute('href', '#i-pause');
  });
  audio.addEventListener('pause', () => {
    phone.classList.remove('playing');
    playBtn.setAttribute('aria-label', 'Reproducir'); playBtn.setAttribute('aria-pressed', 'false');
    $('#playIcon').setAttribute('href', '#i-play');
  });
  audio.addEventListener('loadedmetadata', () => {
    $('#dur').textContent = fmt(audio.duration);
    const d = $$('#lib .dur')[state.track]; if (d) d.textContent = fmt(audio.duration);
  });
  audio.addEventListener('timeupdate', () => {
    if (dragging || !audio.duration) return;
    seek.value = Math.round((audio.currentTime / audio.duration) * 1000); fill(seek);
    $('#cur').textContent = fmt(audio.currentTime);
    seek.setAttribute('aria-valuetext', `${fmt(audio.currentTime)} de ${fmt(audio.duration)}`);
  });
  audio.addEventListener('ended', () => load(state.track + 1, true));

  seek.addEventListener('input', () => {
    dragging = true; fill(seek);
    if (audio.duration) { audio.currentTime = (seek.value / 1000) * audio.duration; $('#cur').textContent = fmt(audio.currentTime); }
  });
  seek.addEventListener('change', () => (dragging = false));
  vol.addEventListener('input', () => {
    audio.volume = vol.value / 100; fill(vol);
    $('#volV').textContent = vol.value + '%'; vol.setAttribute('aria-valuetext', vol.value + '%');
  });
  audio.volume = vol.value / 100; fill(vol); fill(seek);

  playBtn.addEventListener('click', toggle);
  $('#restartBtn').addEventListener('click', restart);
  $('#prevBtn').addEventListener('click', () => audio.currentTime > 3 ? (audio.currentTime = 0) : load(state.track - 1, !audio.paused));
  $('#nextBtn').addEventListener('click', () => load(state.track + 1, !audio.paused));
  $('#repeatBtn').addEventListener('click', e => {
    audio.loop = !audio.loop; e.currentTarget.setAttribute('aria-pressed', audio.loop);
    announce(audio.loop ? 'Repetir pista activado' : 'Repetir pista desactivado');
  });

  /* ---------- Biblioteca y navegación inferior ---------- */
  $('#lib').innerHTML = TRACKS.map((t, i) => {
    const vars = Object.entries(t.art).map(([k, v]) => `--${k}:${v}`).join(';');
    return `<li><button type="button" data-i="${i}"><span class="thumb" style="background:linear-gradient(${t.art.sky1},${t.art.sky3});${vars}"></span>
      <span><b>${t.title}</b><small>${t.artist} · ${t.genre}</small></span><span class="dur">${fmt(16 * 4 * 60 / t.bpm + 2)}</span></button></li>`;
  }).join('');
  $('#lib').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    load(+b.dataset.i, true); showView('player');
  });

  function showView(v) {
    $$('.tab').forEach(t => t.dataset.view === v ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'));
    $('#view-player').hidden = v !== 'player';
    $('#view-library').hidden = v !== 'library';
    $('#viewTitle').textContent = v === 'player' ? 'Reproduciendo' : 'Biblioteca';
    $('.views').scrollTop = 0;
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => showView(t.dataset.view)));

  /* ---------- Plataforma y condiciones ---------- */
  const OBS = {
    android: 'Android: superficies tonales, botón principal destacado y navegación inferior con indicador de selección.',
    ios: 'iOS: controles ligeros, navegación inferior y contenido protagonista. Observa la Dynamic Island y el indicador de inicio.'
  };
  function observe() {
    const c = state.conds, p = state.platform;
    let t = OBS[p];
    if (p === 'ios' && c.notch) t = 'iOS con notch clásico: la muesca ocupa la parte superior y la barra de estado se reparte a sus lados.';
    if (c.safe) t += ' Las franjas rojas marcan el espacio del sistema: ningún control queda debajo.';
    if (c.bigtext) t += ' Con el texto ampliado la vista se desplaza en lugar de cortar contenido.';
    if (c.dark) t += p === 'android' ? ' En oscuro, Material aclara el color primario para mantener el contraste.' : ' En oscuro, iOS usa negro puro y colores del sistema más luminosos.';
    $('#observeText').textContent = t;
  }

  function setPlatform(p, fromUser) {
    if (fromUser && !audio.paused && p !== state.platform) { state.reto[0] = true; paintReto(); }
    state.platform = p; save();
    phone.dataset.platform = p;
    $(`input[name=platform][value=${p}]`).checked = true;
    $('#stageLabel').textContent = p === 'android' ? 'Android · Material Design 3' : 'iOS · Human Interface Guidelines';
    $('.stage-label .dot').style.background = p === 'android' ? '#1aa260' : '#8e8e93';
    $('#seedGroup').classList.toggle('dim', p !== 'android');
    $$('#cmp [data-p], #cmp td').forEach(el => el.classList.remove('on'));
    const col = p === 'android' ? 1 : 2;
    $$('#cmp tr').forEach(tr => tr.cells[col] && tr.cells[col].classList.add('on'));
    observe();
    if (fromUser) announce(p === 'android' ? 'Interfaz Android' : 'Interfaz iOS');
  }
  $$('input[name=platform]').forEach(r => r.addEventListener('change', () => setPlatform(r.value, true)));

  function applyConds() {
    const c = state.conds;
    phone.classList.toggle('dark', !!c.dark);
    phone.style.setProperty('--fs', c.bigtext ? 1.3 : 1);
    phone.classList.toggle('show-safe', !!c.safe);
    phone.classList.toggle('notch', !!c.notch);
    document.body.classList.toggle('reduce', !!c.reduce);
    $('#iosTop').textContent = c.notch ? '47 px' : '54 px';
    observe();
  }
  $$('[data-cond]').forEach(cb => {
    cb.checked = !!state.conds[cb.dataset.cond];
    cb.addEventListener('change', () => { state.conds[cb.dataset.cond] = cb.checked; save(); applyConds(); });
  });

  /* ---------- TODO 1 (resuelto): color semilla de Material ---------- */
  const SEEDS = [['#6750a4', 'Violeta (base M3)'], ['#0b57d0', 'Azul'], ['#006a60', 'Verde azulado'], ['#b3261e', 'Rojo'], ['#8b5000', 'Ámbar'], ['#7d5260', 'Malva']];
  const sw = $('#swatches');
  sw.innerHTML = SEEDS.map(([c, n]) => `<button type="button" class="swatch" role="radio" style="--c:${c}" data-c="${c}" aria-label="${n}" title="${n}"></button>`).join('') +
    `<label class="swatch-custom" title="Color personalizado"><input type="color" id="seedPick" aria-label="Color personalizado"></label>`;
  function setSeed(c) {
    state.seed = c; save();
    phone.style.setProperty('--seed', c);
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
    phone.style.setProperty('--on-seed', 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5 ? '#1d1b20' : '#ffffff');
    let known = false;
    $$('.swatch', sw).forEach(s => { const on = s.dataset.c === c; known ||= on; s.setAttribute('aria-checked', on); s.tabIndex = on ? 0 : -1; });
    $('.swatch-custom').classList.toggle('on', !known);
    $('#seedPick').value = c;
    if (c !== '#6750a4') { state.reto[1] = true; paintReto(); }
  }
  sw.addEventListener('click', e => { const s = e.target.closest('.swatch'); if (s) setSeed(s.dataset.c); });
  sw.addEventListener('keydown', e => {
    const list = $$('.swatch', sw), i = list.indexOf(document.activeElement);
    if (i < 0 || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const n = list[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length];
    setSeed(n.dataset.c); n.focus();
  });
  $('#seedPick').addEventListener('input', e => setSeed(e.target.value));

  /* ---------- Reto ---------- */
  const retoBoxes = $$('#reto input');
  function paintReto() { retoBoxes.forEach((b, i) => (b.checked = !!state.reto[i])); save(); }
  retoBoxes.forEach((b, i) => b.addEventListener('change', () => { state.reto[i] = b.checked; save(); }));

  /* ---------- Teclado ---------- */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, tag = t.tagName;
    const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (e.key === ' ' && !inField && tag !== 'BUTTON' && tag !== 'SUMMARY' && tag !== 'LABEL') { e.preventDefault(); toggle(); return; }
    if (inField && t.type !== 'checkbox' && t.type !== 'radio') return;
    if (tag === 'INPUT' && t.type === 'radio') return; // las flechas mueven el grupo de radio
    const k = e.key.toLowerCase();
    if ((k === 'arrowleft' || k === 'arrowright') && audio.duration && !t.closest('#swatches')) {
      e.preventDefault(); audio.currentTime = Math.max(0, Math.min(audio.duration, audio.currentTime + (k === 'arrowright' ? 5 : -5)));
    } else if (k === 'r') restart();
    else if (k === 'a') setPlatform('android', true);
    else if (k === 'i') setPlatform('ios', true);
  });

  /* ---------- Inicio ---------- */
  setSeed(state.seed);
  paintReto();
  applyConds();
  setPlatform(state.platform);
  load(state.track || 0, false).then(() => { TRACKS.forEach((_, i) => i !== state.track && getUrl(i)); });
}
