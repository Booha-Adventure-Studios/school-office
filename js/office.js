/* School Office engine: camera, Ambrose, lines, choices. */
(function () {
  "use strict";

  const cfg = window.OFFICE_CONFIG;
  const data = window.OFFICE_SCENES;

  const $ = (id) => document.getElementById(id);
  const el = {
    world: $("world"),
    pose: $("pose"),
    poseA: $("poseA"),
    poseB: $("poseB"),
    lampGlow: $("lampGlow"),
    eyes: $("eyes"),
    steam: $("steam"),
    dust: $("dust"),
    line: $("line"),
    lineJa: $("lineJa"),
    lineEn: $("lineEn"),
    choices: $("choices"),
    sound: $("sound"),
    curtain: $("curtain"),
    ambience: $("ambience")
  };

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const rand = ([a, b]) => a + Math.random() * (b - a);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Storage (light, optional) ---------- */

  const store = {
    get(key) {
      try { return localStorage.getItem(cfg.storagePrefix + key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(cfg.storagePrefix + key, value); } catch (e) { /* ignore */ }
    }
  };

  /* ---------- Place everything in the world ---------- */

  function placeWorld() {
    const W = cfg.world.width, H = cfg.world.height;
    Object.assign(el.world.style, { width: W + "px", height: H + "px" });
    Object.assign(el.pose.style, {
      left: cfg.pose.x + "px", top: cfg.pose.y + "px",
      width: cfg.pose.w + "px", height: cfg.pose.h + "px"
    });
    const e = cfg.eyes;
    el.eyes.src = e.src;
    Object.assign(el.eyes.style, { left: e.x + "px", top: e.y + "px", width: e.w + "px", height: e.h + "px" });
    Object.assign(el.lampGlow.style, { left: cfg.lamp.x + "px", top: cfg.lamp.y + "px" });
    Object.assign(el.steam.style, { left: cfg.steam.x + "px", top: cfg.steam.y + "px" });
    Object.values(cfg.pose.images).forEach((src) => { const i = new Image(); i.src = src; });
  }

  /* ---------- Camera ---------- */

  const cam = { s: 1, cx: 0, cy: 0 };
  let camPhase = "intro";        // "intro" | "arrived"
  let introStart = 0;
  let introMs = 0;
  let arrivedAt = 0;

  const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

  function startView() {
    const vw = innerWidth, vh = innerHeight;
    const W = cfg.world.width, H = cfg.world.height;
    return { s: Math.max(vw / W, vh / H), cx: W / 2, cy: H / 2 };
  }

  function endView() {
    const vw = innerWidth, vh = innerHeight;
    const f = cfg.frame;
    const s = Math.max(vw / f.w, vh / f.h) * cfg.camera.tighten;
    const hw = vw / (2 * s), hh = vh / (2 * s);
    // Aim at Ambrose, but stay inside the desk framing when there is room to
    return {
      s,
      cx: clamp(cfg.focus.x, f.x + hw, f.x + f.w - hw),
      cy: clamp(cfg.focus.y, f.y + hh, f.y + f.h - hh)
    };
  }

  function applyCamera(s, cx, cy) {
    const vw = innerWidth, vh = innerHeight;
    const W = cfg.world.width, H = cfg.world.height;
    let tx = vw / 2 - cx * s;
    let ty = vh / 2 - cy * s;
    // Never show past the edge of the room
    tx = clamp(tx, vw - W * s, 0);
    ty = clamp(ty, vh - H * s, 0);
    el.world.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${s})`;
    cam.s = s; cam.cx = cx; cam.cy = cy;
  }

  // Slow at both ends, like a dolly
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function cameraFrame(now) {
    const a = startView(), b = endView();
    if (camPhase === "intro") {
      const t = introMs ? Math.min(1, Math.max(0, (now - introStart) / introMs)) : 1;
      const e = ease(t);
      const s = a.s * Math.pow(b.s / a.s, e);
      const k = (s - a.s) / (b.s - a.s || 1);   // keeps the target point moving steadily
      applyCamera(s, a.cx + (b.cx - a.cx) * k, a.cy + (b.cy - a.cy) * k);
      if (t >= 1) { camPhase = "arrived"; arrivedAt = now; }
    } else {
      const t = (now - arrivedAt) / 1000;
      const d = reducedMotion ? 0 : 1;
      const s = b.s * (1 + d * cfg.camera.driftScale * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI / 20)));
      const dx = d * cfg.camera.driftPx * Math.sin(t * 2 * Math.PI / 26);
      const dy = d * cfg.camera.driftPx * 0.6 * Math.sin(t * 2 * Math.PI / 31);
      applyCamera(s, b.cx + dx, b.cy + dy);
    }
    requestAnimationFrame(cameraFrame);
  }

  /* ---------- Ambrose ---------- */

  let front = el.poseA;
  let back = el.poseB;
  let mood = "working";
  let writeTimer = null;
  let blinkTimer = null;
  let teaTimer = null;
  let frameIdx = 0;

  let showToken = 0;

  // The new pose fades in on top while the old one stays fully visible underneath.
  // (Fading both at once lets the room show through and the area flickers.)
  function show(name, fadeMs) {
    const src = cfg.pose.images[name];
    if (!src || front.getAttribute("src") === src) return;
    const token = ++showToken;
    const incoming = back, outgoing = front;
    incoming.style.transition = "none";
    incoming.style.opacity = "0";
    incoming.style.zIndex = "2";
    outgoing.style.zIndex = "1";
    incoming.src = src;
    el.steam.classList.toggle("off", name === "tea");

    const go = () => {
      if (token !== showToken) return;
      if (!fadeMs) {                        // writing frames: a clean cut
        incoming.style.opacity = "1";
        outgoing.style.opacity = "0";
        return;
      }
      void incoming.offsetWidth;            // start the fade from 0
      incoming.style.transition = `opacity ${fadeMs}ms ease-in-out`;
      incoming.style.opacity = "1";
      setTimeout(() => {
        if (token !== showToken) return;
        outgoing.style.transition = "none";
        outgoing.style.opacity = "0";
      }, fadeMs + 30);
    };
    (incoming.decode ? incoming.decode() : Promise.resolve()).then(go, go);
    front = incoming; back = outgoing;
  }

  function stopTimers() {
    clearTimeout(writeTimer);
    clearTimeout(blinkTimer);
    clearTimeout(teaTimer);
    el.eyes.classList.remove("on");
  }

  // Pen moves across the line, lifts, comes back, with small human pauses
  function writeStep() {
    if (mood !== "working") return;
    const w = cfg.writing;
    show(w.cycle[frameIdx], 0);
    let hold = w.frameMs;
    const name = w.cycle[frameIdx];
    if (name === "w04" && Math.random() < w.thinkChance) hold = rand(w.thinkMs);
    if (frameIdx === w.cycle.length - 1 && Math.random() < w.lineEndChance) hold = rand(w.lineEndMs);
    frameIdx = (frameIdx + 1) % w.cycle.length;
    writeTimer = setTimeout(writeStep, hold);
  }

  // Closed eyes laid over the current frame, so blinks never move the paw
  function scheduleBlink() {
    blinkTimer = setTimeout(async () => {
      if (mood !== "working") return;
      el.eyes.classList.add("on");
      await wait(cfg.blinkMs);
      el.eyes.classList.remove("on");
      if (mood === "working") scheduleBlink();
    }, rand(cfg.blinkEveryMs));
  }

  function scheduleTea() {
    teaTimer = setTimeout(async () => {
      if (mood !== "working" || !waitingForTap) { scheduleTea(); return; }
      mood = "tea";
      clearTimeout(writeTimer);
      clearTimeout(blinkTimer);
      el.eyes.classList.remove("on");
      show("teaLift", cfg.poseFadeMs);
      await wait(cfg.teaLiftMs);
      if (mood !== "tea") return;
      show("tea", cfg.poseFadeMs);
      await wait(cfg.teaMs);
      if (mood !== "tea") return;
      show("teaLift", cfg.poseFadeMs);
      await wait(cfg.teaLiftMs);
      if (mood === "tea") setMood("working");
    }, cfg.teaAfterIdleMs);
  }

  async function setMood(next) {
    const from = mood;
    stopTimers();
    mood = next;
    if (next === "working") {
      frameIdx = 0;
      const fade = from === "working" ? 0 : cfg.poseFadeMs;
      show(cfg.writing.cycle[0], fade);
      if (reducedMotion) return;
      writeTimer = setTimeout(writeStep, fade + 120);
      scheduleBlink();
      scheduleTea();
    } else if (next === "shoo") {
      show("shooStart", cfg.poseFadeMs);
      await wait(cfg.shooStartMs);
      if (mood === "shoo") show("shoo", cfg.poseFadeMs);
    } else {
      show(next, cfg.poseFadeMs);   // lookup, nod
    }
  }

  /* ---------- Lines ---------- */

  let skipTyping = false;
  el.line.addEventListener("click", () => { skipTyping = true; });

  async function sayLine(line) {
    if (!line) { el.line.hidden = true; return; }
    el.line.hidden = false;
    el.lineJa.textContent = "";
    el.lineEn.textContent = line.en || "";
    el.lineEn.classList.remove("on");
    skipTyping = false;

    const text = line.ja || "";
    if (reducedMotion) {
      el.lineJa.textContent = text;
    } else {
      for (let i = 1; i <= text.length; i++) {
        if (skipTyping) { el.lineJa.textContent = text; break; }
        el.lineJa.textContent = text.slice(0, i);
        await wait(cfg.typeMsPerChar);
      }
    }
    el.lineEn.classList.add("on");
  }

  /* ---------- Choices ---------- */

  let waitingForTap = false;
  let busy = false;

  async function showChoices(choices) {
    el.choices.innerHTML = "";
    const buttons = choices.map((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice" + (c.leave ? " leave" : "");
      b.innerHTML = `<span lang="ja"></span><small lang="en"></small>`;
      b.querySelector("span").textContent = c.ja;
      b.querySelector("small").textContent = c.en;
      b.addEventListener("click", () => choose(c), { once: true });
      el.choices.appendChild(b);
      return b;
    });
    for (const b of buttons) {
      await wait(reducedMotion ? 0 : 90);
      b.classList.add("show");
    }
    waitingForTap = true;
    if (buttons[0] && window.matchMedia("(hover: hover)").matches) buttons[0].focus({ preventScroll: true });
  }

  function choose(choice) {
    if (busy) return;
    waitingForTap = false;
    startAmbience();
    if (choice.action) choice.action();
    else playScene(choice.next);
  }

  /* ---------- Scenes ---------- */

  // id is a scene name from scenes.js, or a scene built here (absence desk).
  async function playScene(id) {
    const scene = typeof id === "string" ? data.scenes[id] : id;
    if (!scene) return;
    if (id === "menu" || id === "goodbye") clearVisit();
    busy = true;
    el.choices.innerHTML = "";

    if (scene.mood === "shoo") {
      setMood("shoo");
      await sayLine(scene.line);
      await wait(cfg.shooMs);
      leave();
      return;
    }

    if (scene.mood === "lookup" || scene.mood === "nod") {
      const started = Date.now();
      setMood(scene.mood);
      await sayLine(scene.line);
      const held = Date.now() - started;
      if (held < cfg.lookUpMs) await wait(cfg.lookUpMs - held);
      setMood("working");
    } else {
      if (mood !== "working") setMood("working");
      await sayLine(scene.line);
    }

    busy = false;
    if (scene.input === "pin") showPinForm();
    if (scene.choices) await showChoices(scene.choices);
    if (scene.end) leave();
  }

  /* ---------- Absence desk ----------
     The PIN lives only in this variable while the visitor is at the desk.
     It is never saved, and it is cleared on the way back to the menu. */

  const T = window.OFFICE_TEXT;
  let visit = {};

  function clearVisit() { visit = {}; }

  // Fills {name}, {date}, {receipt} into a { ja, en } line.
  function fill(line, vars) {
    const f = (t) => String(t || "").replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m));
    return { ja: f(line.ja), en: f(line.en) };
  }

  function join(...lines) {
    const parts = lines.filter(Boolean);
    return { ja: parts.map((l) => l.ja).join(""), en: parts.map((l) => l.en).join(" ") };
  }

  function newRequestId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const a = new Uint8Array(16);
    crypto.getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function api(name, body) {
    if (!cfg.officeApi) throw new Error("No office API");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), cfg.officeApiTimeoutMs || 15000);
    try {
      const res = await fetch(`${cfg.officeApi}/${name}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  const backToMenu = { ja: T.back.ja, en: T.back.en, next: "menu", leave: true };

  function sorryScene(line, extra) {
    return { mood: "lookup", line, choices: (extra || []).concat([backToMenu]) };
  }

  // Ambrose writes while the office checks his book.
  async function working(line) {
    busy = true;
    el.choices.innerHTML = "";
    if (mood !== "working") setMood("working");
    await sayLine(line);
  }

  function showPinForm() {
    el.choices.innerHTML = "";
    const form = document.createElement("form");
    form.className = "pinForm";
    form.autocomplete = "off";
    form.innerHTML =
      `<label class="pinField"><span lang="ja"></span>` +
      `<input type="text" name="pin" maxlength="32" autocomplete="off" autocapitalize="characters"` +
      ` autocorrect="off" spellcheck="false" enterkeyhint="go" required></label>` +
      `<button type="submit" class="choice"><span lang="ja"></span><small lang="en"></small></button>` +
      `<button type="button" class="choice leave"><span lang="ja"></span><small lang="en"></small></button>`;
    form.querySelector(".pinField span").textContent = T.pinLabel.ja;
    const input = form.querySelector("input");
    input.setAttribute("aria-label", "PIN");
    const [next, back] = form.querySelectorAll("button");
    next.querySelector("span").textContent = T.pinNext.ja;
    next.querySelector("small").textContent = T.pinNext.en;
    back.querySelector("span").textContent = T.back.ja;
    back.querySelector("small").textContent = T.back.en;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const pin = input.value.trim();
      if (!pin) { input.focus(); return; }
      if (busy) return;
      input.blur();
      visit.pin = pin;
      identify();
    });
    back.addEventListener("click", () => choose(backToMenu), { once: true });

    el.choices.appendChild(form);
    requestAnimationFrame(() => {
      form.querySelectorAll(".choice, .pinField").forEach((b) => b.classList.add("show"));
      input.focus({ preventScroll: true });
    });
    waitingForTap = true;
  }

  async function identify() {
    await working(T.checking);
    let res;
    try {
      res = await api("officeIdentify", { pin: visit.pin });
    } catch (e) {
      clearVisit();
      return playScene(sorryScene(T.offline));
    }

    if (!res || !res.ok) {
      const reason = res && res.reason;
      if (reason === "BAD_PIN") {
        visit.pin = "";
        return playScene({ mood: "lookup", line: T.badPin, input: "pin" });
      }
      clearVisit();
      if (reason === "RATE_LIMITED") return playScene(sorryScene(T.slowDown));
      if (reason === "PIN_SHARED") return playScene(sorryScene(T.pinShared));
      return playScene(sorryScene(T.offline));
    }

    visit.firstName = res.firstName || "";
    visit.lessons = Array.isArray(res.lessons) ? res.lessons : [];
    if (!visit.lessons.length) {
      const name = visit.firstName;
      clearVisit();
      return playScene(sorryScene(fill(T.noLessons, { name })));
    }
    playScene(lessonScene(0));
  }

  // Real lesson dates, three at a time.
  function lessonScene(offset) {
    const shown = visit.lessons.slice(offset, offset + 3);
    const choices = shown.map((l) => ({
      ja: (l.when === "today" ? T.today.ja + "　" : "") + l.label,
      en: l.start,
      action: () => pickLesson(l)
    }));
    if (visit.lessons.length > offset + 3) {
      choices.push({ ja: T.more.ja, en: T.more.en, action: () => playScene(lessonScene(offset + 3)) });
    }
    choices.push(backToMenu);
    return {
      mood: offset === 0 ? "lookup" : "working",
      line: offset === 0 ? fill(T.whichLesson, { name: visit.firstName }) : T.laterLessons,
      choices
    };
  }

  function pickLesson(lesson) {
    visit.lesson = lesson;
    visit.requestId = newRequestId();   // one request per chosen lesson; retries reuse it
    playScene({
      mood: "lookup",
      line: fill(T.whichReason, { date: lesson.label }),
      choices: T.reasons.map((r) => ({ ja: r.ja, en: r.en, action: () => submitAbsence(r.key) }))
        .concat([{ ja: T.back.ja, en: T.back.en, leave: true, action: () => playScene(lessonScene(0)) }])
    });
  }

  async function submitAbsence(reasonKey) {
    await working(T.writing);
    let res;
    try {
      res = await api("officeAbsence", {
        pin: visit.pin,
        requestId: visit.requestId,
        lessonDate: visit.lesson.date,
        reason: reasonKey
      });
    } catch (e) {
      // Same requestId on retry, so a lost reply can't make two records.
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => submitAbsence(reasonKey) }
      ]));
    }

    if (!res || !res.ok) {
      const reason = res && res.reason;
      clearVisit();
      if (reason === "RATE_LIMITED") return playScene(sorryScene(T.slowDown));
      if (reason === "INVALID_DATE" || reason === "BAD_PIN") return playScene(sorryScene(T.dateGone));
      return playScene(sorryScene(T.offline));
    }

    const receipt = res.receiptNo || "";
    const line = res.alreadyNoted
      ? fill(T.alreadyNoted, { receipt })
      : join(
          fill(T.noted, { receipt }),
          res.late ? T.late : null,
          res.parentEmailed ? T.emailed : null,
          T.takeCare
        );
    clearVisit();
    playScene({
      mood: "nod",
      line,
      choices: [
        { ja: T.somethingElse.ja, en: T.somethingElse.en, next: "menu" },
        { ja: T.thanks.ja, en: T.thanks.en, next: "goodbye", leave: true }
      ]
    });
  }

  /* ---------- Leaving ---------- */

  async function leave() {
    el.choices.innerHTML = "";
    el.curtain.classList.remove("open");
    el.curtain.classList.add("close");
    fadeAmbience();
    await wait(1600);
    const cameFromSchool = document.referrer.indexOf("bryanharper.tokyo") !== -1;
    if (cameFromSchool && window.history.length > 1) window.history.back();
    else window.location.href = cfg.homeUrl;
  }

  // Coming back with the browser's back button can restore a closed curtain
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) window.location.reload();
  });

  /* ---------- Sound ---------- */

  let soundOn = false;

  function setupSound() {
    if (!cfg.ambience) return;
    el.ambience.src = cfg.ambience;
    el.ambience.volume = cfg.ambienceVolume;
    el.sound.classList.add("show");
    soundOn = store.get("sound") !== "off";
    el.sound.setAttribute("aria-pressed", String(soundOn));
    el.sound.addEventListener("click", () => {
      soundOn = !soundOn;
      store.set("sound", soundOn ? "on" : "off");
      el.sound.setAttribute("aria-pressed", String(soundOn));
      if (soundOn) el.ambience.play().catch(() => {});
      else el.ambience.pause();
    });
  }

  // Browsers allow audio only after a tap, so the first choice starts the room's sound.
  function startAmbience() {
    if (!cfg.ambience || !soundOn || !el.ambience.paused) return;
    el.ambience.play().catch(() => {});
  }

  function fadeAmbience() {
    if (el.ambience.paused) return;
    const start = el.ambience.volume;
    let n = 0;
    const t = setInterval(() => {
      n++;
      el.ambience.volume = Math.max(0, start * (1 - n / 14));
      if (n >= 14) { clearInterval(t); el.ambience.pause(); }
    }, 90);
  }

  /* ---------- Dust in the air ---------- */

  function startDust() {
    if (reducedMotion) return;
    const c = el.dust;
    const ctx = c.getContext("2d");
    let w, h, motes;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      motes = Array.from({ length: Math.round((w * h) / 30000) }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.3 + 0.3,
        vx: (Math.random() - 0.5) * 0.07,
        vy: -Math.random() * 0.1 - 0.02,
        a: Math.random() * 0.45 + 0.12
      }));
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.x += m.vx; m.y += m.vy;
        if (m.y < -4) { m.y = h + 4; m.x = Math.random() * w; }
        if (m.x < -4) m.x = w + 4;
        if (m.x > w + 4) m.x = -4;
        ctx.beginPath();
        ctx.fillStyle = `rgba(242, 214, 160, ${m.a})`;
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    requestAnimationFrame(frame);
  }

  /* ---------- Intro ---------- */

  async function intro() {
    const returning = store.get("visited") === "1";
    store.set("visited", "1");
    introMs = reducedMotion ? 0 : (returning ? cfg.camera.returnIntroMs : cfg.camera.introMs);

    setMood("working");
    introStart = performance.now() + (returning ? 0 : 400);
    requestAnimationFrame(cameraFrame);

    await wait(150);
    el.curtain.classList.add("open");
    await wait(introMs + (returning ? 0 : 400) - 600);
    playScene(data.start);
  }

  /* ---------- Go ---------- */

  placeWorld();
  setupSound();
  startDust();
  intro();
})();
