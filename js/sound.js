/* School Office sound, made in the browser with WebAudio (no audio files).
   - Room: a slow, warm chord, faint room tone, a quiet library clock, and a
     few soft chime notes now and then.
   - Taps: a pen tap on the desk for choices, a lower one for 戻る, a paper
     rustle when a form opens, and a rubber stamp when Ambrose nods.
   Browsers allow sound only after a tap, so start() is called from one.
   Everything is quiet on purpose: it should sit behind the room, not in front. */
(function () {
  "use strict";

  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;     // everything
  let roomBus = null;    // music and room tone (faded on leave / toggled off)
  let fxBus = null;      // taps
  let musicTimer = null;
  let chordTimer = null;
  let clockTimer = null;
  let running = false;
  let noiseBuf = null;

  const LEVEL = { master: 0.9, room: 0.85, fx: 0.7 };

  // D minor colours: Dm9, Bbmaj7, Gm9, Am7 (Hz), four voices each.
  const CHORDS = [
    [146.83, 174.61, 220.00, 329.63],
    [116.54, 174.61, 220.00, 293.66],
    [98.00, 174.61, 233.08, 293.66],
    [110.00, 164.81, 196.00, 261.63]
  ];
  // D minor pentatonic for the chimes
  const CHIMES = [587.33, 698.46, 783.99, 880.0, 1046.5, 1174.66];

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

    // Two seconds of brown noise, looped for the room tone.
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    }
    return true;
  }

  const now = () => ctx.currentTime;

  function noiseSource(loop) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = !!loop;
    return s;
  }

  // White-ish noise for short taps (brown noise is too dull for a pen).
  function whiteBurst(ms) {
    const len = Math.max(1, Math.round(ctx.sampleRate * ms / 1000));
    const b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource();
    s.buffer = b;
    return s;
  }

  /* ---------- The room ---------- */

  let voices = [];
  let chordIdx = 0;
  let echo = null;

  function buildRoom() {
    // Warm pad: two slightly detuned triangles per note, through a slow filter.
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 850;
    padFilter.Q.value = 0.4;
    const lfo = ctx.createOscillator();
    const lfoAmt = ctx.createGain();
    lfo.frequency.value = 0.045;
    lfoAmt.gain.value = 260;
    lfo.connect(lfoAmt).connect(padFilter.frequency);
    lfo.start();
    const padGain = ctx.createGain();
    padGain.gain.value = 0.14;   // laptop and iMac speakers barely play low notes, so the pad needs room
    padFilter.connect(padGain).connect(roomBus);

    voices = CHORDS[0].map((f) => {
      const g = ctx.createGain();
      g.gain.value = 0.25;
      g.connect(padFilter);
      const pair = [-4, 4].map((cents) => {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.value = f;
        o.detune.value = cents;
        o.connect(g);
        o.start();
        return o;
      });
      return pair;
    });

    // Room tone: low, quiet air.
    const air = noiseSource(true);
    const airLp = ctx.createBiquadFilter();
    airLp.type = "lowpass";
    airLp.frequency.value = 320;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.05;
    air.connect(airLp).connect(airGain).connect(roomBus);
    air.start();

    // A soft echo for the chimes, darkened each time round.
    echo = ctx.createDelay(2);
    echo.delayTime.value = 0.42;
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const dark = ctx.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 1800;
    echo.connect(dark).connect(fb).connect(echo);
    const wet = ctx.createGain();
    wet.gain.value = 0.5;
    dark.connect(wet).connect(roomBus);
  }

  // Each voice glides to the next chord over a few seconds.
  function nextChord() {
    chordIdx = (chordIdx + 1) % CHORDS.length;
    const t = now();
    CHORDS[chordIdx].forEach((f, i) => {
      voices[i].forEach((o) => o.frequency.setTargetAtTime(f, t, 1.6));
    });
    chordTimer = setTimeout(nextChord, 14000 + Math.random() * 6000);
  }

  function chime() {
    const t = now();
    const f = CHIMES[Math.floor(Math.random() * CHIMES.length)];
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
    [1, 2.01].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f * m;
      const og = ctx.createGain();
      og.gain.value = i ? 0.18 : 1;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + 3);
    });
    g.connect(roomBus);
    g.connect(echo);
    musicTimer = setTimeout(chime, 3000 + Math.random() * 6000);
  }

  // Library clock: tick, tock, once a second, barely there.
  let tock = false;
  function tick() {
    const t = now();
    const s = whiteBurst(18);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = tock ? 2400 : 3000;
    bp.Q.value = 6;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    s.connect(bp).connect(g).connect(roomBus);
    s.start(t);
    tock = !tock;
    clockTimer = setTimeout(tick, 1000);
  }

  /* ---------- Taps ---------- */

  function thump(t, from, to, ms, level) {
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g).connect(fxBus);
    o.start(t);
    o.stop(t + ms / 1000 + 0.02);
  }

  function click(t, freq, ms, level) {
    const s = whiteBurst(ms);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.value = level;
    s.connect(bp).connect(g).connect(fxBus);
    s.start(t);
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
      if (!voices.length) buildRoom();
      roomBus.gain.cancelScheduledValues(now());
      roomBus.gain.setTargetAtTime(LEVEL.room, now(), 1.2);
      clearTimeout(chordTimer); clearTimeout(musicTimer); clearTimeout(clockTimer);
      chordTimer = setTimeout(nextChord, 12000);
      musicTimer = setTimeout(chime, 2500);
      tick();
    },

    stop(fadeSeconds) {
      if (!ctx || !running) return;
      running = false;
      clearTimeout(chordTimer); clearTimeout(musicTimer); clearTimeout(clockTimer);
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
      if (back) { click(t, 1300, 22, 0.35); thump(t, 150, 80, 70, 0.22); }
      else { click(t, 2600, 18, 0.45); thump(t, 210, 100, 55, 0.2); }
    },

    rustle() {
      if (!enabled || !ctx || !running) return;
      const t = now();
      const s = whiteBurst(260);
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
      const t = now() + 0.05;
      thump(t, 120, 55, 160, 0.45);
      click(t, 700, 45, 0.3);
    }
  };

  // Quiet when the tab is hidden, back when it returns.
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (running) ctx.resume();
  });
})();
