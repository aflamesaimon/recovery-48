# Recovery 48

Mobile web app (Bangla) for people doing back rehab with a physiotherapist.
Core rule: one change at a time, then wait 48 hours for the result.

## Product rules
- A "change" = a new exercise, more reps, or more walking. While one is on trial, new changes are locked; the existing routine continues.
- Check-ins at 24h and 48h: less / same / more pain. Less or same at 48h: the change joins the routine and the lock opens. A missed check-in keeps the lock.
- More pain at any time: pause the change at once, never wait for 48h. Paused items are kept with their reason, never deleted.
- After a pause, new changes stay locked until the user records what the physio said.
- The physio's instruction overrides the default wait (24h or 48h).

## Safety rules
- Never recommend an exercise. The physiotherapist chooses them.
- Never say an exercise "caused" pain. Show possible causes only.
- Any emergency sign: stop showing exercises and send the user to hospital.
- Emergency text and exercise animations need a clinician's review before public release.
- No streaks or points. They push people to exercise through pain.

## Technical rules
- Plain HTML, CSS and JS modules. No build step. Hosted on GitHub Pages under /recovery-48/, so every path is relative.
- Health data stays on the device (IndexedDB). Never send it anywhere, never commit it. This repo is public.
- Light, colourful UI for older users: 19px base text, main tap targets 64px or more, one task per screen, everyday words. Red is only for emergencies. Never rely on colour alone.
- Respect prefers-reduced-motion.

## Structure
- `index.html` shell and tab bar
- `css/app.css` design tokens and components
- `js/app.js` router and event handling; `js/screens.js` one function per screen
- `js/store.js` rules and state. Currently demo data in sessionStorage with a clock that can be skipped forward
- `js/stage.js` the one shared 3D canvas: live stage, cameras, still pictures, tap-to-pick on the body
- `js/body.js` the human body, its bones, clothes, spine and exercise poses (drafts, not yet reviewed by a clinician)
- `js/library.js` ten sourced exercises (names, steps, cautions). Browse only: the user adds what their physio gave. New entries need a published source
- `model/` built by `tools/build_body.py` from MakeHuman CC0 assets; `vendor/three.js` is a trimmed three.js bundle (MIT)

## Visual identity
Soft drifting light, a luminous 3D body, translucent white cards, large light type (Anek Bangla), pill buttons, floating nav. Heat colour (yellow to red-orange) on the body always means pain. Time is 48 strokes, one per hour. No folk patterns, smileys or cartoon scenes. Keep it light and keep text dark: no white text on the gradient.

## Publishing
Run `./bump.sh` before every push. It versions the css/js links, which stops cached files from mixing with new ones.
