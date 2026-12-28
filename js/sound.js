/* School Office sound, made in the browser with WebAudio (no audio files).
   - Room: a slow old-world waltz in A minor (an original tune, not a copy of
     any film theme). Mandolin melody, a plucked bass on beat one, soft
     strummed chords on beats two and three, and the library clock ticking
     on every beat. Every note is plucked and fades: nothing is held or slides.
   - Taps: a small wooden tap for choices, a lower one for 戻る, a paper
     rustle when a form opens, and a little desk bell when Ambrose nods.
   Browsers allow sound only after a tap, so start() is called from one.
   Everything is quiet on purpose: it should sit behind the room, not in front. */
(function () {
  "use strict";

  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;     // everything
  let roomBus = null;    // music and clock (faded on leave / toggled off)
  let fxBus = null;      // taps
  let echo = null;       // a little room echo for the music
  let schedTimer = null;
  let running = false;

  const LEVEL = { master: 0.9, room: 0.8, fx: 0.7 };

  /* ---------- The tune ---------- */

  const BEAT = 1.0;      // 60 BPM: one beat a second, so the clock ticks in time
  const N = (name) => {
    // "A4", "G#4", "Bb3" -> Hz
    const m = /^([A-G])([#b]?)(\d)$/.exec(name);
    const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] +
      (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) - 4) * 12;
    return 440 * Math.pow(2, semis / 12);
  };

  // Chords: bass note, then the three notes strummed on beats 2 and 3.
  const CH = {
    Am: ["A2", ["A3", "C4", "E4"]],
    Dm: ["D3", ["A3", "D4", "F4"]],
    E7: ["E2", ["G#3", "B3", "D4"]],
    F:  ["F2", ["A3", "C4", "F4"]],
    C:  ["C3", ["G3", "C4", "E4"]],
    G:  ["G2", ["G3", "B3", "D4"]]
  };

  // 16 bars of 3/4: chord, then melody as [note, beats]. "-" is a rest.
  // A long note is played as a mandolin tremolo (quick repeated plucks).
  const BARS = [
    ["Am", [["E4", 1], ["A4", 1], ["B4", 1]]],
    ["Am", [["C5", 2], ["B4", 1]]],
    ["Dm", [["A4", 1], ["D5", 1], ["C5", 1]]],
    ["Am", [["A4", 3]]],
    ["E7", [["G#4", 1], ["B4", 1], ["D5", 1]]],
    ["E7", [["E5", 2], ["D5", 1]]],
    ["Am", [["C5", 1], ["B4", 1], ["A4", 1]]],
    ["E7", [["B4", 3]]],
    ["Dm", [["F5", 2], ["E5", 1]]],
    ["Dm", [["D5", 1], ["A4", 1], ["D5", 1]]],
    ["Am", [["E5", 2], ["C5", 1]]],
    ["Am", [["A4", 3]]],
    ["F",  [["C5", 1], ["A4", 1], ["F4", 1]]],
    ["E7", [["G#4", 2], ["B4", 1]]],
    ["Am", [["A4", 3]]],
    ["Am", [["-", 3]]]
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

    roomBus = ctx.createGain();
    roomBus.gain.value = 0;
    roomBus.connect(master);
    fxBus = ctx.createGain();
    fxBus.gain.value = LEVEL.fx;
    fxBus.connect(master);

    // Short, dark echo so the plucks sound like they are in a wooden room.
    echo = ctx.createDelay(1);
    echo.delayTime.value = 0.23;
    const fb = ctx.createGain();
    fb.gain.value = 0.25;
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 1600;
    echo.connect(dark).connect(fb).connect(echo);
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    dark.connect(wet).connect(roomBus);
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

  /* ---------- Instruments (all plucked) ---------- */

  // One pluck of a doubled string: bright at first, then soft, then gone.
  function pluck(freq, t, opts) {
    const { level, ring, bright, type, out } = opts;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(bright, t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(300, bright * 0.25), t + ring * 0.6);
    lp.connect(g);
    g.connect(out || roomBus);
    g.connect(echo);
    [-4, 4].forEach((cents) => {
      const o = ctx.createOscillator();
      o.type = type || "sawtooth";
      o.frequency.value = freq;
      o.detune.value = cents;
      o.connect(lp);
      o.start(t);
      o.stop(t + ring + 0.05);
    });
  }

  // Mandolin: short single plucks, or a tremolo for long notes.
  function mandolin(freq, t, beats) {
    const dur = beats * BEAT;
    if (beats < 2) {
      pluck(freq, t, { level: 0.05, ring: 0.9, bright: 3200 });
      return;
    }
    // Tremolo: about 9 plucks a second, swelling a little then easing off.
    const step = 0.11;
    const count = Math.floor((dur - 0.15) / step);
    for (let i = 0; i < count; i++) {
      const x = i / count;
      const swell = 0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, x * 1.4));
      const jitter = (Math.random() - 0.5) * 0.012;
      pluck(freq, t + i * step + jitter, {
        level: 0.03 * swell * (i % 2 ? 0.8 : 1),
        ring: 0.22,
        bright: 2800
      });
    }
  }

  function bass(freq, t) {
    pluck(freq, t, { level: 0.07, ring: 1.5, bright: 900, type: "triangle" });
  }

  function strum(freqs, t, level) {
    freqs.forEach((f, i) => pluck(f, t + i * 0.012, { level, ring: 0.45, bright: 1800, type: "triangle" }));
  }

  // Library clock: tick, tock, on every beat, barely there.
  let tock = false;
  function tick(t) {
    const s = noiseBurst(18);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = tock ? 2400 : 3000;
    bp.Q.value = 6;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    s.connect(bp).connect(g).connect(roomBus);
    s.start(t);
    tock = !tock;
  }

  /* ---------- Scheduler ----------
     Notes are booked a little ahead on the audio clock, so timing stays
     steady even when the page is busy. */

  let nextBeatTime = 0;
  let beatIndex = 0;       // counts beats through the whole tune

  function scheduleBeat(t, i) {
    const bar = BARS[Math.floor(i / 3) % BARS.length];
    const beatInBar = i % 3;
    const [bassNote, chord] = CH[bar[0]];
    tick(t);
    if (beatInBar === 0) bass(N(bassNote), t);
    else strum(chord.map(N), t, beatInBar === 1 ? 0.03 : 0.024);
    // Melody notes that start on this beat
    let pos = 0;
    for (const [note, beats] of bar[1]) {
      if (pos === beatInBar && note !== "-") mandolin(N(note), t, beats);
      pos += beats;
    }
  }

  function scheduler() {
    while (nextBeatTime < now() + 0.4) {
      scheduleBeat(nextBeatTime, beatIndex);
      nextBeatTime += BEAT;
      beatIndex++;
    }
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
      roomBus.gain.cancelScheduledValues(now());
      roomBus.gain.setTargetAtTime(LEVEL.room, now(), 0.8);
      nextBeatTime = now() + 0.6;
      beatIndex = 0;
      clearInterval(schedTimer);
      schedTimer = setInterval(scheduler, 100);
      scheduler();
    },

    stop(fadeSeconds) {
      if (!ctx || !running) return;
      running = false;
      clearInterval(schedTimer);
      roomBus.gain.cancelScheduledValues(now());
      roomBus.gain.setTargetAtTime(0, now(), (fadeSeconds || 1.2) / 3);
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
    else if (running) {
      ctx.resume();
      nextBeatTime = Math.max(nextBeatTime, now() + 0.2);
    }
  });
})();
