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
    stage: $("stage")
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
    },
    remove(key) {
      try { localStorage.removeItem(cfg.storagePrefix + key); } catch (e) { /* ignore */ }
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
  let settled = null;            // the framing the camera is gliding toward
  let keyboardOpen = false;

  /* ---------- Phone keyboard ----------
     On phones the keyboard slides over the bottom of the page, where the
     question and the PIN box are. While someone is typing, fit the whole
     scene into the part of the screen the keyboard leaves visible. */

  const vv = window.visualViewport;
  const typingIn = () => {
    const a = document.activeElement;
    return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA");
  };

  function fitToKeyboard() {
    if (!vv) return;
    const open = typingIn() && vv.height < innerHeight * 0.85;
    const st = el.stage.style;
    if (open) {
      Object.assign(st, {
        top: vv.offsetTop + "px", left: vv.offsetLeft + "px",
        width: vv.width + "px", height: vv.height + "px",
        right: "auto", bottom: "auto"
      });
    } else if (keyboardOpen) {
      st.top = st.left = st.width = st.height = st.right = st.bottom = "";
      if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
    }
    keyboardOpen = open;
    document.documentElement.classList.toggle("kb", open);
  }

  if (vv) {
    vv.addEventListener("resize", fitToKeyboard);
    vv.addEventListener("scroll", fitToKeyboard);
    document.addEventListener("focusin", () => setTimeout(fitToKeyboard, 60));
    document.addEventListener("focusout", () => setTimeout(fitToKeyboard, 60));
  }

  const clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

  // Phones held upright. Some phones show the page as a 980px "desktop site";
  // the shape of the screen still says it is a phone. Same test as office.css.
  const phoneQuery = window.matchMedia(
    "(orientation: portrait) and (max-aspect-ratio: 5/8), (orientation: portrait) and (max-width: 600px)");

  // The part of the screen we can draw on: smaller while the keyboard is open.
  const viewSize = () => ({ vw: el.stage.clientWidth || innerWidth, vh: el.stage.clientHeight || innerHeight });

  function startView() {
    const { vw, vh } = viewSize();
    const W = cfg.world.width, H = cfg.world.height;
    return { s: Math.max(vw / W, vh / H), cx: W / 2, cy: H / 2 };
  }

  function endView() {
    const { vw, vh } = viewSize();
    const f = cfg.frame;
    const W = cfg.world.width, H = cfg.world.height;
    // Keyboard open: a smaller Ambrose near the top, the words and box under him.
    if (keyboardOpen) {
      const cover = Math.max(vw / W, vh / H);
      const poseW = Math.min(vw * 0.7, vh * 0.3 * cfg.pose.w / cfg.pose.h);
      const s = Math.max(cover, poseW / cfg.pose.w);
      return { s, cx: cfg.focus.x, cy: cfg.focus.y + (0.5 - 0.2) * vh / s };
    }
    // Phones held upright, and short landscape screens: the words and buttons
    // fill the bottom, so show all of Ambrose in the top part of the screen.
    if (vh > vw || vh < 500) {
      const cover = Math.max(vw / W, vh / H);
      const s = vh > vw
        ? Math.max(cover, (phoneQuery.matches ? vw * 0.82 : Math.min(vw * 0.82, 440)) / cfg.pose.w)
        : Math.max(cover, (vh * 0.42) / cfg.pose.h);
      const faceAt = vh > vw ? 0.3 : 0.32;       // face this far down the screen
      return { s, cx: cfg.focus.x, cy: cfg.focus.y + (0.5 - faceAt) * vh / s };
    }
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
    const { vw, vh } = viewSize();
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
      // Glide to a new framing (keyboard opening, phone turned) instead of jumping
      if (!settled || reducedMotion) settled = { ...b };
      else for (const k of ["s", "cx", "cy"]) settled[k] += (b[k] - settled[k]) * 0.14;
      const v = settled;
      const t = (now - arrivedAt) / 1000;
      const d = reducedMotion ? 0 : 1;
      const s = v.s * (1 + d * cfg.camera.driftScale * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI / 20)));
      const dx = d * cfg.camera.driftPx * Math.sin(t * 2 * Math.PI / 26);
      const dy = d * cfg.camera.driftPx * 0.6 * Math.sin(t * 2 * Math.PI / 31);
      applyCamera(s, v.cx + dx, v.cy + dy);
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
      if (next === "nod") sfx("stamp");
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
      // A choice with a url is a link: it opens in a new tab and the office stays put.
      const b = document.createElement(c.url ? "a" : "button");
      if (c.url) {
        b.href = c.url;
        b.target = "_blank";
        b.rel = "noopener";
        b.addEventListener("click", () => { startAmbience(); sfx("tap"); });
      } else {
        b.type = "button";
      }
      b.className = "choice" + (c.leave ? " leave" : "");
      b.innerHTML = `<span lang="ja"></span><small lang="en"></small>`;
      b.querySelector("span").textContent = c.ja;
      b.querySelector("small").textContent = c.en;
      if (!c.url) b.addEventListener("click", () => choose(c), { once: true });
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
    sfx("tap", !!choice.leave);
    if (choice.action) choice.action();
    else playScene(choice.next);
  }

  /* ---------- Scenes ---------- */

  // id is a scene name from scenes.js, or a scene built here (absence desk).
  async function playScene(id) {
    const scene = typeof id === "string" ? data.scenes[id] : id;
    if (!scene) return;
    if (id === "menu" || id === "goodbye") clearVisit();
    if (scene.desk) return startDesk(scene.desk, scene.line);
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
    if (scene.choices) await showChoices(scene.choices);
    if (scene.end) leave();
  }

  /* ---------- The desk ----------
     Every errand (absence, drop-off and pickup note, contact and comments)
     starts by finding the student. A PIN that worked is remembered on this
     device with the child's first name (storage key office_pins), so a family
     types it once. "別の生徒さん" lets someone else use the same device, and
     "PINを消す" clears the device. Nothing else about the student is stored. */

  const T = window.OFFICE_TEXT;
  let visit = {};

  function clearVisit() { visit = {}; }

  // Fills {name}, {date}, {receipt}, {email}, {names} into a { ja, en } line.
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

  /* ----- Remembered PINs ----- */

  const MAX_SAVED = 6;

  function savedStudents() {
    try {
      const list = JSON.parse(store.get("pins") || "[]");
      return Array.isArray(list)
        ? list.filter((s) => s && typeof s.pin === "string" && s.pin).slice(0, MAX_SAVED)
        : [];
    } catch (e) { return []; }
  }

  function saveStudents(list) {
    if (list.length) store.set("pins", JSON.stringify(list.slice(0, MAX_SAVED)));
    else store.remove("pins");
  }

  function rememberStudent(pin, name) {
    const same = (s) => s.pin.toUpperCase() === pin.toUpperCase();
    saveStudents([{ pin, name: name || "" }].concat(savedStudents().filter((s) => !same(s))));
  }

  function forgetStudent(pin) {
    saveStudents(savedStudents().filter((s) => s.pin.toUpperCase() !== pin.toUpperCase()));
  }

  /* ----- Shared pieces ----- */

  const backToMenu = { ja: T.back.ja, en: T.back.en, next: "menu", leave: true };
  const doneChoices = [
    { ja: T.somethingElse.ja, en: T.somethingElse.en, next: "menu" },
    { ja: T.thanks.ja, en: T.thanks.en, next: "goodbye", leave: true }
  ];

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

  // Answers every call can give. Returns true when it handled the reply.
  function commonFailure(res) {
    const reason = res && res.reason;
    if (reason === "RATE_LIMITED") { clearVisit(); playScene(sorryScene(T.slowDown)); return true; }
    if (reason === "PIN_SHARED") { clearVisit(); playScene(sorryScene(T.pinShared)); return true; }
    return false;
  }

  /* One text box with 次へ and 戻る, styled like the choices.
     kind: "pin" | "email" | "comment" */
  function showForm(opts) {
    el.choices.innerHTML = "";
    const form = document.createElement("form");
    form.className = "pinForm" + (opts.kind === "pin" ? "" : " wide");
    form.autocomplete = "off";
    form.noValidate = true;

    const label = document.createElement("label");
    label.className = "pinField" + (opts.kind === "comment" ? " note" : "");
    const tag = document.createElement("span");
    tag.lang = "ja";
    tag.textContent = opts.label.ja;
    label.appendChild(tag);

    let input;
    if (opts.kind === "comment") {
      input = document.createElement("textarea");
      input.rows = 4;
      input.maxLength = 800;
    } else {
      input = document.createElement("input");
      input.type = opts.kind === "email" ? "email" : "text";
      input.maxLength = opts.kind === "email" ? 254 : 32;
      input.enterKeyHint = "go";
      if (opts.kind === "email") {
        input.setAttribute("autocomplete", "email");
        input.setAttribute("inputmode", "email");
        input.autocapitalize = "off";
      } else {
        input.setAttribute("autocomplete", "off");
        input.autocapitalize = "characters";
      }
    }
    input.name = opts.kind;
    input.spellcheck = false;
    input.setAttribute("autocorrect", "off");
    input.setAttribute("aria-label", opts.label.en);
    if (opts.value) input.value = opts.value;
    label.appendChild(input);
    form.appendChild(label);

    const button = (text, cls) => {
      const b = document.createElement("button");
      b.className = "choice" + (cls ? " " + cls : "");
      b.innerHTML = `<span lang="ja"></span><small lang="en"></small>`;
      b.querySelector("span").textContent = text.ja;
      b.querySelector("small").textContent = text.en;
      form.appendChild(b);
      return b;
    };
    const next = button(opts.next || T.pinNext);
    next.type = "submit";
    const back = button(opts.back || T.back, "leave");
    back.type = "button";

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = input.value.trim();
      if (!value && !opts.allowEmpty) { input.focus(); return; }
      if (busy) return;
      input.blur();
      waitingForTap = false;
      startAmbience();
      sfx("tap");
      opts.onSubmit(value);
    });
    back.addEventListener("click", () => {
      if (busy) return;
      waitingForTap = false;
      if (opts.onBack) sfx("tap", true);
      (opts.onBack || (() => choose(backToMenu)))();
    }, { once: true });

    el.choices.appendChild(form);
    sfx("rustle");
    requestAnimationFrame(() => {
      form.querySelectorAll(".choice, .pinField").forEach((b) => b.classList.add("show"));
      input.focus({ preventScroll: true });
    });
    waitingForTap = true;
  }

  // Plays a line, then shows a form under it.
  async function formScene(line, opts, mood) {
    await playScene({ mood: mood || "lookup", line });
    showForm(opts);
  }

  /* ----- Finding the student ----- */

  // kind: "absence" | "note" | "contact" | "reschedule" | "meeting" | "ask"; intro: the scene's opening line.
  function startDesk(kind, intro) {
    visit = { kind, intro };
    const saved = savedStudents();
    if (!saved.length) return askPin(join(intro, T.askPin));

    const choices = saved.map((s) => ({
      ja: s.name ? fill(T.studentName, { name: s.name }).ja : "••••",
      en: "",
      action: () => { visit.fromSaved = true; visit.pin = s.pin; identify(); }
    }));
    choices.push({ ja: T.someoneElse.ja, en: T.someoneElse.en, action: () => askPin(T.askPin) });
    choices.push({ ja: T.forgetPins.ja, en: T.forgetPins.en, action: forgetAll });
    choices.push(backToMenu);
    return playScene({ mood: "lookup", line: join(intro, T.whoFor), choices });
  }

  function askPin(line) {
    visit.fromSaved = false;
    visit.pin = "";
    return formScene(line, {
      kind: "pin",
      label: T.pinLabel,
      onSubmit: (pin) => { visit.pin = pin; identify(); }
    });
  }

  function forgetAll() {
    saveStudents([]);
    clearVisit();
    playScene({ mood: "nod", line: T.pinsForgotten, choices: [backToMenu] });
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
      if (res && res.reason === "BAD_PIN") {
        // A remembered PIN that stopped working was changed: forget it.
        if (visit.fromSaved) { forgetStudent(visit.pin); return askPin(T.pinChanged); }
        return askPin(T.badPin);
      }
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }

    rememberStudent(visit.pin, res.firstName);
    visit.student = {
      name: res.firstName || "",
      registered: res.registered === true,
      // Older backend sends no "verified": treat as confirmed.
      verified: res.verified !== false,
      emailHint: res.emailHint || "",
      lessons: Array.isArray(res.lessons) ? res.lessons : []
    };

    if (visit.kind === "contact") return contactScene();
    if (visit.kind === "ask") return askBryan();
    if (!visit.student.registered) {
      return playScene({
        mood: "lookup",
        line: fill(T.registerFirst, { name: visit.student.name }),
        choices: [
          { ja: T.registerNow.ja, en: T.registerNow.en, action: () => askEmail(T.askEmail, carryOn) },
          { ja: T.later.ja, en: T.later.en, leave: true, action: carryOn }
        ]
      });
    }
    carryOn();
  }

  // The errand the visitor came for, once the student is known.
  function carryOn() {
    if (visit.kind === "note") return playScene(noteKindScene());
    if (visit.kind === "reschedule") return playScene(makeupLessonScene(0));
    if (visit.kind === "meeting") return loadMeetingDays();
    return startAbsence();
  }

  /* ----- Absence ----- */

  function startAbsence() {
    if (!visit.student.lessons.length) {
      const name = visit.student.name;
      clearVisit();
      return playScene(sorryScene(fill(T.noLessons, { name })));
    }
    playScene(lessonScene(0));
  }

  // Real lesson dates, three at a time.
  function lessonScene(offset) {
    const lessons = visit.student.lessons;
    const shown = lessons.slice(offset, offset + 3);
    const choices = shown.map((l) => ({
      ja: (l.when === "today" ? T.today.ja + "　" : "") + l.label,
      en: l.start,
      action: () => pickLesson(l)
    }));
    if (lessons.length > offset + 3) {
      choices.push({ ja: T.more.ja, en: T.more.en, action: () => playScene(lessonScene(offset + 3)) });
    }
    choices.push(backToMenu);
    return {
      mood: offset === 0 ? "lookup" : "working",
      line: offset === 0 ? fill(T.whichLesson, { name: visit.student.name }) : T.laterLessons,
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
      if (commonFailure(res)) return;
      const reason = res && res.reason;
      clearVisit();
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
    playScene({ mood: "nod", line, choices: doneChoices });
  }

  /* ----- Drop-off and pickup notes (today only, urgent) ----- */

  function noteKindScene() {
    return {
      mood: "lookup",
      line: fill(T.noteWhat, { name: visit.student.name }),
      choices: T.noteKinds.map((k) => ({
        ja: k.ja, en: k.en,
        action: () => { visit.noteKind = k; playScene(noteMinutesScene()); }
      })).concat([backToMenu])
    };
  }

  function noteMinutesScene() {
    return {
      mood: "lookup",
      line: visit.noteKind.key === "earlyPickup" ? T.noteHowEarly : T.noteHowLate,
      choices: T.noteMinutes.map((m) => ({
        ja: m.ja, en: m.en,
        action: () => { visit.requestId = newRequestId(); submitNote(m.key); }
      })).concat([{ ja: T.back.ja, en: T.back.en, leave: true, action: () => playScene(noteKindScene()) }])
    };
  }

  async function submitNote(minutes) {
    await working(T.writing);
    let res;
    try {
      res = await api("officeNote", {
        pin: visit.pin,
        requestId: visit.requestId,
        kind: visit.noteKind.key,
        minutes
      });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => submitNote(minutes) }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    const name = visit.student.name;
    const line = join(
      fill(T.notePassed, { receipt: res.receiptNo || "" }),
      res.lessonToday === false ? fill(T.noteNoLesson, { name }) : null
    );
    clearVisit();
    playScene({ mood: "nod", line, choices: doneChoices });
  }

  /* ----- Contact email, brothers and sisters, private comments ----- */

  function contactScene() {
    const s = visit.student;
    if (!s.registered) return askEmail(fill(T.askEmailFor, { name: s.name }), askSiblings);
    if (!s.verified) {
      return playScene({
        mood: "lookup",
        line: fill(T.contactUnverified, { name: s.name, email: s.emailHint }),
        choices: [
          { ja: T.resendVerify.ja, en: T.resendVerify.en, action: resendVerify },
          { ja: T.keepEmail.ja, en: T.keepEmail.en, action: askSiblings },
          { ja: T.changeEmail.ja, en: T.changeEmail.en, action: () => askEmail(T.askNewEmail, askSiblings) },
          backToMenu
        ]
      });
    }
    playScene({
      mood: "lookup",
      line: fill(T.contactOnFile, { name: s.name, email: s.emailHint }),
      choices: [
        { ja: T.keepEmail.ja, en: T.keepEmail.en, action: askSiblings },
        { ja: T.changeEmail.ja, en: T.changeEmail.en, action: () => askEmail(T.askNewEmail, askSiblings) },
        backToMenu
      ]
    });
  }

  // then: what comes after a successful registration.
  function askEmail(line, then) {
    visit.afterEmail = then;
    return formScene(line, {
      kind: "email",
      label: T.emailLabel,
      value: visit.typedEmail || "",
      onSubmit: (email) => {
        visit.typedEmail = email;
        if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/.test(email)) return askEmail(T.badEmail, then);
        playScene({
          mood: "lookup",
          line: fill(T.confirmEmail, { email }),
          choices: [
            { ja: T.yes.ja, en: T.yes.en, action: () => saveEmail(email) },
            { ja: T.fixEmail.ja, en: T.fixEmail.en, leave: true, action: () => askEmail(T.askEmail, then) }
          ]
        });
      }
    });
  }

  async function saveEmail(email) {
    await working(T.writing);
    let res;
    try {
      res = await api("officeRegister", { pin: visit.pin, email });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => saveEmail(email) }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      if (res && res.reason === "BAD_EMAIL") return askEmail(T.badEmail, visit.afterEmail);
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    visit.student.registered = true;
    visit.student.verified = res.verified !== false;
    visit.student.emailHint = res.emailHint || "";
    visit.typedEmail = "";
    const sibs = Array.isArray(res.siblings) ? res.siblings.filter(Boolean) : [];
    const line = join(
      T.emailSaved,
      sibs.length ? fill(T.siblingsUpdated, { names: sibs.map((n) => fill(T.studentName, { name: n }).ja).join("、") }) : null,
      verifyLine(res.verifySent)
    );
    const then = visit.afterEmail || askSiblings;
    // The confirmation email needs reading: wait for a tap before moving on.
    if (verifyLine(res.verifySent)) {
      return playScene({ mood: "nod", line, choices: [{ ja: T.pinNext.ja, en: T.pinNext.en, action: () => then() }] });
    }
    await playScene({ mood: "nod", line });
    await wait(600);
    then();
  }

  // What Ambrose says about the confirmation email the office just handled.
  function verifyLine(kind) {
    if (kind === "sent") return join(T.verifySent, T.verifySpam, T.verifyFrom);
    if (kind === "pending") return T.verifyPending;
    if (kind === "limited") return T.verifyLimited;
    if (kind === "failed") return T.verifyFailed;
    return null;
  }

  async function resendVerify() {
    await working(T.writing);
    let res;
    try {
      res = await api("officeResendVerify", { pin: visit.pin });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: resendVerify }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    const line = res.verified ? T.alreadyVerified : (verifyLine(res.verifySent) || T.verifyFailed);
    clearVisit();
    playScene({ mood: "nod", line, choices: doneChoices });
  }

  /* ----- The link in the confirmation email -----
     The email opens this page with #confirm=<code>. The code is read once and
     removed from the address bar; nothing is confirmed until the parent taps
     確認する, so mail scanners that open links can't confirm anything. */

  function takeConfirmCode() {
    const hash = window.location.hash || "";
    if (hash.indexOf("#confirm=") !== 0) return null;
    try { window.history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) { /* keep going */ }
    const code = hash.slice("#confirm=".length);
    return /^[A-Za-z0-9_-]{40,64}$/.test(code) ? code : "";
  }

  function confirmScene(code) {
    if (!code) return { mood: "lookup", line: T.confirmBad, choices: doneChoices };
    return {
      mood: "lookup",
      line: T.confirmIntro,
      choices: [
        { ja: T.confirmButton.ja, en: T.confirmButton.en, action: () => confirmEmail(code) },
        backToMenu
      ]
    };
  }

  async function confirmEmail(code) {
    await working(T.checking);
    let res;
    try {
      res = await api("officeConfirmEmail", { code });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => confirmEmail(code) }
      ]));
    }
    const reason = res && res.reason;
    const line = res && res.ok ? T.confirmDone
      : reason === "EXPIRED" ? T.confirmExpired
      : reason === "OLD_LINK" ? T.confirmOld
      : reason === "BAD_LINK" ? T.confirmBad
      : null;
    if (!line) return playScene(sorryScene(T.offline));
    playScene({ mood: res.ok ? "nod" : "lookup", line, choices: doneChoices });
  }

  function askSiblings(again) {
    playScene({
      mood: "lookup",
      line: again === true ? T.anyMoreSiblings : T.anySiblings,
      choices: [
        { ja: T.yes.ja, en: T.yes.en, action: () => askSiblingPin(T.siblingPin) },
        { ja: T.no.ja, en: T.no.en, action: askComment }
      ]
    });
  }

  function askSiblingPin(line) {
    return formScene(line, {
      kind: "pin",
      label: T.pinLabel,
      onSubmit: linkSibling,
      onBack: askComment,
      back: T.no
    });
  }

  async function linkSibling(sibPin) {
    await working(T.checking);
    let res;
    try {
      res = await api("officeRegister", { pin: sibPin, withPin: visit.pin });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => linkSibling(sibPin) }
      ]));
    }
    if (!res || !res.ok) {
      const reason = res && res.reason;
      if (reason === "BAD_PIN") return askSiblingPin(T.badPin);
      if (reason === "SAME_STUDENT") return askSiblingPin(fill(T.sameStudent, { name: visit.student.name }));
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    rememberStudent(sibPin, res.firstName);
    const linked = fill(T.siblingLinked, { name: res.firstName || "" });
    if (res.verifySent === "sent") {
      return playScene({
        mood: "nod",
        line: join(linked, verifyLine("sent")),
        choices: [{ ja: T.pinNext.ja, en: T.pinNext.en, action: () => askSiblings(true) }]
      });
    }
    await playScene({ mood: "nod", line: linked });
    await wait(500);
    askSiblings(true);
  }

  function askComment() {
    visit.requestId = newRequestId();
    return formScene(T.commentAsk, {
      kind: "comment",
      label: T.commentLabel,
      next: T.send,
      back: T.nothing,
      onSubmit: submitComment,
      onBack: () => {
        clearVisit();
        playScene({ mood: "nod", line: T.allSet, choices: doneChoices });
      }
    });
  }

  async function submitComment(text) {
    visit.commentText = text;
    await working(T.writing);
    let res;
    try {
      res = await api("officeComment", { pin: visit.pin, requestId: visit.requestId, text });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => submitComment(text) }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    clearVisit();
    playScene({ mood: "nod", line: T.commentThanks, choices: doneChoices });
  }

  /* ----- Optional note form, shared by makeups and meetings ----- */

  // Shows a comment box with 渡す and 特になし. Both go on to send(text).
  function optionalNote(line, send) {
    return formScene(line, {
      kind: "comment",
      label: T.commentLabel,
      next: T.send,
      back: T.nothing,
      allowEmpty: true,
      onSubmit: (text) => send(text),
      onBack: () => send("")
    });
  }

  /* ----- Ask Bryan (questions, leaving the school, complaints) ----- */

  function askBryan() {
    visit.requestId = newRequestId();
    return formScene(fill(T.askWhat, { name: visit.student.name }), {
      kind: "comment",
      label: T.askLabel,
      next: T.send,
      onSubmit: submitAsk
    });
  }

  async function submitAsk(text) {
    await working(T.writing);
    let res;
    try {
      res = await api("officeComment", { pin: visit.pin, requestId: visit.requestId, text });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => submitAsk(text) }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    clearVisit();
    playScene({ mood: "nod", line: fill(T.askThanks, { receipt: res.receiptNo || "" }), choices: doneChoices });
  }

  /* ----- Makeup lessons (振替): a request Bryan arranges later ----- */

  function makeupLessonScene(offset) {
    const lessons = visit.student.lessons;
    const shown = lessons.slice(offset, offset + 3);
    const choices = shown.map((l) => ({
      ja: (l.when === "today" ? T.today.ja + "　" : "") + l.label,
      en: l.start,
      action: () => { visit.makeupDate = l.date; playScene(makeupPrefScene()); }
    }));
    if (lessons.length > offset + 3) {
      choices.push({ ja: T.more.ja, en: T.more.en, action: () => playScene(makeupLessonScene(offset + 3)) });
    }
    choices.push({ ja: T.makeupEarlier.ja, en: T.makeupEarlier.en,
      action: () => { visit.makeupDate = ""; playScene(makeupPrefScene()); } });
    choices.push(backToMenu);
    return {
      mood: offset === 0 ? "lookup" : "working",
      line: offset === 0 ? fill(T.makeupWhich, { name: visit.student.name }) : T.laterLessons,
      choices
    };
  }

  function makeupPrefScene() {
    return {
      mood: "lookup",
      line: T.makeupPref,
      choices: T.makeupPrefs.map((p) => ({
        ja: p.ja, en: p.en,
        action: () => {
          visit.makeupPref = p.key;
          visit.requestId = newRequestId();
          optionalNote(T.makeupNote, submitMakeup);
        }
      })).concat([{ ja: T.back.ja, en: T.back.en, leave: true, action: () => playScene(makeupLessonScene(0)) }])
    };
  }

  async function submitMakeup(text) {
    await working(T.writing);
    let res;
    try {
      res = await api("officeReschedule", {
        pin: visit.pin,
        requestId: visit.requestId,
        lessonDate: visit.makeupDate || "",
        preference: visit.makeupPref,
        text
      });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => submitMakeup(text) }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      clearVisit();
      if (res && res.reason === "INVALID_DATE") return playScene(sorryScene(T.dateGone));
      return playScene(sorryScene(T.offline));
    }
    const line = join(fill(T.makeupDone, { receipt: res.receiptNo || "" }), res.parentEmailed ? T.emailedRequest : null);
    clearVisit();
    playScene({ mood: "nod", line, choices: doneChoices });
  }

  /* ----- Meetings (面談): a requested 30-minute slot, confirmed by Bryan ----- */

  async function loadMeetingDays(line) {
    await working(T.checking);
    let res;
    try {
      res = await api("officeMeetingSlots", { pin: visit.pin });
    } catch (e) {
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    visit.meetingDays = Array.isArray(res.days) ? res.days.filter((d) => d && d.times && d.times.length) : [];
    if (!visit.meetingDays.length) {
      clearVisit();
      return playScene(sorryScene(T.meetingNone));
    }
    playScene(meetingDayScene(0, line));
  }

  // Open days, three at a time.
  function meetingDayScene(offset, line) {
    const days = visit.meetingDays;
    const choices = days.slice(offset, offset + 3).map((d) => ({
      ja: d.label,
      en: fill(T.meetingOpen, { n: d.times.length }).en,
      action: () => playScene(meetingTimeScene(d))
    }));
    if (days.length > offset + 3) {
      choices.push({ ja: T.more.ja, en: T.more.en, action: () => playScene(meetingDayScene(offset + 3)) });
    }
    choices.push(backToMenu);
    return {
      mood: offset === 0 ? "lookup" : "working",
      line: line || (offset === 0 ? fill(T.meetingDay, { name: visit.student.name }) : T.meetingMoreDays),
      choices
    };
  }

  function meetingTimeScene(day) {
    return {
      mood: "lookup",
      line: fill(T.meetingTime, { date: day.label }),
      choices: day.times.map((t) => ({
        ja: t, en: "30 min",
        action: () => {
          visit.meetingSlot = { date: day.date, label: day.label, time: t };
          visit.requestId = newRequestId();
          optionalNote(T.meetingNote, submitMeeting);
        }
      })).concat([{ ja: T.back.ja, en: T.back.en, leave: true, action: () => playScene(meetingDayScene(0)) }])
    };
  }

  async function submitMeeting(text) {
    const slot = visit.meetingSlot;
    await working(T.writing);
    let res;
    try {
      res = await api("officeMeeting", {
        pin: visit.pin,
        requestId: visit.requestId,
        date: slot.date,
        time: slot.time,
        text
      });
    } catch (e) {
      return playScene(sorryScene(T.offline, [
        { ja: T.retry.ja, en: T.retry.en, action: () => submitMeeting(text) }
      ]));
    }
    if (!res || !res.ok) {
      if (commonFailure(res)) return;
      if (res && (res.reason === "SLOT_TAKEN" || res.reason === "BAD_SLOT")) return loadMeetingDays(T.meetingTaken);
      clearVisit();
      return playScene(sorryScene(T.offline));
    }
    const line = join(
      fill(T.meetingDone, { date: res.label || slot.label, time: res.time || slot.time, receipt: res.receiptNo || "" }),
      res.parentEmailed ? T.emailedRequest : null
    );
    clearVisit();
    playScene({ mood: "nod", line, choices: doneChoices });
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

  /* ---------- Sound ----------
     Made in the browser by js/sound.js (WebAudio, no files). The button in
     the corner turns it on and off; the choice is remembered (office_sound).
     Browsers allow sound only after a tap, so the first choice starts it. */

  const snd = window.OfficeSound;
  let soundOn = false;

  function setupSound() {
    if (!snd || !snd.available) return;
    el.sound.classList.add("show");
    // "sound2": the old saved choice ("sound") is ignored once, because the old
    // dot button was easy to switch off by mistake while trying to turn it on.
    soundOn = store.get("sound2") !== "off";
    snd.setEnabled(false);              // nothing plays before the first tap
    el.sound.setAttribute("aria-pressed", String(soundOn));
    el.sound.addEventListener("click", () => {
      soundOn = !soundOn;
      store.set("sound2", soundOn ? "on" : "off");
      el.sound.setAttribute("aria-pressed", String(soundOn));
      snd.setEnabled(soundOn);
      if (soundOn) snd.tap();
    });
    // The very first tap or key anywhere on the page starts the room, not only
    // a choice: browsers allow audio from any user gesture, and a click on the
    // backdrop or a key press should count too.
    const firstGesture = (e) => {
      if (e.target && e.target.closest && e.target.closest("#sound")) return;
      document.removeEventListener("pointerdown", firstGesture, true);
      document.removeEventListener("keydown", firstGesture, true);
      startAmbience();
    };
    document.addEventListener("pointerdown", firstGesture, true);
    document.addEventListener("keydown", firstGesture, true);
  }

  function startAmbience() {
    if (!snd || !soundOn) return;
    snd.setEnabled(true);
  }

  function fadeAmbience() {
    if (snd) snd.stop(1.4);
  }

  function sfx(kind, back) {
    if (!snd || !soundOn) return;
    if (kind === "tap") snd.tap(back);
    else if (kind === "rustle") snd.rustle();
    else if (kind === "stamp") snd.stamp();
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
    playScene(confirmCode !== null ? confirmScene(confirmCode) : data.start);
  }

  /* ---------- Go ---------- */

  const confirmCode = takeConfirmCode();
  placeWorld();
  setupSound();
  startDust();
  intro();
})();
