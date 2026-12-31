import { createRoot } from "react-dom/client";
import { useState, useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import BlurText from "./components/BlurText.jsx";
import { intro, headings, stories } from "./portfolio.js";
import { MixerAudio } from "./mixer/audio.js";
import { mountScene } from "./mixer/scene.js";
import { two, graphite } from "./mixer/math.js";
import "./styles.css";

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

function Story({ bank, close }) {
  const [page, go] = useState(0);
  const [paid, toggle] = useState(false);
  const parts = stories[bank],
    entry = parts[page];
  const reduce = useReducedMotion();
  useEffect(() => {
    function turn(e) {
      if (
        e.target instanceof HTMLInputElement ||
        document.querySelector("dialog[open]") ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      if (e.key === "ArrowLeft") go((n) => Math.max(0, n - 1));
      if (e.key === "ArrowRight") go((n) => Math.min(parts.length - 1, n + 1));
    }
    document.addEventListener("keydown", turn);
    return () => document.removeEventListener("keydown", turn);
  }, [parts]);
  return (
    <article style={{ "--hot": graphite[bank] }}>
      <button className="all" onClick={close}>
        ← &nbsp; All channels
      </button>
      <div className="entry" aria-live="polite">
        <div className="eyebrow">
          {headings[bank]} &nbsp; / &nbsp; {two(page + 1)} of{" "}
          {two(parts.length)}
        </div>
        <div role="heading" aria-level="2" className="chapter">
          {reduce ? (
            entry[1]
          ) : (
            <BlurText
              key={page}
              text={entry[1]}
              trigger="load"
              animateBy="words"
              delay={65}
              distance={18}
              stepDuration={0.23}
            />
          )}
        </div>
        <p key={page} className="body">
          {entry[2]}
        </p>
        {bank === 3 && page === 0 && (
          <a
            className="source"
            href="https://github.com/gustavokchavez/gustavo-portfolio"
            target="_blank"
            rel="noreferrer"
          >
            See how I built the mixer ↗
          </a>
        )}
        {bank === 0 && page === 2 && (
          <div className="sample">
            <button aria-pressed={!paid} onClick={() => toggle(false)}>
              Signed in
            </button>
            <button aria-pressed={paid} onClick={() => toggle(true)}>
              Paid
            </button>
            <output>{paid ? 39 : 64} / 100</output>
          </div>
        )}
      </div>
      <div className="cues" role="group" aria-label="Chapters">
        {parts.map(([name], j) => (
          <button
            key={name}
            aria-pressed={page === j}
            aria-label={name}
            onClick={() => go(j)}
          />
        ))}
      </div>
      <div className="turn">
        <button
          className="prev"
          disabled={!page}
          aria-label="Previous chapter"
          onClick={() => go(page - 1)}
        >
          ←
        </button>
        {page < parts.length - 1 ? (
          <button className="next" onClick={() => go(page + 1)}>
            {parts[page + 1][0]} &nbsp; →
          </button>
        ) : (
          <button onClick={close}>All channels ↗</button>
        )}
      </div>
    </article>
  );
}

function SoundPanel({ audio, close, wake }) {
  const ref = useRef(null);
  const [error, showError] = useState("");
  const [, redraw] = useState(0);
  function sync() {
    redraw((x) => x + 1);
    wake();
  }
  useEffect(() => {
    const dlg = ref.current;
    dlg.showModal();
    return () => dlg.close();
  }, []);
  async function run(fn) {
    showError("");
    try {
      await fn();
    } catch {
      showError("Couldn’t play this audio. Try a WAV or MP3.");
    }
    sync();
  }
  return (
    <dialog
      className="audio"
      ref={ref}
      aria-labelledby="sound-title"
      onCancel={close}
    >
      <header>
        <h2 id="sound-title">Sound check</h2>
        <button onClick={close} aria-label="Close sound check">
          ×
        </button>
      </header>
      <p>
        Load up to four audio files from this device. They stay in your browser
        and loop until you pause them.
      </p>
      <div className="channels-audio">
        {headings.map((name, i) => (
          <div className="track" key={name}>
            <div className="tracktitle">
              <b style={{ background: graphite[i] }} />
              {two(i + 1)} &nbsp; {name}
            </div>
            {audio.files[i] && (
              <span className="filename">{audio.files[i].name}</span>
            )}
            <div className="row">
              <button
                onClick={() => ref.current.querySelectorAll("input")[i].click()}
                aria-label={"Load audio for " + name}
              >
                {audio.files[i] ? "Replace" : "Load audio"}
              </button>
              <input
                hidden
                accept="audio/*"
                type="file"
                onChange={(e) => {
                  const f = e.target.files[0];
                  if (f) {
                    audio.attach(i, f);
                    e.target.value = "";
                    showError("");
                    sync();
                  }
                }}
              />
              {audio.files[i] ? (
                <>
                  <button
                    aria-label={(audio.status[i] ? "Pause " : "Play ") + name}
                    onClick={() =>
                      run(() =>
                        audio.status[i] ? audio.pause(i) : audio.play(i),
                      )
                    }
                  >
                    {audio.status[i] ? "Pause" : "Play"}
                  </button>
                  <button
                    onClick={() => {
                      audio.clear(i);
                      sync();
                    }}
                  >
                    Remove
                  </button>
                </>
              ) : (
                <button
                  aria-label={"Play test tone on " + name}
                  onClick={() =>
                    run(async () => {
                      await audio.check(i);
                      wake();
                      close();
                    })
                  }
                >
                  Test tone · 3s
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <p>
        Slide for volume. Turn the colored knob for pan and the black knob for
        the low-pass filter.
      </p>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button
          onClick={() => {
            audio.stop();
            sync();
          }}
        >
          Pause all
        </button>
        <button onClick={close}>Back to mixer →</button>
      </footer>
    </dialog>
  );
}

function Mixer({ home }) {
  const root = useRef(null),
    scene = useRef(null);
  const [audio] = useState(() => new MixerAudio());
  const [ready, setReady] = useState(false);
  const [bank, select] = useState(-1);
  const [status, readout] = useState("");
  const [panel, setPanel] = useState(false);
  const [playing, showPlaying] = useState(false);
  function wake() {
    scene.current?.wake();
    showPlaying(audio.status.some(Boolean));
  }
  useEffect(() => {
    const player = mountScene(root.current, audio, {
      onBank: select,
      onReady: setReady,
      onReadout: readout,
    });
    scene.current = player;
    return () => {
      player.dispose();
      audio.dispose();
    };
  }, [audio]);
  useEffect(() => {
    scene.current?.setBank(bank);
  }, [bank]);
  useEffect(() => {
    function escape(e) {
      if (e.key === "Escape" && !panel) {
        if (bank >= 0) select(-1);
        else if (!ready) scene.current.replay();
        else home();
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [panel, bank, ready, home]);
  return (
    <div
      className={
        "player graphite live " +
        (ready ? "selecting " : "") +
        (bank >= 0 ? "reading" : "")
      }
      ref={root}
    >
      <div className="ground" />
      <section className="space" aria-label="Four channel mixer">
        <div className="stage" />
        <div className="top">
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
            </i>{" "}
            Gustavo Chavez
          </button>
          <div className="menu">
            {ready && playing && (
              <button
                onClick={() => {
                  audio.stop();
                  wake();
                }}
              >
                Pause all
              </button>
            )}
            {ready && (
              <button
                className="sound"
                aria-haspopup="dialog"
                onClick={() => setPanel(true)}
              >
                <i className={playing ? "on" : ""} />
                Sound
              </button>
            )}
            <button
              className="again"
              onClick={() => {
                select(-1);
                scene.current.replay();
              }}
            >
              {ready ? "↺  Replay" : "Skip intro"}
            </button>
          </div>
        </div>
        <div
          role="group"
          className="channels"
          aria-label="Portfolio pads and audio controls"
          hidden={!ready}
        />
        {bank >= 0 && <Story key={bank} bank={bank} close={() => select(-1)} />}
        {ready && (
          <div className={"instruction " + (status ? "meter" : "")}>
            {status ||
              (bank < 0
                ? "Press a labeled pad to explore. Drag the case to rotate."
                : "Use the arrows to read or choose another pad.")}
          </div>
        )}
        {panel && (
          <SoundPanel audio={audio} wake={wake} close={() => setPanel(false)} />
        )}
      </section>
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
