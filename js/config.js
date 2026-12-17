/* School Office settings. All positions are pixels in the full room image (room.webp). */

window.OFFICE_CONFIG = {
  // Where the page goes after Ambrose shoos the visitor away.
  homeUrl: "https://www.bryanharper.tokyo/",

  // Wix HTTP functions for the absence desk (officeIdentify, officeAbsence).
  officeApi: "https://www.bryanharper.tokyo/_functions",
  officeApiTimeoutMs: 15000,

  // The whole room, including Ambrose writing at his desk.
  world: { src: "assets/art/room.webp", width: 3500, height: 1970 },

  // Where the camera ends up: the original desk framing inside the room.
  frame: { x: 914, y: 514, w: 1672, h: 941 },

  // Ambrose's face. On narrow screens the camera keeps this in view.
  focus: { x: 1784, y: 1004 },

  // Ambrose's poses: small images placed exactly over him in the room.
  pose: {
    x: 1408, y: 836, w: 532, h: 306,
    images: {
      w01: "assets/art/ambrose-w01.webp",
      w02: "assets/art/ambrose-w02.webp",
      w03: "assets/art/ambrose-w03.webp",
      w04: "assets/art/ambrose-w04.webp",
      w05: "assets/art/ambrose-w05.webp",
      w06: "assets/art/ambrose-w06.webp",
      w07: "assets/art/ambrose-w07.webp",
      w08: "assets/art/ambrose-w08.webp",
      lookup:    "assets/art/ambrose-lookup.webp",
      nod:       "assets/art/ambrose-nod.webp",
      shooStart: "assets/art/ambrose-shoo-start.webp",
      shoo:      "assets/art/ambrose-shoo.webp",
      teaLift:   "assets/art/ambrose-tea-lift.webp",
      tea:       "assets/art/ambrose-tea.webp"
    }
  },

  // Closed eyes, laid over whatever writing frame is showing (blinks).
  eyes: { src: "assets/art/ambrose-eyes-closed.webp", x: 1719, y: 971, w: 106, h: 37 },

  // Small living details placed in the room.
  lamp:  { x: 2029, y: 924 },   // glow under the brass lamp
  steam: { x: 1554, y: 1032 },  // steam over the teacup

  camera: {
    introMs: 7000,          // first visit: slow push from the doorway to the desk
    returnIntroMs: 2800,    // later visits
    tighten: 1.08,          // a little closer than the desk framing at the end
    driftPx: 6,             // gentle movement once the camera arrives
    driftScale: 0.012
  },

  // Ambrose's timing.
  writing: {
    cycle: ["w01", "w02", "w03", "w04", "w05", "w06", "w07", "w08"],
    frameMs: 143,                 // about 7 frames a second
    thinkChance: 0.2,             // sometimes pauses with the pen lifted (w04)
    thinkMs: [700, 1800],
    lineEndChance: 0.35,          // sometimes pauses before the next line
    lineEndMs: [300, 1100]
  },
  blinkEveryMs: [2600, 6200],   // random time between blinks
  blinkMs: 140,
  teaAfterIdleMs: 24000,        // sips tea if nobody has tapped for this long
  teaMs: 2600,
  teaLiftMs: 450,
  shooStartMs: 260,
  poseFadeMs: 260,              // dissolve for look up, nod, shoo, tea
  lookUpMs: 1200,               // minimum time he looks up after a choice
  typeMsPerChar: 55,
  shooMs: 1700,

  // Ambient sound. Starts only after the visitor's first tap (browser rule).
  ambience: "",                 // e.g. "assets/audio/library.mp3"
  ambienceVolume: 0.45,

  // Browser storage keys use this prefix so they never mix with Booha saves.
  storagePrefix: "office_"
};
