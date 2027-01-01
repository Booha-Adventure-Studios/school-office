# school-office

ブライアン英会話教室のオンライン受付「スクール受付」。

A cinematic reception room for current families. The "for current students" button on the school homepage opens this page: a dark library office, a slow camera push toward the receptionist at his desk, then tap-only choices. He looks up when spoken to, goes back to his papers, and shoos the visitor out at the end.

This repository is the front end. Requests go to the school's private backend on Wix, which checks the student's PIN, saves the request, and sends the emails. The backend code is not in this repository.

## Privacy

- A family can only act for a student whose PIN they enter. Ambrose never shows other students' records.
- Saved on Wix: the contact email, and each request with the student's name, class, dates and message.
- Bryan reads requests in the morning email, in urgent emails, and on a private page that only his account can open. He can mark them complete there. Families aren't told when he does.
- PINs the family chose to remember stay in that browser. "Forget PINs here" removes them.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The stage: room, Ambrose, lamp, steam, words, choices |
| `css/office.css` | Look, camera zoom, lamp flicker, portrait layout |
| `js/config.js` | Art paths, camera focus, timing, home link |
| `js/scenes.js` | Every line and choice, in Japanese and English |
| `js/office.js` | The engine: camera, Ambrose's poses and blinks, typing, choices, leaving |

Open `index.html` directly in a browser to test. No server or build step is needed.

## Art

| File | What it is |
| --- | --- |
| `assets/art/room.webp` | The whole room (3500 x 1970) with Ambrose writing at his desk. The camera pushes from the doorway into this |
| `assets/art/ambrose-w01` to `w08.webp` | Writing cycle: the pen travels across a line, lifts, and returns (about 7 frames a second) |
| `assets/art/ambrose-*.webp` | Look up, nod, shoo start, shoo, tea lift, tea, all placed exactly over him in the room |
| `assets/art/ambrose-eyes-closed.webp` | Closed eyes laid over any writing frame for blinks |

The poses are cut from full frames that match pixel for pixel outside Ambrose, so only the area around him changes. The crop sits at x 1408, y 836 (532 x 306) in the room image. If new poses are made the same way (editing the same master frame), cut them at the same rectangle.

Positions for the camera end point, Ambrose's face, the lamp glow and the teacup steam are all in `js/config.js`, in room-image pixels.

## Changing the conversation

Edit `js/scenes.js`. Each scene has a `mood` (`working`, `lookup` or `shoo`), a `line` in Japanese and English, and `choices` that point to the next scene.

## Rules

- No student records, PINs, parent details, request history or keys ever go in this repository.
- Browser storage keys start with `office_` so they never mix with other sites on the same GitHub Pages address.
