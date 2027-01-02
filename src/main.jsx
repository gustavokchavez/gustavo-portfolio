import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import BlurText from "./components/BlurText.jsx";
import { intro, headings } from "./portfolio.js";
import { bpm, records, sourceLink } from "./mixer/library.js";
import { MixerAudio } from "./mixer/audio.js";
import { mountScene } from "./mixer/scene.js";
import { two, graphite } from "./mixer/math.js";
import "@fontsource-variable/familjen-grotesk/wght.css";
import "@fontsource/fragment-mono/latin-400.css";
import { Work, Projects, Interests } from "./components/Stories.jsx";
import "./styles.css";
import "./stories.css";

function Greeting({ enter }) {
  const reduce = useReducedMotion();
  return (
    <section className="greeting">
      <div role="heading" aria-level="1" className="hello">
        <div className="phrase">
          {reduce ? (
            intro.heading
          ) : (
            <BlurText
              text={intro.heading}
              trigger="load"
              animateBy="letters"
              delay={39}
              blur={12}
              distance={32}
              stepDuration={0.3}
            />
          )}
        </div>
        <i aria-hidden="true" />
      </div>
      <p className="intro-copy">
        {intro.lines[0]}
        <br />
        {intro.lines[1]}
      </p>
      <div className="paths">
        <button className="enter work-path" onClick={() => enter("work")}>
          See my work <span aria-hidden="true">→</span>
        </button>
        <button className="enter play-path" onClick={() => enter("play")}>
          <svg
            aria-hidden="true"
            width="15"
            height="16"
            viewBox="0 0 15 16"
            fill="currentColor"
          >
            <path d="M2 1.8a1 1 0 0 1 1.5-.87l10.3 6.2a1 1 0 0 1 0 1.74l-10.3 6.2A1 1 0 0 1 2 14.2z" />
          </svg>
          Play the mixer
        </button>
      </div>
    </section>
  );
}

function Performance({ audio, update, play, reset }) {
  const demos = audio.files.filter((f) => f?.id);
  return (
    <aside className="tracks" aria-label="Audio channels">
      <div className="legend">
        <span>{demos.length ? "Tech house" : "Local audio"}</span>
        {demos.length > 0 && <span className="tempo">{bpm} BPM · SYNC</span>}
        <button
          className="reset-mix"
          onClick={reset}
          title="Stop playback and reset all controls. Keep loaded tracks."
        >
          <span aria-hidden="true">↺</span> Reset mix
        </button>
      </div>
      {audio.files.map((track, i) => {
        const active = audio.status[i],
          busy = audio.loading[i];
        return (
          <div
            className="strip"
            key={i}
            style={{ "--ink": graphite[i] }}
            data-playing={active}
          >
            <button
              className="launch"
              onClick={() => play(i)}
              aria-pressed={active}
              aria-label={
                (busy ? "Cancel " : active ? "Pause " : "Play ") + track.name
              }
            >
              <span className="led">{two(i + 1)}</span>
              <b title={track.name}>{track.name}</b>
              <span className="action">
                {busy ? "Cancel" : active ? "Pause" : "Play"}
              </span>
            </button>
            {track.id ? (
              <label title="Use a file from your device">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  aria-hidden="true"
                >
                  <path d="M12 16V3M6 9l6-6 6 6M4 14v6h16v-6" />
                </svg>
                <input
                  aria-label={"Load channel " + (i + 1)}
                  type="file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      audio.attach(i, file);
                      update();
                      e.target.value = "";
                    }
                  }}
                />
              </label>
            ) : (
              <button
                className="restore"
                aria-label={"Restore " + records[i].name}
                title={"Restore " + records[i].name}
                onClick={() => {
                  audio.restore(i);
                  update();
                }}
              >
                ↺
              </button>
            )}
          </div>
        );
      })}
      <p>
        Tap a track or its pad to play. The included loops stay in sync. Your
        own files play at their original speed and stay on this device.
      </p>
      <details className="credits">
        <summary>Music credits · CC0</summary>
        {records.map((r) => (
          <a key={r.id} href={sourceLink(r)} target="_blank" rel="noreferrer">
            {r.name} ↗
          </a>
        ))}
        <a
          href="https://wsos.app/media/music/LICENSES.json"
          target="_blank"
          rel="noreferrer"
        >
          WSOS · CC0 1.0 ↗
        </a>
      </details>
    </aside>
  );
}

function Mixer({ home, initialDeck }) {
  const reduce = useReducedMotion();
  const root = useRef(null),
    scene = useRef(null),
    trigger = useRef(null),
    back = useRef(null);
  const [audio] = useState(() => new MixerAudio());
  const [ready, setReady] = useState(false);
  const [bank, select] = useState(-1);
  const [status, readout] = useState("");
  const [deck, setDeck] = useState(initialDeck);
  const [rotate, turn] = useState(false);
  const [error, setError] = useState("");
  const [, redraw] = useState(0);
  const opened = bank >= 0;
  const playing =
    audio.status.some(Boolean) || audio.loading.some(Boolean) || !!audio.test;
  useEffect(() => {
    if (ready && !navigator.connection?.saveData) audio.preload();
  }, [ready, audio]);
  function update() {
    scene.current?.wake();
    setError("");
    redraw((n) => n + 1);
  }
  async function play(i) {
    try {
      if (audio.status[i] || audio.loading[i]) audio.pause(i);
      else await audio.play(i);
      update();
    } catch {
      setError(
        audio.files[i]?.id
          ? "Couldn’t play that loop. Tap to retry or load your own track."
          : "Try a different audio file, like an MP3 or WAV.",
      );
    }
  }
  function center() {
    turn(false);
    scene.current?.center();
  }
  function resetMix() {
    audio.reset();
    scene.current.resetControls();
    update();
  }
  function changeDeck() {
    if (!deck) audio.preload();
    center();
    update();
    setDeck((v) => !v);
  }
  function playFromProject() {
    select(-1);
    changeDeck();
    requestAnimationFrame(() =>
      root.current?.querySelector(".key.pad")?.focus({ preventScroll: true }),
    );
  }
  function close() {
    select(-1);
    requestAnimationFrame(() =>
      trigger.current?.focus({ preventScroll: true }),
    );
  }
  useEffect(() => {
    const player = mountScene(root.current, audio, {
      onBank: (i, performanceMode) => {
        if (performanceMode) {
          play(i);
          return;
        }
        trigger.current = root.current.querySelectorAll(".key.pad")[i];
        player.center();
        select(i);
      },
      onReady: setReady,
      onReadout: readout,
    });
    scene.current = player;
    audio.onChange = update;
    return () => {
      audio.onChange = null;
      player.dispose();
      audio.dispose();
    };
  }, [audio]);
  useEffect(() => {
    const shell = root.current;
    shell.closest(".frame").inert = opened;
    scene.current.mode(deck, rotate, false);
    if (!opened) return;
    back.current?.focus({ preventScroll: true });
    const timeout = setTimeout(
      () => scene.current?.mode(deck, rotate, true),
      300,
    );
    return () => clearTimeout(timeout);
  }, [deck, rotate, opened]);
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        if (opened) close();
        else if (deck) changeDeck();
        else if (rotate) center();
        else home();
      }
      if (
        e.key?.toLowerCase() === "r" &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !opened
      )
        center();
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  const Current = [Work, Projects, Interests][bank];
  const pause = playing && (
    <button
      className="pause"
      onClick={() => {
        audio.stop();
        update();
      }}
      aria-label="Pause all audio"
    >
      <svg
        width="14"
        height="16"
        viewBox="0 0 14 16"
        fill="currentColor"
        aria-hidden="true"
      >
        <rect x="1" y="1" width="4" height="14" rx="1" />
        <rect x="9" y="1" width="4" height="14" rx="1" />
      </svg>
      Pause all
    </button>
  );
  return (
    <div
      className={
        "studio " +
        (opened ? "inside " : "") +
        (deck ? "performing " : "") +
        (ready ? "ready " : "") +
        (rotate ? "turning" : "")
      }
    >
      <div className="ground" />
      <div className="frame" aria-hidden={opened}>
        <header className="top">
          <button
            className="home"
            aria-label="Back to introduction"
            onClick={home}
          >
            <i aria-hidden="true">
              <b />
              <b />
              <b />
              <b />
              <b />
            </i>
            <span>Gustavo Chavez</span>
          </button>
          <div>
            {deck ? (
              <button className="sound" onClick={changeDeck}>
                ← Portfolio
              </button>
            ) : (
              <span className="work-mode micro">
                {rotate ? (reduce ? "Rotate" : "Flick to spin") : "Portfolio"}
              </span>
            )}
            {!opened && pause}
          </div>
        </header>
        <div className="desk">
          <div
            className="instrument"
            ref={root}
            aria-label={
              deck
                ? "Four-channel audio mixer"
                : "Three-channel portfolio mixer"
            }
            role="group"
          >
            <div className="stage" />
            <div
              role="group"
              className="channels"
              aria-label={
                deck
                  ? "Pads and audio controls"
                  : "Portfolio pads and fixed settings"
              }
              hidden={!ready}
            />
          </div>
          {deck && (
            <Performance
              audio={audio}
              update={update}
              play={play}
              reset={resetMix}
            />
          )}
        </div>
        {ready && (
          <footer className="foot">
            {!deck && (
              <button
                className="rotate"
                aria-pressed={rotate}
                onClick={() => turn((v) => !v)}
              >
                {rotate ? "✓ Done" : "↻ Rotate"}
              </button>
            )}
            {deck ? (
              <div className={status ? "readout" : ""} role="status">
                {error ||
                  status ||
                  (playing
                    ? "Music keeps playing as you browse the portfolio."
                    : "Drag a knob up or down to adjust it.")}
              </div>
            ) : (
              <button className="try-mixer" onClick={changeDeck}>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  width="18"
                  height="18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M2 8v4m4-8v12m4-14v16m4-12v8m4-6v4" />
                </svg>
                Try the mixer with real music
              </button>
            )}
            {!deck && (
              <button
                className="center"
                onClick={center}
                title="Re-center (R)"
                aria-label="Re-center"
              >
                ◎ Re-center
              </button>
            )}
          </footer>
        )}
      </div>
      {opened && (
        <section className={"story view-" + bank} aria-label={headings[bank]}>
          <header className="top">
            <button className="back" ref={back} onClick={close}>
              ← Portfolio
            </button>
            <div>
              <span className="chapter-no">
                {two(bank + 1)} / {two(headings.length)}
              </span>{" "}
              <b>{headings[bank]}</b>
              {pause}
            </div>
          </header>
          <Current onPlay={playFromProject} pause={pause} />
        </section>
      )}
    </div>
  );
}

function App() {
  const [mode, setMode] = useState("intro");
  return mode !== "intro" ? (
    <Mixer initialDeck={mode === "play"} home={() => setMode("intro")} />
  ) : (
    <div className="player graphite">
      <Greeting enter={setMode} />
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
