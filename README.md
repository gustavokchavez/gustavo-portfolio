# Gustavo Chavez · GC-18

A three-channel portfolio with a playable four-channel audio mixer. Built with React, Vite, Three.js and Web Audio.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run music
npm run dev
```

Open the local URL printed by Vite. Changes show up as you edit. Run `npm run music` once per checkout to download and verify the four starter tracks for local development. The controls and local files work without an internet connection.

## Try it

- **See my work** opens the three portfolio pads. **Play the mixer** goes directly to the four-channel audio controls. Playback starts when you choose a channel. A reduced-motion preference skips the intro animation and section transitions.
- The portfolio mixer tilts gently until you grab it. Drag the case slowly to position it, or flick and release to let it spin. Grab it again to stop it. **Rotate** makes the entire surface draggable, including the faders. Reduced motion keeps rotation manual. **Re-center** or the R key restores the front view.
- The three pads open **Work** (blue), **Projects** (orange) and **Interests** (green). Hover over a knob or fader, focus it with the keyboard or tap it to see its fixed value on the display. The faders represent each channel’s influence. Drag the work timeline between roles, explore the GC-18 build notes or spin the jogwheel to explore DJing, Soccer, Running and Texas Athletics. Flick the wheel to coast, grab it to stop, or pick an interest to jump there. Arrow keys move between entries. Escape goes back.
- Choose **Try the mixer with real music** below the portfolio to switch to audio. Tap a track name or a numbered pad. Each starter loop joins the same 127 BPM mix. Use the upload icon to replace a track with a local file, then the return arrow to restore the preset. Local files stay on your device and play at their native tempo.
- In the playable mixer, all knobs start at noon. Colored knobs pan the sound. The smaller filter knobs cut highs to the left and bass to the right. The faders set volume down to true mute, and the meters show the resulting level. Double-click for center pan, an open filter or full volume.
- Drag the Echo, Room and Drive knobs on the right side of the mixer up or right to add effects. Drag back, use the arrow keys, or double-click a knob to reset it. **Reset FX** returns all three to zero.
- **Pause all** stays visible while you browse the portfolio with music playing. **Reset mix** stops and rewinds the tracks and restores the default knobs, faders and effects, keeping your loaded files.
- On supported browsers, pressing Play requests a media playback audio session. The browser and device determine how silent mode affects audio. The mixer restores the previous session type once playback stops.

## Music

The four instrumentals below are dedicated to the public domain by WebSpread OS under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [publisher’s manifest](https://wsos.app/media/music/LICENSES.json) lists authorship, licensing, loop points, byte counts and SHA-256 checksums.

| Pad | Track                                                               | Original tempo |
| --- | ------------------------------------------------------------------- | -------------- |
| 01  | [Warehouse Semaphore](https://wsos.app/music/warehouse-semaphore)   | 125 BPM        |
| 02  | [Gravel Groove Engine](https://wsos.app/music/gravel-groove-engine) | 124 BPM        |
| 03  | [Bolt Cutter Bounce](https://wsos.app/music/bolt-cutter-bounce)     | 126 BPM        |
| 04  | [Rubber Floor](https://wsos.app/music/rubber-floor)                 | 127 BPM        |

The [deployment step](scripts/prepare-music.mjs) checks the downloaded M4A files against [pinned metadata](src/mixer/library.js) before serving them from the same site. A missing or changed recording fails the deployment. Playback uses each file’s 32-bar loop and a shared Web Audio clock. The speed adjustment also changes pitch slightly. The browser warms the compressed files once the mixer is ready and decodes tracks individually on demand.

## Edit the site

| File                                                                    | What it controls                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------- |
| [src/portfolio.js](src/portfolio.js)                                    | Intro, career information, GC-18 and interests |
| [src/main.jsx](src/main.jsx)                                            | Screen flow and audio controls                    |
| [src/components/Stories.jsx](src/components/Stories.jsx)                | Work timeline, GC-18 notes and jogwheel       |
| [src/styles.css](src/styles.css) and [src/stories.css](src/stories.css) | Typography, layouts and transitions               |
| [src/mixer/scene.js](src/mixer/scene.js)                                | Pointer and keyboard controls, spin and animation |
| [src/mixer/math.js](src/mixer/math.js)                                  | Responsive projection and control alignment       |
| [src/mixer/hardware.js](src/mixer/hardware.js)                          | Three.js hardware, materials and lighting         |
| [src/mixer/fallback.js](src/mixer/fallback.js)                          | Canvas drawing for devices without WebGL 2        |
| [src/mixer/audio.js](src/mixer/audio.js)                                | Local playback, volume, pan, filter and effects   |
| [src/mixer/display.js](src/mixer/display.js)                            | Mixer readout and level bars                      |

The work waveform is a visual timeline. Its cue lengths give the current role more space. The Salesforce cue covers the data product lifecycle, observability, AI readiness and semantic evaluation. The jogwheel display and cue stripe match the selected interest’s color. All four descriptions and both profile links stay visible.

To add a photo, place a web-ready image in `public/photos/` and add an entry such as `{ src: "/photos/game-day.jpg", alt: "Longhorns taking the field at DKR" }` to the relevant `photos` array in [src/portfolio.js](src/portfolio.js). Use the optional `thumb` field for a smaller preview and `album` on the interest for the gallery title. The list shows up to four photos per interest, or one cover on small screens. Set `focus` to a percentage to adjust the vertical framing of a thumbnail. Tap one to see the whole set, swipe or use the arrow keys to browse, and press Escape to return. Empty albums stay hidden. The galleries use WebP copies with camera metadata removed. Keep the originals outside this public repository.

## Verify changes

```sh
npm run check
npm run preview
```

The check runs the math, audio-routing, responsive layout and simulated interaction tests, then builds the static site into `dist/`. The preview serves that production build locally. Also try the interface on a phone and check actual audio playback before releasing changes.

## Deploy on Vercel

Import [gustavokchavez/gustavo-portfolio](https://github.com/gustavokchavez/gustavo-portfolio) in [Vercel](https://vercel.com/new). Choose the Vite preset, keep the repository root, keep the build command in `vercel.json` and serve `dist`. Node.js 24 is specified in `package.json`. No server, database, secrets or domain purchase are required.

With Git integration enabled, use a branch for a preview and merge into `main` for production. You can add a custom domain under project settings later.

## Credits

The animated greeting and headings use [BlurText from React Bits](https://reactbits.dev/text-animations/blur-text). Its [license](public/react-bits-license.txt) ships with the site.

The fonts are [Familjen Grotesk](https://fontsource.org/fonts/familjen-grotesk) and [Fragment Mono](https://fontsource.org/fonts/fragment-mono), bundled locally via Fontsource. The company marks in the timeline identify past and current employers. They come from [Giant Spoon](https://www.giantspoon.com/images/favicon.svg), [Kyndryl](https://www.kyndryl.com/etc.clientlibs/kyndrylprogram/clientlibs/clientlib-site/resources/images/logo-kyndryl-red.svg), [Salesforce](https://wp.sfdcdigital.com/en-us/wp-content/uploads/sites/4/2024/11/logo-salesforce.svg?w=1024) and [GSD&M](https://www.gsdm.com/wp-content/uploads/2023/10/GSDM.svg).
