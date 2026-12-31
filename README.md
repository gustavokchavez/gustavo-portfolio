# Gustavo Chavez · GC–04

A personal portfolio you can play like a four-channel mixer. Built with React, Vite, Three.js and Web Audio.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Changes show up as you edit.

## Try it

- **Explore the mixer** opens a four-channel console. A reduced-motion preference skips the intro animation and section transitions.
- Drag the case in either direction for a full turn. **Rotate** makes the entire surface draggable, including the faders. **Re-center** or the R key restores the front view.
- The three wide pads open **Work**, **Side Projects** and **Interests**. Drag the work timeline between roles, tap the project sampler or spin the record. Arrow keys move between entries. Escape goes back.
- In **Mix + FX**, the pads become four play/pause buttons. Load your own recordings, or use a quiet three-second test tone. The files stay in the browser, loop while playing and are released when you leave the mixer. There are no bundled songs.
- The colored knobs handle pan. The smaller knobs control low-pass filters. Faders set volume and go to true mute. Double-click for center pan, an open filter or full volume. The meters measure post-fader levels. The effects panel blends in delay, room reverb and saturation in parallel with the dry mix.

## Edit the site

| File                                                                    | What it controls                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------- |
| [src/portfolio.js](src/portfolio.js)                                    | Intro, career information, projects and interests |
| [src/main.jsx](src/main.jsx)                                            | Screen flow and audio controls                    |
| [src/components/Stories.jsx](src/components/Stories.jsx)                | Work timeline, project sampler and jogwheel       |
| [src/styles.css](src/styles.css) and [src/stories.css](src/stories.css) | Typography, layouts and transitions               |
| [src/mixer/scene.js](src/mixer/scene.js)                                | Pointer and keyboard controls, spin and animation |
| [src/mixer/math.js](src/mixer/math.js)                                  | Responsive projection and control alignment       |
| [src/mixer/hardware.js](src/mixer/hardware.js)                          | Three.js hardware, materials and lighting         |
| [src/mixer/fallback.js](src/mixer/fallback.js)                          | Canvas drawing for devices without WebGL 2        |
| [src/mixer/audio.js](src/mixer/audio.js)                                | Local playback, volume, pan, filter and effects   |
| [src/mixer/display.js](src/mixer/display.js)                            | Mixer readout and level bars                      |

The work waveform is a visual timeline. Its cue lengths give the current role more space. The active-user example uses fictional numbers.

## Verify changes

```sh
npm run check
npm run preview
```

The check runs the math, audio-routing, responsive layout and simulated interaction tests, then builds the static site into `dist/`. The preview serves that production build locally. Also try the interface on a phone and check actual audio playback before releasing changes.

## Deploy on Vercel

Import [gustavokchavez/gustavo-portfolio](https://github.com/gustavokchavez/gustavo-portfolio) in [Vercel](https://vercel.com/new). Choose the Vite preset, keep the repository root, use `npm run build` and serve `dist`. Node.js 24 is specified in `package.json`. No server, database, secrets or domain purchase are required.

With Git integration enabled, use a branch for a preview and merge into `main` for production. You can add a custom domain under project settings later.

## Credits

The animated greeting and headings use [BlurText from React Bits](https://reactbits.dev/text-animations/blur-text). Its [license](public/react-bits-license.txt) ships with the site.

The fonts are [Familjen Grotesk](https://fontsource.org/fonts/familjen-grotesk) and [Fragment Mono](https://fontsource.org/fonts/fragment-mono), bundled locally via Fontsource. The company marks in the timeline identify past and current employers. They come from [Giant Spoon](https://www.giantspoon.com/images/favicon.svg), [Kyndryl](https://www.kyndryl.com/etc.clientlibs/kyndrylprogram/clientlibs/clientlib-site/resources/images/logo-kyndryl-red.svg), [Salesforce](https://wp.sfdcdigital.com/en-us/wp-content/uploads/sites/4/2024/11/logo-salesforce.svg?w=1024) and [GSD&M](https://www.gsdm.com/wp-content/uploads/2023/10/GSDM.svg).
