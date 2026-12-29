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
