import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import BlurText from "./components/BlurText.jsx";
import { intro, headings } from "./portfolio.js";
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
              delay={65}
              blur={12}
              distance={32}
              stepDuration={0.48}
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
      <button className="enter" onClick={enter}>
        <b aria-hidden="true">↓</b>Explore the mixer
      </button>
    </section>
  );
}

function Performance({ audio, update, play, inputs }) {
  const [error, setError] = useState("");
  return (
    <aside className="fx" aria-label="Audio channels and effects">
      <div className="legend">
        <span>Input</span>
        <span>Local audio only</span>
      </div>
      {audio.files.map((track, i) => (
        <div className="strip" style={{ "--ink": graphite[i] }} key={i}>
          <label title={track?.name}>
            <span>{two(i + 1)}</span>
            <b>{track?.name || "Load audio"}</b>
            <input
              ref={(el) => (inputs.current[i] = el)}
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
          {track ? (
            <>
              <button onClick={() => play(i)}>
                {audio.status[i] ? "Pause" : "Play"}
              </button>
              <button
                aria-label={"Remove channel " + (i + 1)}
                onClick={() => {
                  audio.clear(i);
                  update();
                }}
              >
                ×
              </button>
            </>
          ) : (
            <button
              className="check"
              onClick={async () => {
                try {
                  await audio.check(i);
                  update();
                } catch {
                  setError("Sound is unavailable on this device.");
                }
              }}
            >
              Test · 3s
            </button>
          )}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className="legend">
        <span>Master FX</span>
        <button
          onClick={() => {
            audio.fx.forEach((v, i) => audio.effect(i, 0));
            update();
          }}
        >
          Reset FX
        </button>
      </div>
      {["Echo", "Room", "Drive"].map((label, i) => (
        <label key={label} className="send">
          {label}
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(audio.fx[i] * 100)}
            aria-label={label}
            onChange={(e) => {
              audio.effect(i, Number(e.target.value) / 100);
              update();
            }}
          />
          <output>{Math.round(audio.fx[i] * 100)}%</output>
        </label>
      ))}
      <p>
        Colored knobs pan. Dark knobs filter. Faders set volume. Your files loop
        here and stay on this device.
      </p>
    </aside>
  );
}

function Mixer({ home }) {
  const root = useRef(null),
    scene = useRef(null),
    inputs = useRef([]),
    trigger = useRef(null),
    back = useRef(null);
  const [audio] = useState(() => new MixerAudio());
  const [ready, setReady] = useState(false);
  const [bank, select] = useState(-1);
  const [status, readout] = useState("");
  const [deck, setDeck] = useState(false);
  const [rotate, turn] = useState(false);
  const [error, setError] = useState("");
  const [, redraw] = useState(0);
  const opened = bank >= 0;
  const playing = audio.status.some(Boolean) || !!audio.test;
  function update() {
    scene.current?.wake();
    setError("");
    redraw((n) => n + 1);
  }
  async function play(i) {
    if (!audio.files[i]) {
      inputs.current[i]?.click();
      return;
    }
    try {
      if (audio.status[i]) audio.pause(i);
      else await audio.play(i);
      update();
    } catch {
      setError("Try a different audio file, like an MP3 or WAV.");
    }
  }
  function center() {
    turn(false);
    scene.current?.center();
  }
  function changeDeck() {
    center();
    update();
    setDeck((v) => !v);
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
      650,
    );
    return () => clearTimeout(timeout);
  }, [deck, rotate, opened]);
  useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        if (opened) close();
        else if (deck) changeDeck();
        else if (rotate) center();
        else if (!ready) scene.current.skip();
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
      Ⅱ<span> Pause all</span>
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
            Gustavo Chavez
          </button>
          <div>
            {pause}
            {ready ? (
              <button
                className="sound"
                aria-pressed={deck}
                onClick={changeDeck}
              >
                {deck ? "← Portfolio" : "Mix + FX"}
                {!deck && <span aria-hidden="true">↗</span>}
              </button>
            ) : (
              <button className="skip" onClick={() => scene.current?.skip()}>
                Skip intro
              </button>
            )}
          </div>
        </header>
        <div className="desk">
          <div
            className="instrument"
            ref={root}
            aria-label="Four-channel mixer"
            role="group"
          >
            <div className="stage" />
            <div
              role="group"
              className="channels"
              aria-label="Pads and audio controls"
              hidden={!ready}
            />
          </div>
          {deck && (
            <Performance
              audio={audio}
              update={update}
              play={play}
              inputs={inputs}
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
            <div className={status ? "readout" : ""}>
              {status ||
                error ||
                (deck
                  ? "Play a channel with its numbered pad."
                  : rotate
                    ? "Drag anywhere on the mixer."
                    : "Press a pad to explore. Drag the case to spin.")}
            </div>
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
              ← Mixer
            </button>
            <div>
              {pause}
              <span className="chapter-no">{two(bank + 1)} / 03</span>{" "}
              <b>{headings[bank]}</b>
            </div>
          </header>
          <Current />
        </section>
      )}
    </div>
  );
}

function App() {
  const [mode, setMode] = useState("intro");
  const reduce = useReducedMotion();
  function enter() {
    if (mode === "intro") setMode(reduce ? "mixer" : "leaving");
  }
  useEffect(() => {
    if (mode !== "leaving") return;
    const timer = setTimeout(() => setMode("mixer"), 540);
    return () => clearTimeout(timer);
  }, [mode]);
  return mode === "mixer" ? (
    <Mixer home={() => setMode("intro")} />
  ) : (
    <div className={"player graphite " + mode}>
      <Greeting enter={enter} />
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
