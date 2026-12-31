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

- **Explore the mixer** starts the 3D entrance. The greeting, copy and button appear over about 3.4 seconds. Reduced motion skips both animations.
- **Press a pad** to explore Salesforce, Early Work, Side Projects or Personal Interests. Use the chapter arrows or the left and right keys to move within a story. Escape returns to the mixer.
- **Drag the case** to rotate the mixer. Release to let it settle.
- **Sound** lets you play a quiet three-second test tone or load up to four local audio files. Playback starts on request. The files stay in memory on your device.
- **Drag the fader** for volume. Fully down mutes the channel. The colored knob pans left and right. The dark knob controls the low-pass filter. Drag up or right to increase, or use the arrow keys on a focused control. Double-click a control for full volume, center pan or an open filter.
- **Level meters** measure each channel after its fader. Playing and adjusting audio leaves the selected chapter alone.

## Edit the site

| File                                           | What it controls                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| [src/portfolio.js](src/portfolio.js)           | Intro, channel titles and story chapters                                        |
| [src/main.jsx](src/main.jsx)                   | Screen flow, chapter controls, illustrative Salesforce example and sound dialog |
| [src/styles.css](src/styles.css)               | Layout, typography, color and transitions                                       |
| [src/mixer/scene.js](src/mixer/scene.js)       | Pointer and keyboard controls, animation timing                                 |
| [src/mixer/math.js](src/mixer/math.js)         | Responsive camera positions and control alignment                               |
| [src/mixer/hardware.js](src/mixer/hardware.js) | Three.js hardware, materials and lighting                                       |
| [src/mixer/fallback.js](src/mixer/fallback.js) | Canvas drawing for devices without WebGL 2                                      |
| [src/mixer/audio.js](src/mixer/audio.js)       | Signal routing, local playback, volume, pan and filter                          |
| [src/mixer/display.js](src/mixer/display.js)   | Mixer readout and level bars                                                    |

Each chapter in `stories` is an array containing a short navigation label, a headline and a paragraph. The active-user numbers are fictional examples. Keep any new work descriptions suitable for a public audience.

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
