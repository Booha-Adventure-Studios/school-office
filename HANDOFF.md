# School Office handoff

Last updated: 2026-12-17

## What this is

スクール受付: a cinematic, tap-only reception room for current families of ブライアン英会話教室. The receptionist is **Ambrose**, a mole in round glasses working at a desk in a dark library office. Parents reach him from the "for current students" button on the Wix homepage (bryanharper.tokyo). The page is live on GitHub Pages from this repo (`school-office`).

Core idea: make the school easy to reach without making Bryan directly reachable. Parents go through Ambrose. Bryan does not reply to direct emails.

## What's built (front end only)

- Opening: black, then a slow camera push from the doorway into the desk (7 s first visit, about 3 s after). Gentle camera drift after arrival.
- Ambrose writing cycle: 8 frames (w01 to w08) at about 7 fps, clean cuts, random "thinking" pauses (pen lifted at w04) and line-end pauses.
- Blinks: a closed-eyes overlay laid on the current frame, so the paw never jumps.
- Look up on any choice, nod for confirmations, tea sip after about 24 s idle (tea lift, sip, tea lift), shoo at goodbye (shoo start, shoo), then the room fades and returns to the Wix homepage.
- Lamp glow breathes slowly (no flicker). Teacup steam. Floating dust.
- No opening narration. Choices appear on their own: 欠席, 振替, 面談, ご質問, 退室する.
- Absence path is connected to Wix (2026-12-17): PIN → 「〇〇さんですね」 → real lesson dates (three at a time, もっと先 for more) → reason → nod, 承りました with a receipt number. Needs the Wix setup (separate SETUP.md, kept outside this repo) before it works live. 振替, 面談, ご質問 say 準備中.
- Portrait layout: choices in two columns.
- Browser storage keys use the prefix `office_` (shared GitHub Pages origin with Booha).

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Stage: world (room, pose, eyes, steam, lamp glow), dust, vignette, words, choices, curtain |
| `css/office.css` | Look, pose layering, lamp, steam, portrait layout, reduced motion |
| `js/config.js` | All positions (room-image pixels), art paths, timings, home URL |
| `js/scenes.js` | Every line and choice, Japanese and English |
| `js/office.js` | Engine: camera, writing cycle, blinks, tea, shoo, typing, choices, leaving |
| `assets/art/` | WebP art (about 1.1 MB total) |

Unused and safe to delete: `assets/placeholder/`, `ambrose-writing-a.webp`, `ambrose-writing-b.webp`, `ambrose-blink.webp`.

## Art system

- Source PNGs: `~/Desktop/NOV-2026/Ambrose/`. Master frame for all edits: `ambrose-02-writing-a.png` (1672 x 941).
- `room.webp` (3500 x 1970) is `ambrose-01-wide-opening.png` with the writing-a frame blended into its center. The desk framing sits exactly at x 914, y 514 (1672 x 941) at 1:1 scale.
- Poses are full frames that match the master pixel for pixel outside Ambrose, so each is cropped to one rectangle: frame x 494 to 1026, y 322 to 628, which is room x 1408, y 836, 532 x 306.
- Closed-eyes overlay: room x 1719, y 971, 106 x 37, alpha-masked from `ambrose-04-blink.png`. Writing frames never change pixels in that area.
- Ambrose's face: room x 1784, y 1004. Lamp glow: 2029, 924. Teacup steam: 1554, 1032.
- New poses: edit the master (never the previous frame), lock everything except what moves, check that changes stay inside the crop rectangle, then crop the same way.

## Decisions

- Parents identify with the student's **Booha Adventure PIN**. All students, adults included, use the app; parents should know their child's PIN.
- Only the **first name** is shown in the office. Full names and emails stay on Wix.
- The page stays on GitHub Pages; Wix is the backend. Nothing private is ever stored in this repo or in browser storage.
- No free-text messages. Tap-only.
- Bryan never replies to direct emails. Automatic emails use a reply-to address that only auto-answers with a link back to the office.

## Absence backend on Wix (Velo): written 2026-12-17, not yet installed on Wix

1. Students collection (existing): add parent name, parent email, lesson day and start time.
2. New collection **Office Requests**: receipt number, student, type, lesson date, reason, received time, late-notice flag, status (受付, 確認済, 完了).
3. Backend function the office calls: check PIN (limited tries, first name only returned after a correct PIN), save the request, send emails.
4. Triggered Emails: parent confirmation (mentions practicing the week in Booha Adventure), Bryan notification.
5. Daily digest each morning: 本日の欠席. Same-day absences after the digest email Bryan right away.
6. Late notice: absences sent after class start are marked.
7. Connect Ambrose's absence path: PIN, 「〇〇さんですね」, date (today, this week, another day mapped to real lessons), reason buttons, nod, 承りました.

### How it works

- Office calls two Wix HTTP functions: `officeIdentify` { pin } and `officeAbsence` { pin, requestId, lessonDate, reason }. Base URL is `officeApi` in `js/config.js`.
- Backend file `schoolOffice.js` is plain `.js`, so no Wix page can call it. It never touches Booha game tokens, so reporting an absence can't log a child out.
- The PIN lives only in memory during the visit and is cleared on the way back to the menu.
- Wrong PINs: 5 per connection or 30 in total per 15 minutes, logged in OfficeAttempts. A PIN shared by two students is refused.
- Reasons: sick, family, school, other (体調不良, 家庭の用事, 学校行事, その他).
- Bryan is emailed right away only for absences for today reported after the 7:00 digest. Everything else is in the 7:00 本日の欠席 digest, which goes out even on days with none.

### Decided 2026-12-17

- Siblings: one visit per child, each with their own PIN.
- Schedule: a Classes collection (day, start time). Each student links to one class.
- Notifications go to Bryan's school Gmail (set as BRYAN_EMAIL in schoolOffice.js on Wix, never in this repo).
- Booha saves are keyed by the student's fixed row ID, not by PIN, so new PINs next year won't touch anyone's progress.

## Waiting on Bryan

- Install the Wix side (SETUP.md), fill each student's class and parent email, then test with TEST PLAYER
- Confirm the Wix HTTP functions address (`officeApi`)
- Holidays and closed days are not handled yet (5th weeks are skipped; a Closures collection would cover the rest, e.g. New Year)


## Later

- New PINs for next year: unique 6-digit list avoiding easy ones, CSV for Wix import, printable cards
- 振替 (open slots), 面談 (booking), ご質問 (tap answers)
- Bryan's Office: private page with open requests and one-tap replies
- Visitors without a PIN can look around the room (school shop window)
- Plain text version of the choices for anyone who can't use the room

## Working rules

- Never commit or push. Bryan reviews and commits everything himself.
- No student records, PINs, parent details, request history or keys in this repo.
