# Architecture Proposal & Implementation Roadmap

**Date:** 2026-12-10 · **Revision 12 (a second, textured librarian added; M9 built; paper-cut direction)** · **Status:** M0 and M1 done and reviewed; M2 (the paper librarian) built and refined; M3 (the control bar, strings and solver), M4 (play her with the mouse, a finger or the keyboard), M5 (nine moves, and the cadence setting) and M6 (books, with Rapier) built; M7 (the director: a scripted show) built; **M8 (hand tracking: work the strings with your own hands in front of the camera) is built, with the real hand model installed, but has not yet been tried with a real camera and a real hand.** **M9 (polish) is built.**

> **Revision 12, what changed since revision 11: there are now two librarians, and a switch between them.**
> - **What you asked for.** You added a set of painted part sheets (`references/the enhanced assets set for ismerie/`: faces, hands, hair, blouse, waistcoat, sleeves, skirt, legs, shoes) and asked for the current design to stay and an option to switch to the new, textured "advanced Ismerie". Both stay. **The paper cut-out librarian is the default and is untouched.**
> - **The switch.** A new dock button (two overlapping squares), the **V** key, and **Moves → Her design → Paper cut-out / Textured**. The choice is remembered. An address with `?look=textured` starts on her. The textured librarian's code and pictures are fetched only the first time she is asked for (a separate chunk plus about 3 MB of pictures), so a visit that never switches pays nothing. If her pictures are missing the paper librarian stays and a message says why.
> - **How she is built.** Her pieces are transparent pictures cut from your sheets, hung on the **same joints** as the paper one, so the strings, the solver, her nine moves, the books in her hands, the show and the hand tracking all work on her unchanged (the whole show was played through on her with no errors). The six moods are the six painted faces (gentle smile, curious, reading, surprise, delight, thoughtful: they matched our six exactly). **A change of mood is not a jump**: the other sheets hold stages between faces, so a gentle smile reaches surprise through four painted mouth-opening stages, and curious through four painted gaze-and-brow stages, each stage faded into the next (`puppet/ismerie/faces.ts` holds which face follows which, and is unit-tested); a blink goes down through the five blink stages and back, from whichever closed-mouth mood she is in. All 21 faces are cut to one width, one top and **one outline** (the blink sheet's whole, natural chin, laid over the others, which came with a neck tab), so a fade never changes the shape of her head. The four hand poses are the four painted hand poses, left and right, hung fingers-down from the wrist. The hair is a back piece and a front piece with a gold clip; the blouse, collar with its brooch, waistcoat and arms are pinned with brass rivets at the shoulders and elbows; the legs split at the knee; the pleated skirt is cut into the same five panels that swing with the knees, over a darker copy for the back. Pieces are alpha-cut, so they cast true shadows. About 45 flat pieces, against nearly 200 for the paper librarian, so she is **cheaper to draw** (about 400 draw calls and 8 ms of script a frame against about 840 and 15 in the same run).
> - **After your first look: the chin, the blink and the hands.** You pointed out three faults, all real. (1) **The chin was cut off flat**, where I had trimmed the neck tab too early: every face now takes the natural chin outline of the blink sheet. The jagged, dithered edges were the coverage-dither mode and hard one-pixel cuts: that mode is off and the cut edges are smoothed. (2) **The blink jumped** from her face to a different face and back: now the stages between are shown and faded (above). (3) **The hands were missing**: the painted hands are drawn fingers up with the wrist at the bottom, and I had hung them from the wrist without turning them over, so they stood upward behind the forearm. They now hang down. A test checks that each shown hand is below its wrist and a hand's size, that a mood change shows at least four different pictures and a fade is caught part-way, and that a blink returns to the same face; it was not run with the old hands put back, but the old hands were above the wrist, which the check forbids.
> - **Second round: the face drifting, and the new images.** (1) **The face moved up and down** when she blinked or changed mood (curious, reading and delighted most): I had lined every face up by the top of its outline, but the AI-drawn faces put the eyes and mouth at slightly different heights on the head (measured: the eye line from 3 px higher to 20 px lower, the mouth up to 23 px, on a face 256 px wide). Every face is now **stretched so the top of the head and the chin fall on the master's**, centred, and given the master's outline, which brings the features to within a few pixels (what is left is the expression itself: lids closing, a smile lifting the mouth). A unit test (`tests/unit/ismerie-assets.test.ts`, 109 checks) holds every face to the master's size and outline and limits how far its mouth and eyes may sit from the master's. (2) **Your new set**: `2.png` is the same file as the gaze sheet (nothing new); **the new face sheet** gave six smile stages (closed smiles widening, an open smile, a laugh), so a gentle smile reaches delight through five painted stages, and thoughtful passes through a flat-lipped smile; a long change of mood plays a little faster. **The inner-leg garment** (a fitted forest-green panel per leg) hangs on each hip under the pleated skirt, so a lifted knee or a spread leg shows green cloth and never a bare thigh.
> - **Third round: your delighted face, and a super-close view.** (1) The delighted face is now the laugh from your new, clean sheet (`Smile stages (clean background).png`: a transparent background, so it is cut by its own alpha, which is cleaner than any guess). The generator's white sparkle mark sat on that face's cheek straddling the jaw: it is erased where it hangs outside the face, and the other cheek is painted over it inside. The sheet's other five faces are the stages between a gentle smile and the laugh (three closed smiles, an open smile), so delight is reached through those. (2) **Super close** (new dock button, or **B**): the camera comes right in until she fills the view, head to feet, and **follows her about the stage**, so a stroll or a walk keeps her framed; B again lets go. It takes the place of Close in while it is on, and snaps (no glide) for anyone who asked for less motion.
> - **The cutting tool.** `tools/ismerie/build-assets.mjs` (with a small PNG reader and writer, no package) separates each piece from the sheets' grey, mottled background and soft shadows, cleans the edge so there is no grey halo, trims every face to the same width and a rounded chin so one swaps for another without the head jumping, finds the rivet holes, and writes the pictures and a manifest to `public/ismerie/`. Run it again if you change the sheets.
> - **Which pictures are published.** The sheets are your private references and stay out of git. The cut pictures in `public/ismerie/` (the 51 the app draws with, plus `manifest.json`, about 4.5 MB) are **committed, with your go-ahead**: only the ones in use (the six unused skirt strips, the first mouth and gaze stages and some stale pieces are not saved any more). The tool that cuts them (`tools/ismerie/build-assets.mjs`) needs the private sheets, so it runs only where they are; a clean copy needs only the committed pictures. If the pictures are ever missing, the switch says so and the paper librarian carries on.
> - **Checks run.** A browser test (`tests/browser/ismerie.test.mjs`, 15 checks): the paper one is the default and nothing is fetched; V builds and shows her and hides the paper one; her arm follows the pose and her face follows the mood; the whole show plays on her; switching back and forth shows exactly one; the choice is remembered; `?look=textured` starts on her; and with her pictures blocked the paper one stays with a clear message. The test skips itself where the pictures are not installed.
> - **What is rough, honestly.** The sheets came from an image generator at low resolution (864 px sheets), so close up she is soft. The painted colours are shown darker than painted (they carry their own light and came out too hot under the stage lights), set by eye. The skirt is one picture cut into panels, so its pleats do not fold, and the six side strips on the sheet are unused. The blink stages are painted on a smiling face, so a blink in a curious or thoughtful face briefly softens the mouth as it fades through them. Her hands are painted flat poses, so a pointing finger cannot bend. The faces have no brow or eye movement beyond the six moods. Hair has no loose locks to sway. No screenshot has been compared with your assembled reference figure beyond looking.
> - **Studio mood (with super close).** While the camera is in close, the room falls dark and soft around her, like the stage of a character studio in a game: the stage lights dim and the key light narrows and softens onto her (and follows her about), the edges and corners of the picture go dark with a soft blur, and a fine paper grain on her pieces catches the light so the texture reads. It comes in and out smoothly with the camera (`engine/studio.ts`, the `--studio` page variable, `ui/StudioVeil.tsx`, `StageLighting.tsx`); it is tied to super close for now.
> - **Fourth round: waist, shoulders, one head, and a blink that follows the mood.** (1) The skirt is drawn in at the waist (a row-by-row squeeze of the picture, 10% at the waist and none by a third of the way down, on a 0.27 m hem), so it leaves the waistcoat hem about as wide as the vest and then opens into its pleats,. (2) The blouse sits lower and narrower so its shoulder flaps tuck under the waistcoat and the sleeve tops. (3) **Every face now shares one head:** the outline, the ears, the forehead and the edge of the cheeks and jaw are copied from the master face, and only the brows, eyes, nose, cheeks and mouth come from the mood's own picture, so no stray hair colour shows on the skin, nothing shimmers when one face fades into another, and the thoughtful face no longer looks shifted. Faces are also lined up by their nose after the head-to-chin step. (4) **A blink is eyelids over the face that shows:** four strips across the eyes (cut from the blink sheet, fading out at their edges) are faded from one stage to the next as the lids come down and go up, so the mouth and the brows stay as the mood has them and she blinks the same way in every mood, even with an open mouth. The blink faces are no longer stages in the face graph. (5) Her pieces cast shadows onto the set but not onto each other, which removed a dark stipple at the edges. (6) **The skirt has an inside, and bends.** Behind the five swinging panels is a still, full-length green skirt (the same cloth, a little darker, in front of the blouse and the legs), and each panel has a lining strip that swings with it and reaches under its neighbours, so when the panels part the gap shows green cloth from the inside and never the blouse's edge, a leg or the wall. Each panel is one piece of cloth that bends: its top rows at the waist stay where the waist is, and the swing builds up lower down (none above a tenth of the way down, all of it by two thirds). So nothing swings out over the waistcoat when a leg lifts, and there is no seam or edge to see (an earlier two-piece version showed a rectangle). The rows are moved each time the strip is drawn. Checked by eye over the march and the stroll.
> - **Not done:** a talking mouth from the mouth-opening stages, the six separate skirt strips from the sheet (the lining is cut from the skirt's own picture instead), and a thickness or paper edge on her pieces.

> **Revision 11, what changed since revision 10: M9 (polish) is built. Nothing after it is planned.**
> - **After your first real-camera trial (it saw your hand but nothing moved).** The bar only moves while the thumb and first fingertip are pinched, and the pinch limit I had set (tips within 0.30 of a palm length) was a guess that a real hand and camera angle may never reach, with nothing on screen to show it. Now: **the Hands card shows the live gap** between your thumb and finger as a meter with a mark where it takes hold and where it lets go, and says what is happening ("Gap 0.62. Bring your thumb and first finger together, under 0.36, to take hold", then "Pinched (0.18): holding the bar"); **the camera picture draws a line between the two fingertips** with its number (red when pinched); **Calibrate now begins with two pinch steps** (pinch and hold, then open wide and hold) and **learns this hand's own grab and let-go limits** from them, before the sweep; and the built-in guess is a little more forgiving (0.36 and 0.58). Tested with made-up hands: a hand that only closes to 0.50 does not grab on the guess, calibration learns it, and the same hand then takes hold. Not tested: your hand, which is what these numbers will really depend on.
> - **Speed, measured first.** A headless Chrome on this machine's real graphics card (AMD, Direct3D) showed the stage at about **1,930 draw calls and 512k triangles a frame, 22 ms of script a frame, 45 fps**. The cost was not triangles or the card but the renderer's set-up for each of **1,100 separate materials** (every paper piece had its own). Three changes, each checked to look the same: **(1) baking** (`paper/bake.ts`): the pieces that never move (proscenium, backdrop, shelves, furniture) are merged into a few meshes that share one material; what made each piece different (tint, grain size, uneven wash, place) moves into per-vertex data and the shader reads it from there. **(2) shared materials** for the pieces that do move: her 386 materials are really 24 different recipes, so each recipe is now one material and the renderer skips most of its set-up between neighbours. **(3) the key light's shadow map is redrawn only on paper steps**, not every screen frame (everything that moves already moves in paper steps). Result: **about 760 draw calls, 365k triangles, 9 ms of script a frame, 60 fps (the display's limit), 376 meshes, 260 materials, half the JavaScript memory.** Pixel-difference tests against the unmerged scene show a mean difference of 0.03 to 0.01 out of 255 (the strings drift a little between runs). `?bake=0` in the address turns baking off, to compare or to rule it out.
> - **A bug of mine in that work, found by you.** The first version of material sharing made the blink draw wrong (one eye a dark slit, the other half open): the eyelids and lashes are cut in nine stages that a blink swaps in, and only the stage showing at build time had been given the shared material's per-vertex data, so the other eight drew black. Fixed (the eyelid and lash meshes keep their own materials, and any mesh whose shape is swapped later must say `userData.noBake`). A test now draws the face open, half shut and shut with and without sharing and compares them; it was run with the fix taken out and fails (mean difference 1.4 to 2.0 against 0.01 with the fix).
> - **Budgets, honestly.** The M1 targets "200 draw calls, 150k triangles" were guesses made before the librarian was designed as about 190 separate pieces; she alone is about 380 draw calls. They are replaced by the measured limits the tests hold (`ASSET_SOURCES.md` §9): at most 1,000 draw calls and 520k triangles a frame (the shadow pass counts), 420 meshes, 320 materials, 100 MB of textures (it uses about 42; an early reading of 539 MB counted every clone of a shared picture), 25 ms of script a frame. **First load is 427 kB gzipped** (the design allowed 25 MB): the code is split into `index` 63 kB, `react` 66, `three` 183 and `r3f` 113; the physics engine (1.6 MB, loaded when the books are needed) and the hand tracker (43 kB, plus its model and runtime only when the camera is turned on) are not part of it.
> - **The controls, redesigned (your request).** The parchment slips are gone. The dock, the cards, the posing panel and the captions are now **small, dark, translucent glass** (a blurred, 72% dark panel with a hairline edge, small type, one set of colours in `playControls.css`). The dock's text buttons became **small outline icons** (play/pause, show settings, hands, moves, close in/pull back, let go, how to play, and the posing button), drawn as plain SVG in `ui/Icons.tsx`; each has a spoken name and a tooltip with its key. A gold dot on the hand shows the camera is on. The words of the show are a small dark subtitle. Contrast is checked in a test against the worst case, the glass over plain white: every piece of text is at least 4.5 to 1.
> - **Camera chooser (your request).** The Hands card lists every camera the computer has (once there are two or more), remembers the choice, and **switches live** without reloading the model. The old camera is released first (two USB cameras can be too much for one connection) and the new one is opened with a few retries (a just-released camera takes a moment to come free); if it will not open, the old one is reopened and the card says so. A saved camera that has been unplugged falls back to the browser's own pick; a camera unplugged while watching stops the tracker with a clear message instead of freezing.
> - **Accessibility.** One heading and one main area; the stage has a text description; every control has a name; the dock is a labelled toolbar; a clear gold focus ring; **Escape puts away the open card**; all of it works by keyboard. **Reduced motion** (the device setting, read live): the paper moves every frame instead of in steps, the dust motes and curtain sway hold still, the camera has no parallax and the close-in view is immediate. Everything the person asks for (her moves, the show, dragging) still plays.
> - **Layout.** The cards scroll inside themselves if the window is short; below 720 px the dock takes the width and clears the posing button. Tested at 1440×900, 1024×640, 768×1024, 560×760 and 390×844: nothing scrolls sideways and the dock and every card stay on screen. Desktop first is unchanged; a phone is still not a target.
> - **Loading and polish.** A "Setting up the stage…" note covers the page until the first frame is drawn; a favicon (no more 404 in the console), a description and a no-script message; the build has no warnings.
> - **Automatic picture quality.** The picture starts High and **steps down by itself** (one tier at a time, never back up) if two windows of two seconds in a row average over 24 ms a frame, after a warm-up, ignoring stalls (a hidden tab, the camera starting). It tells the person, and **Moves → Picture** offers Auto / High / Medium / Low; a tier chosen by hand is never changed. `?q=low` still fixes a tier.
> - **The test suite (new).** `npm test` runs **172 checks** in plain TypeScript in about ten seconds: the solver (ten demos of the strings, each stable, inside its limits and the same at 30, 60, 120 and 144 Hz), every move she knows on the real solver, the director and the show, hand tracking, the books on Rapier, the frame monitor, the engine helpers. `npm run test:browser` drives the **installed Chrome or Edge** over its debugging protocol (no new package, no download; `tests/browser/chrome.mjs`) and runs **about 120 checks**: it loads with no console errors; the canvas is not blank; the fit at five window sizes; a lost graphics context recovers; the keyboard, Escape and a pinch work; the whole show plays and the stage is put back; accessibility (names, tab order, focus ring, contrast, reduced motion); performance limits; baked versus unbaked pictures; the camera (Chrome's fake cameras, the real model reading a made-up picture, the chooser, a camera that has gone, no permission); and auto quality under a CPU slowed fourteen times. `npm run test:budget` builds the game and checks every chunk's size. `npm run test:all` runs everything.
> - **Where it lives.** `src/paper/bake.ts`, `src/engine/{motion,frameMonitor}.ts`, `src/theatre/{ShadowCadence,QualityMonitor}.tsx`, `src/scene/stats.ts` (development hooks `window.__stats`, `__textures`, `__gl`, `__scene`), `src/ui/Icons.tsx`, `tests/` and `tools/test.mjs`.
> - **What I could not check, and why.** (1) Real-hand feel and the pinch thresholds (still only first guesses; no real hand has been in front of it), and **two real cameras**: the live camera switch was tested with Chrome's fake cameras, where it switches in some runs and, in others, the fake device refuses to reopen straight after it is released, and the app then falls back or stops with a clear message (the test accepts those answers); I stopped there at your request. (2) Phones and tablets (out of scope; the layout is tested at their sizes in a desktop browser only). (3) Other graphics cards: the numbers are from one AMD integrated card; the headless Chrome here uses it, so they are real, but one machine is one machine. (4) Screen readers were not run; the page structure and names were checked by test. (5) Safari and Firefox were not run (Chrome only), and `backdrop-filter` has a fallback for browsers without it that was not seen.
> - **Not done in M9:** a worker for hand detection, a timeline editor, a second show, a second character, hand strings and knee strings from the fingers, real painted art for the placeholders (still procedural by decision), self-hosted fonts (the controls use the system's UI font and Georgia for the subtitles; no font was downloaded).

> **Revision 10, what changed since revision 9: M8 is built.**
> - **What it does.** The dock's **Hands** button opens a card. **Turn the camera on**, hold a hand up, and **pinch your thumb and finger** to take hold of the bar: move your hand and the bar goes where it goes, open your hand to let go. Tilting the hand tilts the bar, bringing it closer to the camera brings her forward. A **second hand, pinched, works the head paddle**: side to side turns her head, up and down nods it, a tilt tilts it. The bar goes from where it was when you took hold, so taking hold never makes it jump; reaching across the whole stage takes a few strokes, like a mouse that is lifted and put down.
> - **It is the same puppet.** The hands write into the same control pose the mouse and the keys write into. Taking hold counts as a hand on the strings, so her moves yield and a running show pauses, exactly as for the mouse. If the keys, **Space** or a move change the controls while you are pinching, it carries on from there instead of snapping back.
> - **Calibration.** Two short steps: hold a hand up so it is seen, then sweep it left, right, up and down as far as is comfortable for five seconds. The size of that sweep is what a full movement of the bar is mapped from, so a small movement and a big one both cross the stage. It is saved in the browser. Without it a typical reach is assumed. **Gentle / Normal / Quick** scales the bar's travel.
> - **Latency and jitter (the risk in the roadmap).** Positions go through a 1€ filter, which shakes much less on a held hand (the test shows the shake cut to under half) and lags by about 5% of a fast sweep. Pinching needs two looks to agree and has a gap between closing and opening, so a flicker never grabs or drops. A hand out of sight for a quarter of a second is let go; a hand that appears somewhere else is taken for a different hand and does not yank the bar.
> - **Privacy and "optional".** The camera is off until you turn it on. The picture goes from the camera to the model in the page and nowhere else: nothing is recorded or sent, and only numbers are kept. If the camera is blocked, missing, or the model is not there, the card says so and nothing else changes. The model and a 15 MB WebAssembly runtime load only when the camera is turned on (a separate chunk).
> - **Where it lives.** `src/tracking/`: `features.ts` (landmarks to what a hand is doing), `oneEuro.ts`, `calibration.ts`, `driver.ts` (pinch, roles, mapping: plain TypeScript, tested without a camera), `tracker.ts` (camera, MediaPipe, the loop, the preview). Also `state/tracking.ts`, `ui/HandsCard.tsx`, and `tools/copy-mediapipe.mjs` (copies the runtime out of `node_modules` on install, dev and build; the copies are git-ignored). `@mediapipe/tasks-vision` 1.3.0 is pinned.
> - **Checks run.** Headless: 33 checks on the hand reading (size, pinch, tilt, mirroring), the filter, the calibration (a sweep of 0.5 by 0.3 is learned exactly; a hand that leaves or barely moves fails with a clear message) and the driver (no jump on pinching; 0.3 to the right moves the bar 0.5 m; a flickering pinch never grabs; a lost hand lets go; two hands do bar and head; every grab is balanced by a release; a let-go mid-pinch is respected). In the browser, with made-up hand data going through the same code as the camera: the card, the status line, pinch to hold, moving the bar and the puppet, the calibration steps and its progress and saved result, and the friendly message when the model is missing (the camera is not even asked for in that case). `tsc` and the build pass.
> - **What I could not check, and why.** (1) **No real hand has been in front of it.** My browser has no camera. With your approval the hand model is installed and the real MediaPipe runtime runs: it loads in about half a second, starts on the graphics card (GPU) and takes about 12 ms a look on this machine (about 45 ms on the CPU fallback), and a full start-up with a stand-in video stream reached "watching" with the preview drawn. But what it finds in a picture of a real hand is MediaPipe's own, and untested here. The first look can take several seconds while the graphics card prepares (once, 5.8 s on this machine), so a warm-up runs behind a message before the camera is asked for. My browser was running the page at about one or two frames a second at the time (the laptop was throttled), so I could not measure how the detection shares time with the show. (2) How it *feels* with a real hand (the gains, the pinch thresholds 0.30 and 0.50, the filter settings) is a first guess from the tests and needs a real hand and a real camera to tune. (3) The detection runs on the page's main thread (a few milliseconds a look on a good machine); on a weak one it could cost the show some frames. A worker would fix that and is not done.
> - **The one download.** `hand_landmarker.task`, the MediaPipe hand model: 7.8 MB (7,819,105 bytes), Apache-2.0, downloaded once with your approval from `storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`, saved as `public/mediapipe/hand_landmarker.task` and committed so the theatre is self-contained. Logged with its checksum in `ASSET_SOURCES.md` §7.
> - **Not done in M8:** a worker for the detection, hand strings and knee strings from the fingers (only the bar and the head), a gesture to let go of everything, touch-free control of the buttons, tuning on a real camera.

> **Revision 9, what changed since revision 8: M7 is built.**
> - **A show you can play.** "The Librarian Welcomes a Visitor", about 52 seconds, played by the same puppet you play by hand. The house is dark and the curtain drawn; a chime sounds and the house lights come up; the curtain is drawn back; she notices you and turns her head, waves, bows, walks to the reading table, takes the oldest folio, holds it up to you, lowers it and sets it down where it was, bows again, walks back, and the curtain falls and rises again for "The End". The visitor is you, in the house: there is only one puppet.
> - **How to run it.** The dock's **Play the show** button, or **P** (play, pause, go on). The **⋯** button opens the show card: Play / Pause / Resume, Stop, a progress strip with the time, speed (½×, 1×, 2×), and switches for sound and for the words. Speed changes how fast her moves and the cues run, not the physics of the strings.
> - **Hands win.** If you take hold of the bar or a string, the show pauses and says so; Resume goes on from there. If you ask for a move of your own (the Moves card, **Space** to let go), the show ends and the stage is put back. A key that nudges the bar does not stop it: the keys add to whatever the script is doing.
> - **A script is a few lines.** `src/performance/script.ts` is a small language: `seq(…)` puts pieces one after another, `par(…)` starts them together, `after(s, …)` starts one a little later. A move lasts as long as the move does, so nobody types out times. `shows.ts` is the whole show in about 40 lines. The things a cue can do: play a move, ease the bar or a string (`move`, `settle`), set an expression or a hand, draw the curtain, set the house lights and the key spot, show a line of dialogue, play a sound, take or put down a book, change the camera, reset the strings and tidy the books.
> - **The director knows nothing about the theatre.** `Director.ts` keeps the time and says when each cue starts and how far along it is; `stagehand.ts` turns a cue into what the theatre already does (the same move requests, control pose and hold key the audience's own hands use). That is what makes it the same puppet, scripted or manual.
> - **The stage can be worked.** The curtain is a real part of the show: the tie-backs come undone and a straight pleated panel from each wall gathers and spreads across the opening (`state/stage.ts`; `CurtainSystem`). The lights dim and rise: every light has a base level, scaled by a house level and a key-spot level (`StageLighting`).
> - **Words and sound.** A line of dialogue shows on a slip of paper above the dock (captions, announced politely to screen readers; they can be turned off). The sound is made in the browser as the show plays, with no sound files: a chime, a curtain swish, a page, a book set down, a footfall. It is quiet (a tenth of full volume or less), can be switched off in the card, and starts only after you press play, as browsers require. **This answers open question 14 (audio) with the choice that needs nothing downloaded; say if you would rather have recorded sound.**
> - **Where it lives.** `src/performance/`: `types.ts`, `script.ts`, `shows.ts`, `Director.ts`, `stagehand.ts`, `sound.ts`, `instance.ts`, `DirectorRunner.tsx`. Also `state/stage.ts`, `state/director.ts`, `ui/ShowControls.tsx`. `ClipPlayer` gained a rate (the show's speed, or zero while the pause button holds her still).
> - **Checks run.** Headless: 20 checks on the script language and the director (times add up, parallel and delayed pieces start when they should, the show lasts 51 s, every cue starts and ends once, tweens run forwards and end exactly on their target, pause freezes time, 2× and ½× scale it, stop puts the theatre back, a very long frame still starts every cue in order). The solver and move batteries give the same numbers as before. In the browser: the show was run all the way through three times (the second and third times found and fixed a bug where a cue's working state survived from one run to the next, so the second run did not take the book), and ends each time with the strings back at rest, the book flat on the table where it began, the stage lit and the words cleared. Pictures were taken of the title slip with the house dark, the curtain half-drawn, the wave, the bow, the walk, the book held up, the put-down and "The End". `tsc` is clean and `npm run build` passes.
> - **Honest limits.** (1) **I could not hear the sound.** The audio context runs and every sound builds without error, but how it sounds and how loud it is are yours to judge. (2) A show is written in code; there is no timeline editor (the brief says "later"). There is one show and one scene, so no scene changes. (3) Taking the book depends on her hand reaching it; the cue keeps trying for two and a half seconds and, if she misses, she simply holds up an empty hand and the show carries on. It worked in all three full runs. (4) The visitor is the audience; a second puppet is not in M7. (5) In a hidden or slow browser tab the show's clock follows the simulated time, so it runs slow rather than skipping ahead. (6) I checked the show with the page drawn by hand in steps (a development-only `window.__step`) as well as in real time, because my browser pane kept being hidden; the pictures above are from real-time runs. (7) My earlier notes called hand tracking M9. The roadmap table has it as **M8** (polish is M9).
> - **Not done in M7:** hand tracking (M8), polish and the test suite (M9), a timeline editor, a second show, a second character.

> **Revision 8, what changed since revision 7: M6 is built.**
> - **Books and two reading tables.** Two small walnut reading tables stand either side of the stage (0.64 m from the centre), with three paper books on them (burgundy and green on the right, blue on the left). Each book is cut paper: a cardboard cover, a darker spine, a gilt border, a title label, a ribbon. A gilt outline glows behind a book when one of her hands is close enough to take it.
> - **Rapier, for the props only (D2, D6).** `@dimforge/rapier3d-compat` 0.21.0, loaded on demand (it is its own 4.3 MB chunk, 1.7 MB gzipped, so the stage opens without waiting for it). The puppet still has her own solver; she is not in Rapier's world, and a book meets her only when a hand takes hold of it. Books live in one plane, like paper cut-outs: they slide, fall, tumble in the plane and stack. Gravity is 6 m/s², gentler than real, so a book drops like a card.
> - **Taking a book.** Bring a hand to a book (the dock says *a book is in reach*) and press **G**, or the dock's **Take book** button: the book settles into her hand over a quarter of a second, her hand closes, and it hangs from her palm, staying mostly upright as the arm moves. Press **G** again (**Put down**) and it carries on at her hand's speed and falls to a table, the floor, or on top of another book. **T** (or the Moves card's *Tidy the books*) sends them all home. A hand holds one book; each hand can hold one.
> - **Moving a book yourself.** Drag a book with the mouse or a finger to lift it, and let go to drop it, or flick it to throw it. Taking a book out of her hand is allowed. The bar's own handles come first: a press that would take a handle is left to them.
> - **Time with the paper.** The books' paper updates at the same cadence as her pieces (they listen to her paper steps), so a book in her hand moves with her hand; a book under your pointer updates every frame, so it follows your hand closely.
> - **Where it lives.** `src/props/`: `registry.ts` (what a prop is, the paper books), `ReadingTable.ts`, `layout.ts` (where everything stands), `world.ts` (the Rapier world), `system.ts` (who holds what; plain TypeScript, tested without a browser), `hold.ts` (where a held book hangs; reach), `hands.ts` (reads her hands from the paper), `PropsLayer.tsx`, `PropInput.tsx`. Also `engine/paperClock.ts` (the paper's heartbeat), `puppet/rigRef.ts`, `state/props.ts`.
> - **Two Rapier lessons.** Locking a body to one plane with *both* a depth lock and a tilt lock switches friction off in this Rapier version (a sliding book never stopped), and leaving depth free lets two overlapping books slide past each other front to back. So only the depth is locked, and the tilt is kept at zero by hand after each step.
> - **Two earlier things, restated.** The skirt: a lifted knee shows the back of the skirt (green) over a green under-layer, and each thigh wears a skin-tight sleeve of skirt cloth; the graded panel swing I first tried glitched the legs, so the earlier panel animation is back. And a development-only catch-up (`engine/simSlices.ts`): a slow frame is simulated in full in 50 ms slices, so the show can be checked on a machine that is struggling; in use a frame is capped at 50 ms as before.
> - **Checks run.** The prop world and holding logic, headless: books rest on the tables, drop and stack, tumble onto their sides, a thrown book lands where the throw says, friction stops a slide in about 1 cm, a tidied book goes home. In the browser (at about 1.5 frames a second, see below): she walked right with the Stroll move, her hand came to the burgundy book, **G** took it, she carried it across the stage with her hand raised, **G** put it down onto the table, and a mouse drag lifted the green book off the table and dropped it on the floor. `tsc` is clean and `npm run build` passes.
> - **Honest limits.** (1) Taking and putting down are a key press, not a real grip: a held book is attached to her hand exactly and has no weight, so the strings do not strain under it. (2) She can only reach a book on a table or a shelf at about hand height; a book on the floor has to be moved with the mouse. (3) The two tables are too far apart for one hand to carry a book from one to the other, so she carries it with the hand on its side and puts it down on the floor or the near table. (4) The books are in a plane just behind her hands, so one on the floor in front of her feet is drawn behind her shoes. (5) My browser ran at about 1.5 frames a second during these checks (the laptop was on battery with a throttled GPU, and the same slowness showed with the props switched off), so I could not judge how the hold, carry and drop *feel* at a normal frame rate. The catch-up above kept the timing right, but the feel is yours to judge. (6) Not tried on a phone.
> - **Not done in M6:** the director (M7), hand tracking (M9), more kinds of prop (a book is the only one), putting a book on the shelves, weight on the strings.

> **Revision 7, what changed since revision 6: M5 is built.**
> - **The skirt.** A lifted knee used to show a dark under-layer and a bare thigh. Now (1) the dark petticoat is a plain green under-layer with **the back of the skirt** (the same pleats, a shade darker) hung behind the swinging front, and (2) each leg wears a **skin-tight sleeve of the skirt's cloth** over the thigh, glued to the leg. My first version also changed how the front panels swing (graded steps); that caused a glitch in the legs, so **the earlier panel animation is back** (`PANEL_FOLLOW = [1, 0.95, 0.9, 0.95, 1]`). A raised hem can open a slit between the panels, but what shows is green cloth.
> - **Moves (`src/animation/`, plain TypeScript).** A clip never names a joint: it says where the bar goes, how the head paddle is turned and how far each string is drawn in, as offsets from hanging. The nine moves are **Idle** (breathing and a slow look about, loops), **Look around**, **Wave**, **Bow**, **March** (in place, loops), **Stroll left** and **Stroll right** (four steps across the stage; the bar stays where she ends up), **Sit** and **Reach**. `clips.ts` holds them (monotone-cubic keyframes, so a hold stays a hold); `player.ts` plays and blends them: starting a move fades it in while the last one fades out (the weights always sum to one); a walk hands its new place to the control pose; while a hand holds the bar or a string the clips ease down to 15 % and slow with it, so the puppeteer always wins.
> - **Cadence (D12).** *Smooth* (every frame), *Handmade* (about 24 a second with a little irregularity, the default) and *Stop-motion* (about 12 a second); *prefers-reduced-motion* forces Smooth. The step timer keeps its remainder, so the average rate is true on any screen: measured in the browser at **60.2 / 23.8 / 12.0 updates a second** on a 60 Hz display. While a hand holds the strings the paper steps faster (36 / 24 Hz), so it answers the hand.
> - **UI.** A **Moves** button in the dock (or press **M**) opens a paper card: nine moves, Stop, and the three cadence settings with a one-line note. The dev panel's "Demonstrations" became the same list.
> - **Three rig fixes this needed.** (1) **A back string** (a ninth string, from the rear of the cross bar to the back of the hips, with its own brass ring and key **5**): drawn in with the bar leaning forward it holds the hips back, which is how a marionette bows (spine leans about 26 degrees). It hangs 6 cm slack so a wild shake cannot snatch the hips: at 3 cm of slack or less the shake battery had one recovery. (2) **The head paddle's nod did nothing** (its two strings hang at the same depth, so tilting the paddle cannot tip the head): the paper head now shows the paddle's nod directly (a retarget mapping, not a clip naming a joint). This also fixes dragging the paddle down in M4. (3) **The bar can go lower** (-0.26 m instead of -0.12) so she can sit.
> - **Checks run:** each move headless (1/60 s frames): no recoveries; a walk travels 0.5 m with the stance foot sliding about 0.2 m (the bar is held 2 cm low in a walk so her feet take weight and stay planted: marching in place slides only 13 mm); sit lowers the hips from 0.42 to 0.24 m with the thighs at 68 degrees. The 30 s solver battery and the fling stress test (bar jumping, every control jumping at random every 0.15 s) are back to **zero recoveries**. In the browser I watched the bow, sit, reach and a stroll play, checked the wave by the bar's values, and measured the cadence rates. `tsc` is clean and `npm run build` passes.
> - **Honest limits.** *Sit* is a seat on air (no chair until M6), so it reads as perching or a low curtsy. *Bow* is a lean of about 26 degrees: she is a flat paper figure facing the audience, so a bow can only show as foreshortening and a dipped head. A *walk* in a flat front view reads as a stroll with alternating knees, not a profile walk. I judged all of this by eye in the browser and by numbers; none of it has been tested on a phone.
> - **Not done in M5:** props (M6), the director (M7), hand tracking (M9), a clip editor, and the speed of a clip as a setting.

> **Revision 6, what changed since revision 5: M4 is built, and the strings are thinner.**
> - **Thinner strings.** They are drawn as hairlines, the two that cross the skirt (the knee strings) the thinnest. A thread narrower than a pixel is drawn about one pixel wide and faded to the strength it should have, so it looks thin without flickering. The looks live in `STRING_LOOK` in `src/strings/MarionetteRig.tsx`.
> - **Grab the real controller.** Pointer Events on the stage (mouse, pen and touch, several fingers at once, no hover needed): **drag the wooden bar** to walk her about; **turn the brass knobs** at the bar's ends to tilt it; **drag the small head paddle** to turn and nod her head, and **turn its knobs** to tilt it; **lift a brass ring** above each hand or knee to draw that string in. Grips are picked on the screen, nearest first and within a reach that is larger for a finger (34 px) than for a mouse (16 px); points beat lines, so a knob wins over the bar behind it. The drag happens on a vertical plane at the grip's depth.
> - **Keyboard.** Arrows move the bar; W/S forward and back; Q/E tilt; R/F lean; Z/X turn; J/L head turn; I/K nod; U/O head tilt; hold 1/2 for the hands and 3/4 for the knees; **Space** lets go; **C** closes in; **H** shows the help card. A tap shorter than a frame still counts.
> - **Play controls (`src/ui/PlayControls.tsx`):** a small paper-styled dock at the bottom right with a hint, **Close in / Pull back**, **Let go** and **How to play** (a card listing the mouse, touch and keyboard controls). **Close in** eases the camera to the `play` shot so the bar is big enough to grab (the default view shows it only about 110 px wide). The camera sway is frozen while a grip is held.
> - **Hands that don't throw her about.** Each control has a top speed, the bar follows the hand with a stiffer spring while it is held (omega 22, otherwise 9), and the paper steps at 36 Hz instead of 24 Hz while it is held, so it feels responsive.
> - **File layout (new):** `src/interaction/{grips,gripState,PuppeteerInput}` (picking, drag maths, the pointer controller), `src/input/KeyboardInput.tsx`, `src/ui/PlayControls.tsx` and `playControls.css`. `PUPPET_ORIGIN` now lives in `src/theatre/stageConfig.ts`.
> - **Checks run:** a solver stress test of fling-style input (the bar jumping 0.6 m every quarter second, roll and yaw flips, hand and knee yanks, every control jumping to a random place every 0.15 s) at 1/60 s and 1/20 s frames: **no recoveries, rods exactly at their design lengths**. The 30 s battery from M3 still finishes clean. Grip picking and drag maths were tested headless. In the browser pane I dragged a hand ring, the bar, the tilt knob and the paddle with a real mouse, drove the keys, and sent two simultaneous touch pointers (one a finger's width off a ring); all behaved. `tsc` is clean and `npm run build` passes.
> - **Not verified:** real frame rate and how the drag *feels*. The embedded browser pane renders at only about 1–2 frames a second, so motion could not be judged there; the solver costs about 0.3 ms a frame when timed in Node. **A phone or tablet was not available**, so touch was tested with synthetic touch pointer events only. Portrait phones are still out of scope (desktop first).
> - **Not done in M4:** animation clips (M5), props (M6), the director (M7), hand tracking (M9).

> **Revision 5, what changed since revision 4: M3 is built.**
> - **The librarian now hangs from a wooden control bar on eight visible strings** (two to the head, two to the shoulders, two to the hands, two to the knees) and is moved by a **custom solver**, not by joint sliders. The panel (press **D**) has a "Drive" switch: *On strings* (the default) or *Pose directly* (the M2 behaviour, kept for checking the art).
> - **The pipeline:** control pose (bar position and tilt, head paddle, four string pulls) → bar → strings → solver → paper joint angles → the paper pieces, at the paper's ~24 Hz cadence. Nothing above the solver ever names a joint angle.
> - **Solver (`src/physics`, `src/rig`):** small-steps XPBD at a fixed 1/480 s sub-step (two iterations), so it is frame-rate independent. The body is 23 particles: pelvis, torso and head are rigid clusters held by distance rods; joints are shared particles; ranges of movement are limits that swing whole body parts without adding momentum (waist and neck cone and twist, shoulder cone, a planar elbow that folds either way, a one-sided knee, hip plane limits); strings are tension-only compliant tethers with damping; feet meet the floor with friction. Air drag has a speed-squared term so a big swing dies down. The string lengths are calibrated at start-up so she hangs at the height she was built for (all particles within 2 mm of the design pose).
> - **The retarget (`src/puppet/applyMarionette.ts`):** reads the particles, builds each body's frame, and writes only joint rotations and the pelvis position. Each paper piece keeps its place in its parent's frame, so pieces cannot come apart.
> - **Rendering (`src/strings/MarionetteRig.tsx`):** the bar, its cross bar, head paddle, leg bar, handle and brass eyes are wood; the strings are camera-facing ribbons from the bar to the paper. The bar moves every frame; the paper steps at ~24 Hz.
> - **Dev panel:** puppeteer presets (Hang, Lift, Wave hello, Raise both, Lift a knee, Look aside, Lean in), three looping demonstrations (Sway, Wave, March), shove buttons, a show/hide switch for the rig, and a slider for every bar, paddle and string control. A new camera shot: `?shot=strings`.
> - **Headless checks run (1/60 s frames, 30 s each):** rest, march, both knees, knees over-pulled, wave, sway, look around and lift all finish with **no recoveries and rods within 0.2 mm**; an absurd shake (the bar swung 0.3 to 0.5 m at 3 to 7 rad/s) also finishes with none. A watchdog hangs the puppet back under the bar if it ever runs away.
> - **Not done in M3:** pointer and touch control (M4), animation clips (M5), props (M6), the director (M7), hand tracking (M9). The strings are straight ribbons (no sag), and the lifted-knee skirt panels still use the M2 swing, which can show the wall under a raised hem (since revision 7 it shows the back of the skirt).

> **Revision 4, what changed since revision 3.**
> - **D1–D12 and my recommended answers are approved** ("i approve of the questions u asked, good work, continue"). That includes `git init` and the staged install. Nothing is committed, and I still download no assets.
> - **The stage is a little wider:** the opening is now **3.0 W × 2.05 H** (was 2.6) and the camera fit box is **4.0 W** (was 3.6). The bookshelves, desk, chair, sconces, apron arches, footlights and overhead rig were re-fitted.
> - **M2 is built.** The librarian is a hierarchy of rigid paper pieces (no skinning) under `src/puppet/`, posable from a paper-styled panel (press **D**). She is built to match your design sheet **R19** (the file `R15-paper-puppet-design.webp`): a heart-shaped face with brown almond eyes and winged liner, bold arched brows, a rose smile, a chestnut side-parted bob with a gold slide at the audience's left, a high lace-trimmed collar with a cameo brooch, a fitted burgundy waistcoat with four gold buttons, ivory sleeves with brass rivets, pale forearms with white cuffs, a pleated forest-green skirt and brown Mary Janes. **The figure is an hourglass** (bust 0.161, waist 0.119, hips 0.152 metres wide). R19 is a private reference: nothing was traced or embedded, and every shape is hand-authored in code.
> - **M2 refined after your close-up crops** (arms slimmer, rounded and layered-pleat skirt, a hair rebuild of about forty fine strips that stops at the chin, a wider and smoother waist, a V-hem waistcoat with a broader chest, sharper liner, a smoother nose, hands closer in at rest, and a **stop-motion blink** that replaces the sliding lid). See `ART_DIRECTION.md` §10.2.
> - **Miniature paper uses a finer grain** (`grainScale`, and no roughness map for tiny pieces), because the stage-scale grain looked like leopard spots on a 15 cm hair strip.
> - **M2 file layout:** `src/puppet/{spec,curves,make,paintFace,Face,Hair,Costume,buildPuppet,applyPose,Puppet}.ts(x)`, `src/state/puppet.ts` (pose, expression and hand targets), `src/ui/PuppetPanel.tsx` and `puppetPanel.css`.

> **Revision 3, what changed since revision 2.** You answered the first five open questions: **I make all the art in code** (no AI image generation, no asset downloads), the **face style follows R9's family but deliberately different**, the **cadence is Subtle (~24 Hz)**, the **"Pull the Strings" URL and the two videos are dropped**, and the target is **desktop only first**. M1 then went ahead on the assumption that this meant "go". The decisions in §1 (D1–D12) were **not** explicitly approved, so please confirm or change them.
> **Where the build departs from the first proposal** (all easy to revisit):
> - **Opening is wider and taller than D4's 1.7 × 1.5:** **3.0 W × 2.05 H** (2.6 at first, widened after your review), with a **set height of 1.5** and a dark fly space above it holding the rig. Wider suits desktop, and the taller opening leaves room for the control bar and strings above the puppet.
> - **Puppet scale is now ~0.95 m** (was ~0.55 m) so the face and joints read at desktop distances.
> - **Backdrop is a green-panelled library** (R17/R18): olive damask above a forest-green wainscot, an arched window onto a paper skyline, two bookcases, a desk and a tufted armchair at the sides.
> - **Paper thickness is exaggerated further** (tissue 1.5 mm, paper 3 mm, card 6 mm, board 12 mm) because edges did not read at the camera distance.
> - **Grain is generated in code** rather than from ambientCG scans: tileable gradient noise, a shared texture, one bump/roughness clone per piece. (Plain value noise showed its lattice as a mosaic under the bump map, so it was replaced.)
> - **`postprocessing` is a direct dependency** (exact-pinned), because the R3F wrapper does not re-export `ToneMappingMode`.

Companion documents: `ART_DIRECTION.md` (**authoritative for the look**) · `PROJECT_AUDIT.md` · `REFERENCE_RESEARCH.md` · `ASSET_SOURCES.md` · `CLAUDE_TOOLS_AND_SKILLS.md`.

> **What changed in revision 2.** The first draft of this file assumed a realistic PBR theatre and a modelled 3D character. Your paper-cut directive replaced both. In this revision:
> - **Kept unchanged:** camera approach (D1), physics approach (D2), the ControlPose principle (D3), stage framing (D4), staged dependencies (D6), repo hygiene (D9), the bar → strings → solver causality.
> - **Rewritten:** content strategy (D5), backdrop (D7), tooling (D8), the M1 spec (§5), the M2 scope, the risk register and the open questions.
> - **New:** the paper rendering pipeline (D10), paper-puppet construction (D11) and the handcrafted cadence (D12).

---

## 1. Decisions needed from you

| # | Decision | My recommendation | Why |
|---|---|---|---|
| **D1** | Camera | **Perspective, narrow field of view (~20–30°), placed back, framed by a `CameraManager` that fits the proscenium.** Orthographic stays available behind a flag. | Keeps proportions near-constant across screens while preserving real depth, parallax between paper layers, string convergence and believable depth of field. The directive asks for "depth, perspective, parallax". |
| **D2** | Puppet physics | **Custom position-based (XPBD-style) solver** for the puppet and strings; **Rapier later (M6) for props only.** Confirm with a short spike at M3. | Rapier 0.21's ball-and-socket joint has no cone limits (verified in typings); strings and limits are simpler and more controllable in our own solver. Unchanged by the paper look: the paper pieces just follow the solver's bones. |
| **D3** | How animation drives the puppet | Animations author a **ControlPose** (bar transform + per-string pulls), never joint angles. Physics resolves the body. | The brief's bar → strings → puppet causality, and it ends "animation fighting physics". |
| **D4** | Stage framing and rig **(built as 3.0 × 2.05, see rev 4)** | A **tall proscenium with a visible overhead rig space** above the opening. *First proposal: ~1.7 × 1.5 near-square. As built: 3.0 W × 2.05 H, desktop first.* | The control bar and strings must be visible *and* the puppet must read clearly. Matches the toy-theatre references (R2, R5). The near-square shape was meant for portrait phones, which are now out of scope for the first pass. |
| **D5** | M1 content strategy **(rev 2)** | **Everything is cut, folded or layered paper, built in code from vector outlines**, with **clearly labelled procedural placeholder painting** until real art arrives. Paper/cardboard grain from CC0 scans. **No 3D prop models in the scene.** | The directive forbids "conventional realistic 3D models". Code can build shapes, folds, thickness, shadows and grain, but not charming painted art, so placeholders must be honest and swappable. |
| **D6** | Dependencies | **Staged install**; **no GSAP**; Rapier at M6, MediaPipe at M8. | "Do not install unnecessary dependencies." The paper pipeline needs nothing beyond `three` (`SVGLoader`, `ExtrudeGeometry`, `KTX2Loader` ship in its `examples/jsm`, to be confirmed after install). |
| **D7** | Backdrop construction | **Layered toy-theatre flats**: real planes at set depths, each a painted paper cut-out with visible edges, parallax and inter-layer shadows. | Now the *core* of the style (R4, R5, R6) rather than only a backdrop technique. |
| **D8** | Tooling **(rev 2)** | **Blender is optional** (baking or packing only). **Node scripts in `tools/`** slice layered SVGs into pieces, pack atlases and write the manifest. Blender MCP only if a concrete need appears. | There is no 3D character to model any more; the art pipeline is 2D. Scripts in the repo are reviewable. |
| **D9** | Repo hygiene | `git init`; `.gitignore` (`reference-repos/`, `references/`, `node_modules/`, `dist/`); Git LFS for raw art (`art-source/`) and large textures; leave `idea.txt` / `lesgo1.txt` where they are. | Unlicensed Peppy and the private reference images must never be committed; large binaries need LFS. |
| **D10** | **Paper rendering pipeline** *(new)* | **SVG outline → `Shape` → thin `ExtrudeGeometry`** (separate face and edge materials), **one shared paper material** (extends `MeshStandardMaterial` so lights and shadows still work) with painted colour, paper-grain detail, edge tint, backlit translucency and seeded imperfection. **Soft shadows between layers.** Painted textures live in **shared atlases**. | Gives true cut edges and thickness, exact shadows and no alpha-sorting problems. This is the single most important technical bet, so it gets its own spike (S0) before the set is built. |
| **D11** | **Paper puppet construction** *(new)* | A **hierarchy of rigid pieces** (no skinning), a **stacked head** with parallax and face-plate swapping for expressions, **brass-fastener joints**, **hinged skirt panels**, swappable **hand poses**, **layered cut-paper hair**. | Matches R9, R10 and R13 (faces are plates, gowns are panelled, joints are pins), and satisfies "must not look like a game character with paper textures". |
| **D12** | **Handcrafted cadence** *(new)* | A setting that quantises how often **paper pieces** update: **Smooth / Subtle ≈24 Hz (default, with slight timing irregularity) / Stop-motion ≈12 Hz.** Physics, input and camera stay smooth. `prefers-reduced-motion` forces Smooth. | The directive asks for "slightly stepped handcrafted movement"; GRUFF is physical stop-motion. A switch lets you tune the feel instead of guessing. |

And two **requests**: (a) the correct address of "Puppet – Pull the Strings" (`puppet.kamilolczyk.com` does not exist), and (b) **who produces the painted art** (faces, scenery, book spines). The second is now the project's critical path (`ART_DIRECTION.md` §6).

---

## 2. Proposed technology stack

| Layer | Choice | Notes |
|---|---|---|
| Build / language | Vite 8, TypeScript (strict), React 19 | If TypeScript 7 causes tooling friction, pin 5.x |
| 3D | three 0.187, R3F 9.8, drei 10.7 | Peer range `react >=19 <19.4` |
| Paper | `SVGLoader` + `ExtrudeGeometry` + a custom paper material | Inside `three`; no extra package |
| App state | Zustand | UI state only; **never per-frame data** |
| Post | `@react-three/postprocessing` | Light depth of field, vignette, bloom only on backlit paper and footlights |
| Physics | custom solver (M3); Rapier (M6) | See D2 |
| Hand tracking | MediaPipe Tasks Vision (M8) | Self-hosted model + WASM, pinned |
| Assets | SVG sources, KTX2/WebP texture atlases, JSON manifest | Optimised by Node scripts and `@gltf-transform/cli` |
| Tests | Playwright; Vitest for pure TS (solver, director, cadence) | |
| Not used | GSAP, Redux, a generic physics engine for the puppet, AI image or 3D generators | |

---

## 3. Source layout

Only the folders needed *now* are created at M1. Later folders appear with their milestone, so nothing is implemented prematurely.

```
src/
  main.tsx
  app/            shell, providers, error boundary, paper-styled loading screen   (M1)
  ui/             DOM overlay, paper-styled (minimal at M1; grows at M4/M7/M9)    (M1)
  state/          zustand stores: quality tier, cadence, UI, lighting master      (M1)
  engine/         fixed-step loop, clock, disposal registry, quality tiers        (M1)
  scene/          TheatreCanvas, SceneManager, typed scene configs                (M1)
  paper/          PaperPiece, PaperMaterial, SVG→shape→extrusion builders,
                  fold/pleat builder, fringe builder, layer/depth registry,
                  seeded imperfection                                             (M1)
  art/            painting sources: procedural placeholders now, authored
                  atlases later, behind one `PaintSource` interface               (M1)
  theatre/        TheatreStage, Proscenium, CurtainSystem, LibraryBackdrop,
                  Bookshelf, StageFurniture, Footlights, StageLighting,
                  CameraManager, Atmosphere                                       (M1)
  assets/         typed asset registry, loaders, manifest types                   (M1)
  puppet/         paper-piece hierarchy, head stack, face plates, expression,
                  hair, skirt panels, hands                                       (M2)
  rig/            mechanical rig data: joints, limits, masses, attach points,
                  control bar                                                     (M3)
  physics/        XPBD solver and constraints — pure TS                           (M3)
  strings/        string model + ribbon renderer                                  (M3)
  input/          pointer, keyboard                                               (M4)
  tracking/       hand tracking: features, filter, calibration, driver, camera    (M8, built)
  paper/bake.ts   merges still paper pieces, shares moving ones' materials        (M9)
  puppet/ismerie/ the textured librarian built from cut-out pictures, same joints   (rev 12)
  tests/          unit (node), browser (headless Chrome), budget; tools/test.mjs  (M9)
  interaction/    hit proxies, grab/drag logic                                    (M4)
  animation/      control-pose clips and blending; cadence quantiser              (M5)
  props/          paper-prop registry, Rapier world, holding and dragging         (M6, built)
  performance/    Director, script language, stagehand, sound, shows              (M7, built)
public/assets/    optimised atlases + manifest.json
art-source/       layered SVG / paint sources, kept under Git LFS
tools/            Node scripts: slice SVG, pack atlas, write manifest
docs/             these reports
```

**Dependency rules (enforced by lint):**
- `physics/`, `rig/`, `animation/`, `performance/`, `engine/` are **plain TypeScript** with no React; at most they use three's *math classes*, never scene objects.
- React/R3F components live in `theatre/`, `puppet/`, `strings/`, `scene/`, `paper/`.
- `state/` holds UI/session state only; per-frame values live in typed arrays/refs and are read inside `useFrame`.
- Data flows one way: **input / director / animation → ControlPose → bar → strings → solver → cadence quantiser → paper pieces → renderer.**

---

## 4. Runtime architecture (end state)

```
 Pointer / touch / keyboard / hand-tracking ─┐
 Performance Director (timeline, cues) ──────┼─► ControlPose { bar transform, per-string pull offsets }
 Animation clips (idle, wave, bow, walk …) ──┘                │
                                                              ▼
                                       Control bar (real-wood look; spring-follows the target)
                                                              │ anchors move
                                                              ▼
                                   String model (rest lengths, slack/taut, attach points)
                                                              │ constraints
                                                              ▼
                              Puppet solver — fixed 120 Hz XPBD, joint cones/hinges, masses
                                                              │ smooth pose
                                                              ▼
                       Cadence quantiser (D12): samples the pose at ~24 Hz (or 12 / every frame)
                                                              │ stepped pose
                                                              ▼
        Paper pieces: rigid parts follow bones · head stack parallax · face-plate swap ·
        hinged skirt panels · hair strips swaying as secondary motion ──► R3F renderer
        String ribbons (sag from slack; puppet-end follows the same cadence) ────────┘
```

Five brief separations map cleanly:
1. **Intended movement** → ControlPose producers (input, director, clips)
2. **Mechanical constraints** → `rig/` data + constraint set
3. **Physics response** → `physics/` solver
4. **Secondary movement** → solver damping, hair and skirt swing, expression energy
5. **Rendering** → `puppet/`, `strings/`, `theatre/`, `paper/`

The same `ControlPose` interface serves manual play, scripted performances and hand tracking, so there is **one** puppet implementation, as the brief requires.

**Open design point for S2:** under direct control, a stepped puppet may feel laggy even though the bar is smooth. The cadence trial in S2 will decide whether the quantiser relaxes during dragging.

---

## 5. M1 specification — the empty antique library theatre, in paper

*(This stands in for the missing "T001" spec.)* The composition target is **R2** (burgundy swag curtains, arched window, two bookshelves, desk, armchair, spot beams); the *construction* targets are **R4, R5 and R6** (layered cut paper, toy theatre, depth planes); the *lighting* target is **R1**.

### 5.1 In scope / out of scope
**In:** a paper-cut proscenium, folded-paper curtains and valance, stage floor, layered library backdrop, central window, two bookshelves, furniture and props, footlights, overhead rig *hardware* (static beam, pulleys, rails), lighting, atmosphere, camera, responsive rendering, quality tiers, **the paper material system**, and a minimal paper-styled loading and fallback screen.
**Out (per the brief):** librarian, puppet, strings, control bar, physics, animation controls, performance timeline.

### 5.2 Depth layers (from the directive)
Back wall · window · painted background scenery · bookshelves · furniture · (puppet) · foreground props · curtains · stage frame. M1 builds eight of these nine and leaves a clear space for the ninth. Each is a distinct layer or group of layers at its own depth, so parallax and occlusion are real.

### 5.3 Components

| Component | Responsibility |
|---|---|
| **TheatreCanvas** | R3F `Canvas` wrapper: renderer settings (dpr clamp, tone mapping, shadow type), error boundary, WebGL-failure fallback, context-loss/restore handling, quality-tier provider |
| **SceneManager** | Mounts a typed `SceneConfig`; preloads assets with progress; guarantees disposal on unmount |
| **PaperKit** (`paper/`) | `PaperPiece` (outline + thickness + paint + depth slot → mesh), `PaperMaterial` (shared; grain, edge tint, translucency, seeded wobble), fold and pleat builder, fringe builder, **layer/depth registry** that assigns z so pieces never fight |
| **PaintSource** (`art/`) | One interface for painted surfaces. M1 implementation: **procedural painters** (hand-wobbled flat colour, brush-like variation, printed patterns, seeded). Authored art swaps in later with no change to callers. **Every placeholder is flagged in the manifest.** |
| **TheatreStage** | Stacked-cardstock proscenium with gilt-paper ornament, floor, wings, flies, apron; exports `StageBounds` including the **clear centre zone** used later by camera, lighting and the puppet |
| **CurtainSystem** | Left/right **folded-paper curtains** (accordion pleats with crisp creases and a tonal paint ramp), valance with a cut scalloped edge and paper fringe, tie-backs; `openAmount` 0–1 set imperatively (no React re-render); subtle stepped sway |
| **LibraryBackdrop** | Layered flats at set depths: far painted wall, panelling, **arched window with backlit translucent paper** and a cooler moon glow, framed paintings, wall sconces |
| **Bookshelf** | Configurable (width, shelf count, seed): **cardboard carcass** built from layered planks, instanced **paper book spines** from a painted atlas with varied size, tone and wear, a few hero books |
| **StageFurniture** | Cardboard desk, chair and dressing props (lamp, globe, quill, papers) from the scene config, using the same `PropDefinition` type M6 will extend |
| **StageLighting** | Key spot, hemispheric/ambient fill, side rims, top wash, footlights, window light, desk practical; master dimmer; a named-cue interface stubbed for M7 |
| **CameraManager** | Fit-to-proscenium for any aspect, subtle parallax from pointer/gyro, reduced-motion fallback, named shots |
| *(extra)* **Atmosphere** | Soft light-cone shafts, dust motes, vignette, DOF, restrained bloom |

### 5.4 Proposed stage dimensions
Units are metres *at miniature scale*. **As built (rev 3)** the puppet is ~0.95 m tall. The authoritative numbers live in `src/theatre/stageConfig.ts`; this table records them.

| Item | As built | First proposal |
|---|---|---|
| Proscenium opening | **3.0 W × 2.05 H** | ~1.7 W × ~1.5 H |
| Painted set height | **1.5** (cornice at 1.425–1.5) | n/a |
| Stage depth (apron z = 0.3 to back wall z = −1.3) | **1.6** | ~1.2 |
| Clear centre zone | **1.2 W × 1.2 H**, free of dressing (shelves, desk and chair sit at x ≈ ±0.95) | ~1.0 W × ~1.1 H |
| Overhead rig space above the opening | **dark fly space with a beam, rail, two pulleys and rope** at y 1.56–1.81 | ~0.6 |
| Backdrop flats | sky (z −1.5), skyline ×3, back wall, shelves, furniture, curtains, valance, proscenium stack | 3–4 major layers |
| Stacked ornament within a layer | pieces offset by ~2–4 mm so edges and shadows read | same |
| Paper thicknesses (exaggerated so edges read) | tissue 1.5 mm · paper 3 mm · cardstock 6 mm · cardboard 12 mm | 0.3 / 0.6 / 1.5 / 3 mm |
| Camera | FOV 28°, fit box 4.0 W × (−0.32 … 2.6) H at the proscenium plane; near/far kept tight (`dist − 2.4` … `dist + 3.6`) | FOV ~24° |

*Back-of-envelope depth check, to be confirmed in S0:* with a 24-bit depth buffer, near = 3 and the stage at d ≈ 4, depth resolution is about d² / (near · 2²⁴) ≈ 0.0003 mm, comfortably finer than a 1 mm layer separation. So z-fighting should be avoidable without logarithmic depth, provided near/far stay tight.

### 5.5 Lighting and look *(proposed)*
- **Key:** warm tungsten spot (~2800–3200 K look), wide penumbra, shadow-casting; 2048 map on desktop, 1024 on mobile.
- **Fill:** very low, deep **aubergine-charcoal** (R1's cool shadows, desaturated), from an environment made of light-former panels in code. An HDRI is optional and low-intensity.
- **Rims/side:** two narrow desaturated spots so future strings catch a thread of light.
- **Footlights:** warm emissive paper-and-gilt lamps plus a small number of real lights (do not use a light per bulb).
- **Window and practicals:** backlit translucent paper with a cooler moon glow for warm/cool contrast; paper lanterns or sconces as small warm pools.
- **Shadows between layers:** the main depth cue. Real soft shadow maps from the key light, with tuned bias for thin geometry; where that is too costly, a baked or blurred **contact-shadow** fallback. **Decision in S0.**
- **Post:** subtle depth of field focused on the stage centre, vignette, bloom at a high threshold (backlit paper and footlights only). **No fog soup, no heavy glow, no filter that fights the handmade look.**
- **Tone mapping:** evaluate AgX vs a neutral/ACES curve against the warm key before fixing.

### 5.6 Materials *(proposed paper analogues of the brief's materials)*

| Brief material | Paper-cut rendering |
|---|---|
| Walnut | Walnut-brown painted cardstock with printed or painted grain; pale core on the cut edge |
| Brass / gold | **Gold-foil paper**: the one deliberately glossy material (low roughness, high metalness with a small environment reflection) |
| Burgundy velvet | **Folded painted burgundy paper**; pleats with crisp creases; gilt paper fringe |
| Leather | Glossy painted paper (compare R11's glossy lapels) |
| Plaster / painted wall | Painted watercolour-style paper with soft tonal variation |
| Window glass | Translucent backlit paper with a warm/cool glow |
| Cardboard furniture | Corrugated or smooth cardboard with a visible flute edge |

Rules: roughness high (~0.85–0.95) except foil; subtle grain and edge detail everywhere; seeded imperfection; **restraint**, as the directive says.

### 5.7 Mobile and quality tiers
| Tier | Behaviour |
|---|---|
| Low (phones, weak GPUs) | dpr cap 1.5, no DOF, far layers use baked contact shadows instead of shadow maps, 1024 shadow map and textures, fewer motes, simplified curtain geometry |
| Medium | dpr cap 2, light DOF |
| High | full effects |
Auto-selected by a runtime frame-time monitor plus device heuristics, user-overridable.

### 5.8 Acceptance criteria (M1)
**Visual**
- All fifteen composition items in the brief's §5 are present, in paper form; the centre is clear; **no puppet, strings, bar, physics or animation controls**.
- **It reads as physical paper:** at close zoom, cut edges show thickness and a pale core, surfaces show grain, and pleats are creased, not smooth.
- Moving the camera by a few degrees shows **parallax between at least eight distinct depth layers**, and layers cast soft shadows on each other.
- No flat-colour rectangle stands in for artwork; every procedural placeholder is **flagged in the manifest** and drawn with visible hand-made character.
- At 1440×900, 768×1024 and 390×844 the composition is deliberate (not just scaled), with the opening readable and the curtains and valance visible.
- **No reference image is used as a texture**, and nothing is traced from the references.

**Technical**
- `npm run build`, type-check and lint pass with zero warnings; no console errors in the browser.
- **No z-fighting at any supported viewport or at the extremes of the parallax range.**
- Mounting/unmounting the scene 10× returns `renderer.info.memory` (geometries/textures) to baseline.
- WebGL context loss and restore recovers without a reload; a WebGL-unavailable fallback is shown.
- No React re-render per frame (verified with a render counter).
- The number of distinct materials is small (a handful), with pieces sharing atlases.

**Performance** *(targets, to be measured on real hardware; headless test browsers use software rendering and are not representative)*
- ≥60 fps on a mid-range desktop GPU; ≥30 fps on a mid-range phone on the Low tier.
- First-load transfer and GPU texture memory within the budgets in `ASSET_SOURCES.md` §9.

**Accessibility**
- `prefers-reduced-motion` disables parallax, sway and stepped cadence; the canvas has an accessible name; any controls are keyboard-operable; nothing depends on hover.

**Tests (Playwright)**: loads clean; non-blank canvas pixels; screenshots at the three viewports; resize; context-loss simulation.

### 5.9 Work packages (order)
1. Scaffold, lint, strict TS, CI-style scripts, `git init` + ignores *(needs approval)*
2. `TheatreCanvas` baseline (renderer, tone mapping, fallback, context loss)
3. `CameraManager` + dummy bounds to test responsive fit
4. **S0 paper spike:** one extruded, painted piece with the shared paper material, stacked at several depths; judge edge look, grain, shadows, z precision and cost **with you** before building more
5. `StageLighting` + key-light tuning *(lighting is established early, because everything else is judged by it)*
6. `PaperKit` hardened from S0; `PaintSource` procedural placeholders
7. `TheatreStage` + proscenium + floor
8. `CurtainSystem` + valance
9. `LibraryBackdrop` flats + backlit window
10. `Bookshelf` ×2 with instanced paper books
11. `StageFurniture` and props
12. `Atmosphere` (motes, shafts, DOF, vignette)
13. Quality tiers, performance pass, disposal checks
14. Playwright suite, then a visual review with you

---

## 6. Roadmap M0 → M9

Sizes are *relative* effort (S/M/L/XL), not time estimates.

| Milestone | Scope | Exit criteria | Main risk | Size |
|---|---|---|---|---|
| **M0** Research & audit | These six reports | You approve D1–D12 and decide who makes the art | — | S *(this)* |
| **M1** Empty paper theatre | §5 above, starting with spike **S0** | §5.8 passes; you approve the look | Reaching "photographed paper miniature, not a Three.js sample" with procedural placeholders | **L** |
| **M2** Paper librarian | **Face-first spike (S1)** → head stack and face-plate swapping → hair layers → body pieces, joint discs, fasteners → hinged skirt → hand poses → assemble in the set, posable from a debug panel | Reads as a hand-built female paper marionette from the main camera; head turns show parallax; six expressions work; **no skinning** | **Highest risk:** the painted face and hair art, and the head turning past ±30° | **XL** |
| **M3** Mechanical rig (**built**) | Joint data, attach points, control bar, solver, string ribbons; **spike S2 (solver vs Rapier, plus a cadence trial)** first | Puppet hangs, swings, settles; limits hold; paper pieces never separate or expose gaps; frame-rate independent | Solver tuning; gaps between paper pieces under bending | **L** |
| **M4** Basic control (**built**) | Pointer, touch, keyboard; bar drag/tilt; string handles; paper-styled controls | Reliable on desktop and phone; no hover dependence | Touch gesture ergonomics | M |
| **M5** Animation + cadence (**built**) | Idle, head turn, wave, bow, walk, sit, reach as control poses; blending; **the cadence setting (D12)** | A walk reads as a *marionette* walk; the stepped feel is handcrafted, not laggy | Walk feel; cadence versus responsiveness | L |
| **M6** Interactive objects (**built**) | Paper-prop system, select/drag/place, grab/release; **Rapier for props** | Librarian can pick up and put down a book | Hand-prop coupling | L |
| **M7** Performances (**built**) | Director (sequential + parallel), lighting/sound cues, pause/resume/speed; the "Welcomes a Visitor" show | Same puppet runs scripted and manual | Authoring ergonomics | M |
| **M8** Hand tracking (**built; real-hand tuning pending**) | MediaPipe, calibration, pinch grab, hand→bar mapping | Optional; app unaffected without camera | Latency and jitter | M |
| **M9** Polish (**built**) | Visual refinement, paper-UI polish, responsive, optimisation, accessibility, test suite | Budgets and a11y criteria met | Scope creep | M |

**Spikes** (timeboxed, throw-away): **S0** the paper rendering pipeline (start of M1) · **S1** face-first librarian quality (start of M2) · **S2** custom solver vs Rapier, plus a cadence trial (start of M3) · **S3** phone performance baseline using the M1 scene.

**Where the paper UI lives.** Minimal paper-styled loading, fallback and control chrome at M1; interaction controls at M4; performance controls at M7; polish at M9. Fonts need a licence check first (`ASSET_SOURCES.md` §5).

---

## 7. Risk register

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | **Painted face and hair art falls short of "expensive handcrafted"** (the new top risk) | High | High | S1 spike; decide the art route early (`ASSET_SOURCES.md` §6); commission a face sheet if code-painted faces fail; do not build the body until the face passes |
| R2 | **Procedural placeholders read as "programmer art"** and make the set look generic | Medium–High | High | Lighting and shadows first; real paper grain; hand-wobble and edge imperfection; flag and replace placeholders in priority order; review early with you |
| R3 | **Inter-layer shadows on thin geometry misbehave** (acne, peter-panning, cost) | Medium | High | S0 spike; tuned bias, contact-shadow fallback, bake static layers; per-tier shadow policy |
| R4 | **Texture memory** from many painted layers exceeds mobile limits | Medium | High | Shared atlases, KTX2, per-tier texture size, budget in MB not triangles (`ASSET_SOURCES.md` §9); S3 baseline |
| R5 | **Z-fighting or flicker between stacked layers** | Low–Medium | Medium | Layer registry assigns depth; tight near/far; confirmed by the depth calculation and S0 |
| R6 | **Head turns break the paper illusion** past about ±30°, or pieces gap during bending | Medium | High | Stacked head with face-plate swap; overlapping joint discs and brass fasteners; test extreme poses in M2/M3 |
| R7 | **Stepped motion feels laggy or annoying** | Medium | Medium | Three modes, subtle default, relax while dragging, reduced-motion override; S2 trial |
| R8 | String aliasing/shimmer on low-density screens | Medium | Medium | Ribbon width floor, alpha edge, MSAA, tested at several DPRs |
| R9 | Mobile performance (shadows, DOF, WASM) | Medium | High | Quality tiers; S3 baseline; instancing; compressed textures |
| R10 | Walk and sit look unnatural | Medium | Medium | Author as bar/knee-string moves; hinged skirt hides legs; tune masses; allow iteration time |
| R11 | **Resembling GRUFF or another creator's work too closely** | Low | High | Technique only; our own character, costume and set designs; never trace or embed references (`ART_DIRECTION.md` §8) |
| R12 | Toolchain surprises (TS 7, Vite 8) | Low–Med | Low | Pin versions; fall back to TS 5.x |
| R13 | Licence mistakes (fonts, scans, fills) | Low | High | Manifest per asset; no unlicensed code (Peppy is study-only); verify each font's licence file |
| R14 | Unverified reference ("Pull the Strings") shaped assumptions | — | Low | Not relied upon; awaiting a working link |

---

## 8. Open questions for you

> **Approved:** all of D1–D12 with my recommended answers (rev 4).
> **Answered so far:** 1 (**I make the art, in code**) · 2 (**R9's family, deliberately different**; also see R19) · 4 (**Subtle, ~24 Hz**) · 5 and 7 (**dropped**) · 8 (**desktop only first**) · 10 (**no downloads, grain is procedural**).
> **Still open:** 3, 6, 9 (now moot for the first pass), 12–15. (11, the staged install and `git init`, is approved; nothing is committed.)

**Art (these gate the schedule)**
1. **Who makes the painted art** (faces, hair, scenery, book spines): you, an illustrator, or me with procedural placeholders you review? (`ASSET_SOURCES.md` §6)
2. **Which one reference image is closest to the librarian's face style you want?** I suspect R13 or R7, but I don't want to guess.
3. **Do you want to physically cut, paint or scan real paper** for textures or pieces? It would be the most authentic input possible.
4. **Cadence default:** Subtle (~24 Hz) as proposed, or a stronger stop-motion feel (~12 Hz)?
5. **Links to the two named videos** ("How Paper Puppets TALK", "Making detailed paper faces"), or a short recording.

**Decisions**
6. **D1–D12:** approve, or tell me which to change.
7. **The correct "Puppet – Pull the Strings" URL** (or a description of what you liked).
8. **Minimum target devices** (for example "iPhone 12 and mid-range Android", or "desktop only first")? This calibrates the budgets.
9. **Portrait phones:** keep the whole near-square proscenium visible (smaller stage), or crop the side pillars for a larger stage? I recommend keeping the whole opening.

**Practical**
10. **Approve the starter CC0 download set:** ambientCG paper and cardboard materials only (about six sets at 1K, a few MB each), each logged in the manifest.
11. **Approve the staged dependency install** for M1 (`CLAUDE_TOOLS_AND_SKILLS.md` §1), plus `git init`.
12. **Blender:** it is now optional. Install it anyway, or skip? Skip the Blender MCP unless a need appears?
13. **Skills:** copy the ~20 "core" skills into this project's `.claude/skills/` and ignore the game-specific ones, or leave the 45 global ones as they are?
14. **Audio** for M7: procedural/synth, recorded CC0, or none?
15. **Rename** the reference images to descriptive names (R1–R13), or leave them as they are?
