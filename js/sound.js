/* School Office sound, made in the browser with WebAudio (no audio files).
   - Room: a slow old-world waltz in D minor for solo piano (an original tune,
     not a copy of any film theme), with the library clock ticking on each beat.
     The whole piece is worked out once, after the first tap, into a single
     recording that loops. After that the browser only plays it back, so a busy
     page (camera, typing, new art) can't make it stutter.
   - Taps: a small wooden tap for choices, a lower one for 戻る, a paper
     rustle when a form opens, and a little desk bell when Ambrose nods.
   Browsers allow sound only after a tap, so start() is called from one.
   Everything is quiet on purpose: it should sit behind the room, not in front. */
(function () {
  "use strict";

  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;     // everything
  let fxBus = null;      // taps
  let running = false;

  const LEVEL = { master: 0.9, room: 0.3, fx: 0.7 };

  /* ---------- The tune ---------- */

  const BEAT = 1.0;      // 60 BPM: one beat a second, so the clock ticks in time
  const N = (name) => {
    // "A4", "G#4", "Bb3" -> Hz
    const m = /^([A-G])([#b]?)(\d)$/.exec(name);
    const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] +
      (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) - 4) * 12;
    return 440 * Math.pow(2, semis / 12);
  };

  // Left hand: bass note on beat one, then the chord, softly, on two and three.
  const CH = {
    Dm:  ["D2",  ["A3", "D4", "F4"]],
    DmA: ["A2",  ["A3", "D4", "F4"]],
    D7:  ["D2",  ["A3", "C4", "F#4"]],
    Gm:  ["G2",  ["G3", "Bb3", "D4"]],
    Eo:  ["E2",  ["G3", "Bb3", "D4"]],
    A7:  ["A2",  ["G3", "C#4", "E4"]],
    Eb:  ["Eb2", ["G3", "Bb3", "Eb4"]],
    F:   ["F2",  ["A3", "C4", "F4"]],
    C7:  ["C2",  ["G3", "Bb3", "E4"]],
    Bb:  ["Bb2", ["F3", "Bb3", "D4"]]
  };

  // 32 bars of 3/4: chord, then melody as [note, beats]. "-" is a rest.
  const BARS = [
    ["Dm",  [["F5", 2], ["E5", 1]]],
    ["Dm",  [["D5", 2], ["A4", 1]]],
    ["Gm",  [["Bb4", 2], ["D5", 1]]],
    ["Gm",  [["G4", 3]]],
    ["Eo",  [["Bb4", 1], ["A4", 1], ["G4", 1]]],
    ["A7",  [["C#5", 2], ["E5", 1]]],
    ["Dm",  [["D5", 3]]],
    ["Dm",  [["-", 2], ["A4", 1]]],
    ["Dm",  [["F5", 2], ["G5", 1]]],
    ["D7",  [["A5", 2], ["F#5", 1]]],
    ["Gm",  [["G5", 2], ["D5", 1]]],
    ["Gm",  [["Bb4", 3]]],
    ["Eb",  [["G4", 1], ["Bb4", 1], ["Eb5", 1]]],
    ["A7",  [["C#5", 2], ["A4", 1]]],
    ["Dm",  [["D5", 3]]],
    ["Dm",  [["-", 3]]],
    ["F",   [["A4", 1], ["C5", 1], ["F5", 1]]],
    ["F",   [["A5", 2], ["G5", 1]]],
    ["C7",  [["E5", 2], ["G5", 1]]],
    ["C7",  [["Bb4", 3]]],
    ["Bb",  [["D5", 1], ["F5", 1], ["Bb5", 1]]],
    ["Bb",  [["A5", 1], ["G5", 1], ["F5", 1]]],
    ["Eo",  [["E5", 2], ["D5", 1]]],
    ["A7",  [["C#5", 3]]],
    ["Dm",  [["F5", 2], ["E5", 1]]],
    ["Dm",  [["D5", 2], ["A4", 1]]],
    ["Gm",  [["Bb4", 2], ["D5", 1]]],
    ["Eb",  [["G4", 2], ["Eb5", 1]]],
    ["DmA", [["D5", 2], ["F5", 1]]],
    ["A7",  [["E5", 2], ["C#5", 1]]],
    ["Dm",  [["D5", 3]]],
    ["Dm",  [["-", 3]]]
  ];

  function ensure() {
    if (ctx || !AC) return !!ctx;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    master = ctx.createGain();
    master.gain.value = LEVEL.master;
    master.connect(comp).connect(ctx.destination);

    fxBus = ctx.createGain();
    fxBus.gain.value = LEVEL.fx;
    fxBus.connect(master);
    return true;
  }

  const now = () => ctx.currentTime;

  function noiseBurst(ms) {
    const len = Math.max(1, Math.round(ctx.sampleRate * ms / 1000));
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource();
    s.buffer = b;
    return s;
  }

  /* ---------- Piano ---------- */

  // One struck piano note as raw samples: a stack of slightly stretched
  // overtones that die away at their own speeds (high ones first), each with a
  // quick early fall and a long quiet tail, plus the soft thud of the hammer.
  function pianoNote(freq, rate) {
    const len = Math.round(rate * 4.5);
    const d = new Float32Array(len);
    const stretch = 0.0003 * Math.pow(freq / 220, 0.8);
    const life = 2.6 * Math.pow(220 / freq, 0.45);
    let sum = 0;
    for (let n = 1; n <= 14; n++) {
      const f = freq * n * Math.sqrt(1 + stretch * n * n);
      if (f > Math.min(7000, rate * 0.45)) break;
      const amp = Math.pow(n, -1.15) * Math.exp(-f / 1900) * (n === 7 ? 0.4 : 1);
      sum += amp;
      const tau = life / (1 + 0.35 * (n - 1));
      // Two strings a hair apart, so the tone shimmers a little as it fades.
      [[0.6, -0.00022], [0.4, 0.00022]].forEach(([share, off], k) => {
        const w = 2 * Math.PI * f * (1 + off) / rate;
        const c = 2 * Math.cos(w);
        let y1 = Math.sin(n + k - w), y2 = Math.sin(n + k - 2 * w);
        let fast = amp * share * 0.6, slow = amp * share * 0.4;
        const kf = Math.exp(-1 / (tau * 0.22 * rate)), ks = Math.exp(-1 / (tau * rate));
        for (let i = 0; i < len; i++) {
          const y = c * y1 - y2;
          y2 = y1; y1 = y;
          d[i] += y * (fast + slow);
          fast *= kf; slow *= ks;
        }
      });
    }
    const attack = Math.round(rate * 0.004), tail = Math.round(rate * 0.3);
    let thud = 0;
    for (let i = 0; i < len; i++) {
      thud += 0.12 * ((Math.random() * 2 - 1) - thud);
      d[i] = d[i] / sum + thud * 0.25 * Math.exp(-i / (rate * 0.012));
      if (i < attack) d[i] *= i / attack;
      if (i > len - tail) d[i] *= (len - i) / tail;
    }
    return d;
  }

  // The sound of the room itself: a soft, dark two-second fade of noise.
  function roomEcho(oc) {
    const len = Math.round(oc.sampleRate * 2);
    const b = oc.createBuffer(2, len, oc.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < len; i++) {
        const x = i / len;
        low += (0.45 - 0.33 * x) * ((Math.random() * 2 - 1) - low);
        d[i] = low * Math.exp(-5 * x) * Math.min(1, i / (oc.sampleRate * 0.012));
      }
    }
    return b;
  }

  /* ---------- Recording ----------
     Adds every note of the piece into memory once, a bar at a time so the page
     never waits, gives it the sound of the room, then folds the last ringing
     notes back over the first bars so the loop has no seam. */

  const LOOP = BARS.length * 3 * BEAT;
  const TAIL = 4;
  let recording = null;    // a promise for the finished loop

  function offline() {
    const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    // A lower rate halves the memory and the piano has nothing up there to
    // lose. Older Safari refuses it and gets the normal rate.
    try { return new O(2, Math.ceil((LOOP + TAIL) * 24000), 24000); }
    catch (e) { return new O(2, Math.ceil((LOOP + TAIL) * ctx.sampleRate), ctx.sampleRate); }
  }

  const breathe = () => new Promise((r) => setTimeout(r, 0));

  async function record() {
    const oc = offline();
    const rate = oc.sampleRate;
    const piano = oc.createBuffer(1, oc.length, rate);
    const clock = oc.createBuffer(1, oc.length, rate);
    const mix = piano.getChannelData(0);
    const ticks = clock.getChannelData(0);

    const notes = {};
    for (const [chord, tune] of BARS) {
      for (const name of [CH[chord][0], ...CH[chord][1], ...tune.map((n) => n[0])]) {
        if (name === "-" || notes[name]) continue;
        notes[name] = pianoNote(N(name), rate);
        await breathe();
      }
    }

    // level: how hard (softer is also darker). until: when the damper falls.
    function strike(name, t, level, until) {
      const d = notes[name];
      const from = Math.round(t * rate);
      const damp = Math.round((until - t) * rate);
      const end = Math.min(d.length, damp + rate, mix.length - from);
      const k = 1 - Math.exp(-2 * Math.PI * (1100 + level * 6000) / rate);
      const fall = Math.exp(-1 / (0.12 * rate));
      let low = 0, g = level;
      for (let i = 0; i < end; i++) {
        low += k * (d[i] - low);
        if (i > damp) g *= fall;
        mix[from + i] += low * g;
      }
    }

    for (let b = 0; b < BARS.length; b++) {
      const [chord, tune] = BARS[b];
      const t0 = b * 3 * BEAT;
      const barEnd = t0 + 3 * BEAT;
      // Each eight-bar phrase swells toward its middle and settles again.
      const swell = 0.82 + 0.18 * Math.sin(Math.PI * ((b % 8) + 0.5) / 8);
      const late = () => Math.random() * 0.014;
      const [low, hand] = CH[chord];
      strike(low, t0 + late(), 0.34 * swell, barEnd);
      for (const beat of [1, 2]) {
        const t = t0 + beat * BEAT + late();
        hand.forEach((name, i) => strike(name, t + i * 0.009, (beat === 1 ? 0.13 : 0.1) * swell, barEnd));
      }
      let pos = 0;
      for (const [note, beats] of tune) {
        const t = t0 + pos * BEAT;
        if (note !== "-") strike(note, t + 0.012 + late(), 0.42 * swell, t + beats * BEAT + 0.1);
        pos += beats;
      }
      // Library clock: tick, tock, on every beat, barely there.
      for (let i = 0; i < 3; i++) {
        const from = Math.round((t0 + i * BEAT) * rate);
        const w = 2 * Math.PI * ((b * 3 + i) % 2 ? 2400 : 3000) / rate;
        const n = Math.round(rate * 0.018);
        for (let x = 0; x < n; x++) {
          ticks[from + x] = 0.02 * Math.sin(w * x) * (0.6 + 0.4 * Math.random()) * Math.pow(1 - x / n, 3);
        }
      }
      await breathe();
    }

    const play = (buffer) => {
      const s = oc.createBufferSource();
      s.buffer = buffer;
      s.start(0);
      return s;
    };
    const room = oc.createConvolver();
    room.buffer = roomEcho(oc);
    const wet = oc.createGain();
    wet.gain.value = 0.55;
    const dry = play(piano);
    dry.connect(oc.destination);
    dry.connect(room).connect(wet).connect(oc.destination);
    play(clock).connect(oc.destination);

    const full = await new Promise((done, fail) => {
      oc.oncomplete = (e) => done(e.renderedBuffer);
      const p = oc.startRendering();
      if (p && p.catch) p.catch(fail);
    });

    const len = Math.round(LOOP * rate);
    const loop = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const from = full.getChannelData(ch);
      const to = loop.getChannelData(ch);
      to.set(from.subarray(0, len));
      for (let i = len; i < from.length; i++) to[i - len] += from[i];
    }
    return loop;
  }

  let playing = null;      // { source, gain } while the music is on

  function playMusic() {
    if (!recording) recording = record();
    const mine = recording;
    mine.then((loop) => {
      if (!running || playing) return;
      const source = ctx.createBufferSource();
      source.buffer = loop;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, now());
      gain.gain.setTargetAtTime(LEVEL.room, now(), 0.25);
      source.connect(gain).connect(master);
      source.start(now() + 0.05);
      playing = { source, gain };
    }).catch(() => { recording = null; });   // no music; the taps still work
  }

  function stopMusic(fade) {
    if (!playing) return;
    const { source, gain } = playing;
    playing = null;
    gain.gain.cancelScheduledValues(now());
    gain.gain.setTargetAtTime(0, now(), fade / 3);
    source.stop(now() + fade * 2);
  }

  /* ---------- Taps ---------- */

  // A small wooden tap: a click of noise plus two quick wood tones.
  // (The old taps slid a low tone downward, which sounded rude.)
  function woodTap(t, pitch, level) {
    const s = noiseBurst(8);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 2000;
    const ng = ctx.createGain();
    ng.gain.value = level * 0.6;
    s.connect(hp).connect(ng).connect(fxBus);
    s.start(t);
    [[1, 1, 0.06], [2.76, 0.35, 0.035]].forEach(([m, amp, decay]) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = pitch * m;
      const g = ctx.createGain();
      g.gain.setValueAtTime(level * amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(fxBus);
      o.start(t);
      o.stop(t + decay + 0.02);
    });
  }

  // A little brass desk bell, struck softly.
  function deskBell(t) {
    [[1, 1, 1.6], [2.76, 0.4, 0.9], [5.4, 0.15, 0.5]].forEach(([m, amp, decay]) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = 1760 * m;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.07 * amp, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(fxBus);
      o.start(t);
      o.stop(t + decay + 0.05);
    });
  }

  /* ---------- Public ---------- */

  // Safari and Chrome keep a new AudioContext suspended until a tap. resume()
  // must be called inside that tap; Safari also needs a sound to start in it,
  // so a silent one-sample buffer is played to wake the speakers.
  function unlock() {
    if (!ctx) return;
    if (ctx.state !== "running") {
      const p = ctx.resume();
      if (p && p.catch) p.catch(() => {});
    }
    const b = ctx.createBuffer(1, 1, ctx.sampleRate);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  }

  let enabled = true;

  window.OfficeSound = {
    available: !!AC,

    // Call from a tap. Starts the room if sound is on.
    start() {
      if (!enabled || !ensure()) return;
      unlock();
      if (running) return;
      running = true;
      playMusic();
    },

    stop(fadeSeconds) {
      if (!ctx || !running) return;
      running = false;
      stopMusic(fadeSeconds || 1.2);
    },

    setEnabled(on) {
      enabled = !!on;
      if (!enabled) this.stop(0.6);
      else this.start();
    },

    tap(back) {
      if (!enabled || !ensure()) return;
      unlock();
      const t = now() + 0.005;
      if (back) woodTap(t, 900, 0.3);
      else woodTap(t, 1250, 0.3);
    },

    rustle() {
      if (!enabled || !ctx || !running) return;
      const t = now();
      const s = noiseBurst(260);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(3200, t);
      bp.frequency.exponentialRampToValueAtTime(1200, t + 0.26);
      const g = ctx.createGain();
      g.gain.value = 0.12;
      s.connect(bp).connect(g).connect(fxBus);
      s.start(t);
    },

    stamp() {
      if (!enabled || !ctx || !running) return;
      deskBell(now() + 0.05);
    }
  };

  // Quiet when the tab is hidden, back when it returns.
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (running) ctx.resume();
  });
})();
