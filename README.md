# Theaters of 1942–1944

**Live playable demo:** [https://theaters-1942-1944.pages.dev](https://theaters-1942-1944.pages.dev) · **Remix prompts:** [PROMPTS.md](./PROMPTS.md)

![Theaters of 1942–1944 — Dive over Midway](./public/social-card.png)

An interactive 3D WWII historical battle diorama for the browser. Follow the director, freeze a moment and move among the models, or pick a vehicle to read its field card. The exhibit opens directly into Omaha Beach without an account, backend, audio download or remote asset service.

| Theater | Look for |
| --- | --- |
| Omaha Beach · June 6, 1944 | The landing ramps lower into the surf. At 0:26 the camera turns back toward the soldiers leaving the boats. |
| Bastogne · December 22, 1944 | Follow the Sherman through a frozen crossroads. At 0:52 look up for cargo canopies. |
| Midway · June 4, 1942 | Watch the approach from astern, then inspect the island and deck during the strike. |

Each 90-second sequence is a stylized composite. Times on the HUD identify the opening scene in local historical time. Placement, weather, formations and scale are illustrative. The Bastogne sequence compresses several days, including resupply and relief. The four phase names describe the camera sequence, not a formal military chronology.

## Run locally

Use Node.js 22.12 or later, npm and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To check the production build, run the following commands.

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

The static site is in `dist/`. Serve this directory over HTTP. Asset URLs are relative, including when hosted under a subdirectory.

## Controls

| Action | Input |
| --- | --- |
| Switch theater | 1, 2, 3 or the header tabs |
| Play or pause | Space or the circular button. Space on a focused control activates that control |
| Seek | Drag the timeline to pause at a particular frame |
| Change speed | Cycle 1×, 2× and 0.5× at bottom right |
| Director / free orbit | C or camera buttons |
| Orbit / zoom / pan | Drag, wheel, right drag, or touch drag and two-finger gestures |
| Move / change altitude | WASD or arrows / Q and E |
| Return to the current director shot | R |
| Inspect | Tap a model or open Inspect units. Selecting a supply canopy before the drop seeks to the drop. |
| Stereo sound | Enable Stereo Sound or M, then adjust the volume slider |
| Ride | Press Ride repeatedly or use the seat name to cycle three mounts. Drag to look around |
| Call strike | F or the crosshair, then select a position. F or Escape cancels |
| Save a photo | Camera icon downloads the clean 3D view as a PNG |
| Graphics | HD / Lite toggles bloom, shadow resolution and particle density |
| Cinema mode | H or the crossed eye. Tap the scene, press H or Escape to return. |

Each timeline advances to the next theater at the end. A strike uses its own live clock even during pause. Seeking or switching theaters clears live effects. Early canopy inspection advances to the visible drop. The bomb camera starts in a release window.

Link to a scene with `?scene=midway&t=55&cam=cockpit`. Use the scene and camera values below. Omit the camera for Director or use `free` for orbit.

| Scene | Ride cameras |
| --- | --- |
| `omaha` | `rifleman`, `commander`, `fighter` |
| `bastogne` | `foxhole`, `turret`, `canopy` |
| `midway` | `cockpit`, `bomb`, `bridge` |

Playback starts paused when reduced motion is requested. Audio requires a deliberate activation. The continuous synthesized ambience runs independently of the visual timeline. Pausing stops new timeline cues. Hiding the tab suspends the audio context. Muting silences all layers. If WebGL recovers after context loss, the exhibit reopens paused at the same instant and camera, with live strikes cleared. Enable sound again to resume audio.

## Screenshots

After building, run `npx playwright install chromium` and `npm run capture`. Alternatively set `CHROMIUM_PATH` to an existing Chromium executable. The script starts a temporary loopback server, uses the SwiftShader software renderer, checks controls, layout and browser errors, then closes Chromium and the server.

The Midway capture exports a 1200 × 630 social card to `public/social-card.png` using ImageMagick 7 (`magick`) for palette compression. Rebuild after changing the card. The Open Graph and Twitter image tags point to the published card.

All other generated screenshots stay outside version control. Find `omaha-desktop.png`, `omaha-closeup.png` and `omaha-mobile.png` in `captures/`, plus the same three views with `bastogne` and `midway` prefixes, and `cinema-mode.png` for an unobstructed carrier view. The full run includes five unit portraits and three rides per theater, phase and finale views, strikes, inspector layouts and a `report.json` with draw counts and verification results. Set `CAPTURE_SCENE` to a scene slug to split the software-rendering run. Use `npm run capture -- my-directory` to choose another output directory.

## How it works

- `src/story.ts` contains the archive cards, captions, timing functions and camera rails. Each world samples the same clock, including when seeking backward.
- `src/sculpt.ts` builds lofts, turned profiles and beveled plates. `src/kit.ts` batches rigid parts and instances joints while retaining individual pick targets. `src/textures.ts` generates and caches aligned albedo, normal and roughness maps.
- `src/models.ts`, `aircraft.ts` and `naval.ts` build the people and vehicles. `terrain.ts`, `height.ts` and `landmarks.ts` shape the landscape. `land.ts` and `pacific.ts` stage the action.
- `src/environment.ts` shades the cloud layers, waves, foam and moving wakes. `src/air.ts` animates smoke, flak, spray and snow. `src/graphics.ts` filters sky reflections and manages shot-fitted shadows, depth-based contact shading, HDR bloom and filmic tone mapping. Lite skips the full-screen effects and reduces shadow and particle load.
- `src/views.ts` resolves mounted views and tests inspector sight lines. `src/strike.ts` contains live effects and `src/events.ts` shares visual cue timing with the stereo mix.
- `src/main.ts` joins Three.js, OrbitControls and the HTML interface. `src/audio.ts` builds the Web Audio graph from oscillators, filtered noise, gain envelopes and stereo panners.
- `tests/story.test.ts` exercises scene transforms, repeatability, camera limits, model cards, playback, switching and mobile framing. `tests/lifecycle.test.ts` checks audio headroom, voice cleanup and WebGL shutdown. `tests/revision.test.ts` checks the finales, tank clearance, inspector visibility, live strikes and draw budget. `tests/visuals.test.ts` covers material fields, model geometry, ramp and terrain contact, wake alignment, sight lines and the budget with six active strikes. Playwright checks the built site for shader errors, resource growth across repeated scene switches and WebGL recovery. A separate in-memory browser probe samples squad and vehicle clearance at 60 Hz.

See [PROMPTS.md](PROMPTS.md) for the remix brief. The project code and generated artwork are provided under the [MIT license](LICENSE). Library dependencies retain their own licenses.
