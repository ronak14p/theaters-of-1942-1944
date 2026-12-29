# Theaters of 1942–1944 · Astra 6.3 remix prompts

This is a condensed, implementation-oriented reconstruction of the creative brief and iteration steps. Use the prompts in sequence in one TypeScript workspace. Keep each scene editable in code.

## 1. Direct the exhibit

Build a browser-playable Three.js, TypeScript and Vite exhibit called Theaters of 1942–1944. Imagine a tabletop military museum viewed through a moving camera. Begin immediately in the scene. Use only original procedural geometry, custom shaders, generated textures, Web Audio and system fonts. No asset downloads, login, external services or recorded soundtrack. Keep the subject historical and non-graphic.

Use one seeded scene builder per theater, local-space geometry batches for fixed parts and independent joints for animation. Sample every animation from an absolute 0–90 second clock. Give each theater four 22.5-second camera rails with eased changes and concise captions for Approach, First contact, Turning point and Breakthrough. Reserve the upper and lower edges for the interface.

## 2. Model the three theaters

- Omaha Beach, June 6, 1944, 06:30. Warm backlit surf, whitecaps, dark wet sand, dunes, rocky bluffs, concrete casemates and trench works. Show Higgins boats lowering ramps, articulated helmeted infantry with packs and rifles, steel hedgehogs, Belgian gates, shell craters, amphibious Shermans, passing fighters, tracers and water geysers. Turn the camera toward the disembarking soldiers in the second shot.
- Bastogne, December 22, 1944, twilight. Blue snow, layered pines, a frozen crossroads, stone ruins, foxholes, moving searchlights and windblown snow. Contrast the ridge with a burning wreck, embers and warm cannon flashes. Pose winter infantry around a Sherman, Panther and half-track. Show a transport and illuminated supply parachutes later in the compressed chronology. Label subsequent days explicitly.
- Midway, June 4, 1942, 10:22. A bright ocean, moving cloud field and long wakes. Build carriers with flight deck markings, islands, masts, parked aircraft, anti-aircraft batteries and escorts. Animate banking SBDs, flak bursts, bomb releases, near misses and carrier-local impact fires. Keep the scale legible from above.

## 3. Make it explorable

Design a restrained slate and brass archive HUD with a winged star mark, numbered theater tabs, large serif place name, monospaced date and a four-part timeline. Support mouse orbit, pinch, keyboard flight, point picking and five selectable field cards per scene. Add play, pause, three playback speeds, a cinema toggle and a one-gesture stereo sound button. Respect reduced motion and provide a WebGL fallback. Compose separate framing for portrait screens.

Synthesize a slow original harmonic pad with filtered oscillators. Layer procedural surf, wind, engines, cannon and flak cues with stereo panning, Doppler changes, mute and gain controls.

## 4. Review and iterate

Run Vitest checks for timeline repeatability and finite transforms across all scenes, camera bounds, unit coverage, theater switching and audio teardown. Build a relative-path static site. Use Playwright and SwiftShader to inspect desktop, portrait, close-up and cinema frames. Correct obstructions by adjusting the rail and the timing of the subject together. Check stars, tread detail, the shoreline, sight lines, text contrast and horizontal overflow. Rebuild and repeat the captures.

## 5. Refine atmospheric depth and playback

Shape the smoke columns using seeded, feathered density maps, wind drift and warm upper edges. Replace solid flak with translucent charcoal layers around a brief ignition flash. Blend the surf into the sloping beach with a shallow-water transparency ramp, lace-like foam and low mist. Keep the armor clear of the boats. Reframe Bastogne for the foxhole and gun barrel in portrait. Stage the dive-bombers in staggered rows below the navigation, sample earlier wingtip positions for vapor trails, and tame Pacific sky and water highlights.

Leave headroom at full volume with a soft-knee master compressor. Disconnect finished voices and release shared graphics resources on context loss. Test rendering shutdown and the opening camera positions as well as individual frames.

## 6. Third pass for lighting, motion and interaction

Unify sky, shadows and reflections with the same solar vector. Light weathered cloth, painted metal and wet hulls using a filtered sky environment. Preserve HDR values through the bloom stage, then apply a filmic transfer once. Draw smoke with wind-driven, noise-textured quads. Erode flame edges with animated noise.

Instance articulated joints across four infantry roles. Fit boots to each stride and route squads around the animated Sherman lanes. Let them climb two grassy draws. Animate the tracks, wheels, recoil, landing screens and plane markings. Fold each supply canopy on landing, bring three relief tanks along the road and show three burning carriers from the final rail.

Offer three mounted cameras per scene. Preserve selection as a moving subject is orbited. Test eight sight lines and raise the camera if all are blocked. Add a six-slot effects pool and a live clock for interactive strikes. Let the viewer aim at terrain, ships and vehicles, keeping infantry out of the target list. Clear the pool on every seek. Derive sound from the same cue phases as light and animate the mix in camera space.

Capture every phase, a ride, a paused salvo and portrait playback. Check focused controls with the keyboard, hardware-independent draw counts, direct links, image downloads and graphics teardown.

## 7. Sculpt and light the three theaters

Build flared hulls, recessed hangars, a rigged bridge, airfoil wings, framed canopies, cast turrets, working bogies and ribbed ramps from lofts, turned profiles and beveled plates. Bake rigid pieces together and instance the moving joints. Generate matching base color, normal and roughness maps from the same seeded fields. Keep the scuffs, seams and markings legible at inspection distance. Turn the squads into each bend, solve the knees and plant each boot on the visible ground.

Light each sky and its reflections together. Displace the ocean with intersecting Gerstner waves, attach foam to each hull, and soften the beach break. Stage flak, spray, wind-driven smoke, embers and snow against the horizon. Inspect every unit and ride, then check both camera formats, squad spacing, shader compilation, resource reuse and recovery after context loss.

### Tuning guide

| Change | Source | Starting value |
| --- | --- | --- |
| Solar elevation and atmospheric falloff | `src/environment.ts` in `palettes` | Omaha direction −0.81, 0.292, −1 before normalization |
| Exposure, bloom strength, radius and threshold | `src/graphics.ts` in `pipeline` | 1.10 / 1.07 / 0.94 per theater, then 0.235, 0.36, 1.14 |
| Shadow budget | `src/graphics.ts` in `configure` | 2048 square, 1024 in Lite |
| Infantry clearance and armor lanes | `src/models.ts` in `craft` and `src/height.ts` | Allow 3.075 m plus file spacing beside each Sherman path |
| Camera staging | `src/story.ts` in `rails` | Four shots of 22.5 seconds each |
| Live effects | `src/strike.ts` in `Strikes` | Six slots, 1.08 s first shell, 2.4 s dive |
| Stereo distance delay | `src/audio.ts` in `impact` | Distance divided by 343 m/s |

### One-prompt remix

> Add a new theater set at [place] in [year] with [weather], [signature vehicle] and [key historical change]. Design a non-graphic 90-second composite using only the existing procedural kit, seeded randomness and original Web Audio. Register the builder in world.ts, add captions, five unit cards and four camera rails in story.ts, then extend the theater selectors, theme arrays, audio layers, scene links and keyboard cycling. Give it three ride seats, a terrain height function, a visible final change, cues shared by sound and motion, and a safe strike surface. Test non-sequential seeking, every inspector bearing, all four phases, and desktop and portrait rendering. Document your historical simplifications.
