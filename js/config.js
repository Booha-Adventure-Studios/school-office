/* School Office settings. All positions are pixels in the full room image (room.webp). */

window.OFFICE_CONFIG = {
  // Where the page goes after Ambrose shoos the visitor away.
  homeUrl: "https://www.bryanharper.tokyo/",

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
      writingA: "assets/art/ambrose-writing-a.webp",
      writingB: "assets/art/ambrose-writing-b.webp",
      blink:    "assets/art/ambrose-blink.webp",
      lookup:   "assets/art/ambrose-lookup.webp",
      nod:      "assets/art/ambrose-nod.webp",
      shoo:     "assets/art/ambrose-shoo.webp",
      tea:      "assets/art/ambrose-tea.webp"
    }
  },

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
  writeFrameMs: [3000, 7000],   // random time between writing frames
  writeFadeMs: 900,             // slow dissolve between writing frames
  poseFadeMs: 260,              // dissolve for look up, nod, shoo, tea
  blinkEveryMs: [2600, 6200],   // random time between blinks
  blinkMs: 130,
  teaAfterIdleMs: 24000,        // sips tea if nobody has tapped for this long
  teaMs: 3200,
  lookUpMs: 1200,               // minimum time he looks up after a choice
  typeMsPerChar: 55,
  shooMs: 1700,

  // Ambient sound. Starts only after the visitor's first tap (browser rule).
  ambience: "",                 // e.g. "assets/audio/library.mp3"
  ambienceVolume: 0.45,

  // Browser storage keys use this prefix so they never mix with Booha saves.
  storagePrefix: "office_"
};
