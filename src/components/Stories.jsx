import { useState, useEffect, useRef } from "react";
import { work, mixer, interests } from "../portfolio.js";
import {
  nearestTurn,
  releaseRotation,
  rotationAt,
  sampleRotation,
  two,
} from "../mixer/math.js";
import { PhotoGallery } from "./PhotoGallery.jsx";

const wrap = (n, total) => ((n % total) + total) % total;

function useArrows(move) {
  useEffect(() => {
    function key(e) {
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target instanceof HTMLInputElement ||
        e.target.getAttribute?.("role") === "slider"
      )
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
      }
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [move]);
}
function ArrowPair({ move, subject }) {
  return (
    <div className="arrows">
      <button aria-label={"Previous " + subject} onClick={() => move(-1)}>
        ←
      </button>
      <button aria-label={"Next " + subject} onClick={() => move(1)}>
        →
      </button>
    </div>
  );
}
const logos = {
  salesforce: "/marks/salesforce.svg",
  kyndryl: "/marks/kyndryl.svg",
  giant: "/marks/giant.svg",
  gsdm: "/marks/gsdm.svg",
};
function Logo({ item }) {
  return (
    <img
      className={"mark " + item.logo}
      alt=""
      draggable={false}
      src={logos[item.logo]}
    />
  );
}

// A graphic timeline. Its shape is independent of mixer playback and volume.
function Trace({ index, count }) {
  const bars = Array.from({ length: count }, (_, n) => {
    const x = n + index * 89;
    const envelope = Math.abs(
      0.45 * Math.sin(x * 0.128) +
        0.21 * Math.cos(x * 0.45) +
        0.32 * Math.sin(0.055 * x),
    );
    const transients =
      (n % 11 === 0 ? 0.57 : 0.04) + Math.abs(Math.sin(x * 71.53)) * 0.29;
    const h = Math.min(98, 9 + (envelope + transients) * 72);
    return (
      <rect key={n} x={n * 4} y={50 - h / 2} width="2.8" height={h} rx="1" />
    );
  });
  return (
    <svg
      aria-hidden="true"
      viewBox={"0 0 " + count * 4 + " 100"}
      preserveAspectRatio="none"
    >
      {bars}
    </svg>
  );
}
export function Work() {
  const [cue, pick] = useState(work.length - 1),
    [page, topic] = useState(0);
  const role = work[cue],
    part = role.topics?.[page] || role;
  const drag = useRef(null);
  function jump(i) {
    if (i !== cue) {
      pick(i);
      topic(0);
    }
  }
  function move(d) {
    jump(wrap(cue + d, work.length));
  }
  useArrows(move);
  function locate(e) {
    const targets = Array.from(e.currentTarget.children);
    const i = targets.findIndex(
      (btn) => e.clientX < btn.getBoundingClientRect().right,
    );
    jump(i === -1 ? targets.length - 1 : i);
  }
  return (
    <div className="work-view">
      <div className="transport">
        <span className="micro">Career cues / {two(cue + 1)}</span>
        <span>Drag the waveform or pick a cue</span>
        <ArrowPair move={move} subject="role" />
      </div>
      <div
        className="trackline"
        role="group"
        aria-label="Work timeline"
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          drag.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
          locate(e);
        }}
        onPointerMove={(e) => {
          if (drag.current !== null) locate(e);
        }}
        onPointerUp={() => (drag.current = null)}
        onLostPointerCapture={() => (drag.current = null)}
      >
        {work.map((item, i) => (
          <button
            key={item.date}
            className={"cue " + (item.featured ? "long" : "")}
            aria-label={item.company + " " + item.date}
            aria-pressed={cue === i}
            onClick={() => jump(i)}
          >
            <div className="logo-band">
              <Logo item={item} />
            </div>
            <span className="wave">
              <Trace index={i} count={item.featured ? 100 : 40} />
            </span>
            <span className="year">
              {["2022", "2023", "2024", "2025", "Now"][i]}
            </span>
          </button>
        ))}
      </div>
      <article
        key={cue}
        className={"role reveal " + (role.featured ? "featured" : "")}
        aria-live="polite"
      >
        <div className="identity">
          <div className="micro">{role.date}</div>
          <h1>{role.company}</h1>
          <p>{role.role}</p>
          {role.summary && <p className="summary">{role.summary}</p>}
        </div>
        <div className="notes">
          {role.topics && (
            <div className="topics" role="group" aria-label="Governance topics">
              {role.topics.map((t, i) => (
                <button
                  key={t.label}
                  aria-pressed={page === i}
                  onClick={() => topic(i)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <div className="reveal" key={page}>
            <h2>{part.title}</h2>
            <p>{part.body}</p>
          </div>
        </div>
      </article>
    </div>
  );
}

export function Projects({ onPlay }) {
  const [step, setStep] = useState(0);
  const { name, notes, url } = mixer;
  useArrows((delta) => setStep((index) => wrap(index + delta, notes.length)));
  return (
    <div className="rack-view">
      <div className="rack">
        <i className="bolt" />
        <i className="bolt" />
        <i className="bolt" />
        <i className="bolt" />
        <div className="rack-head">
          <strong>{name}</strong>
          <span className="micro">Interactive portfolio</span>
          <i />
        </div>
        <div className="lcd">
          <div className="lcd-top micro">
            <span>Project notes</span>
            <span>
              {two(step + 1)} / {two(notes.length)}
            </span>
          </div>
          <article aria-live="polite" aria-atomic="true">
            <div className="reveal" key={step}>
              <h1>{notes[step].title}</h1>
              <p>{notes[step].body}</p>
            </div>
          </article>
        </div>
        <div className="pads" role="group" aria-label="Project notes">
          {notes.map(({ label }, i) => (
            <button
              key={label}
              aria-pressed={i === step}
              onClick={() => setStep(i)}
            >
              <small aria-hidden="true">{two(i + 1)}</small>
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div className="project-actions">
          <button onClick={onPlay}>
            <span aria-hidden="true">▶</span> Play the mixer
          </button>
          <a href={url} target="_blank" rel="noreferrer">
            Source on GitHub ↗
          </a>
        </div>
      </div>
    </div>
  );
}

// Keep the grip geometry fixed while the rotor moves under the pointer.
const dimpleCount = 28;
const grip = (
  <svg className="jog-grip" viewBox="0 0 600 600">
    <defs>
      <linearGradient id="jog-recess" x2="0" y2="1">
        <stop stopColor="#030406" />
        <stop offset=".32" stopColor="#0d0f12" />
        <stop offset=".75" stopColor="#27292d" />
        <stop offset="1" stopColor="#55595e" />
      </linearGradient>
      <linearGradient id="jog-lip" x2="0" y2="1">
        <stop stopColor="#07080a" />
        <stop offset=".55" stopColor="#18191b" />
        <stop offset="1" stopColor="#8d9195" />
      </linearGradient>
    </defs>
    <g fill="url(#jog-recess)" stroke="url(#jog-lip)" strokeWidth="1.6">
      {Array.from({ length: dimpleCount }, (_, i) => (
        <ellipse
          key={i}
          cx="300"
          cy="32"
          rx="24"
          ry="20"
          transform={`rotate(${(360 * i) / dimpleCount} 300 300)`}
        />
      ))}
    </g>
  </svg>
);

export function Interests({ pause }) {
  const increment = (Math.PI * 2) / interests.length;
  const [turn, rotate] = useState(0),
    [grabbing, grab] = useState(false);
  const drag = useRef(null),
    frame = useRef(null);
  const index = wrap(Math.round(turn / increment), interests.length);
  const current = interests[index];
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function stop() {
      drag.current = null;
      cancelAnimationFrame(frame.current);
      grab(false);
      rotate((t) => Math.round(t / increment) * increment);
    }
    motion.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      motion.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
      cancelAnimationFrame(frame.current);
    };
  }, [increment]);
  function select(i) {
    const half = Math.floor(interests.length / 2);
    move(wrap(i - index + half, interests.length) - half);
  }
  function move(direction) {
    cancelAnimationFrame(frame.current);
    drag.current = null;
    grab(false);
    rotate((t) => (Math.round(t / increment) + direction) * increment);
  }
  useArrows(move);
  function angle(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.09) return null;
    return Math.atan2(y, x);
  }
  function down(e) {
    if (e.button !== 0 || drag.current) return;
    cancelAnimationFrame(frame.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    grab(true);
    drag.current = {
      id: e.pointerId,
      last: angle(e),
      spin: turn,
      lift: 0,
      samples: [],
    };
    sampleRotation(drag.current.samples, drag.current, e.timeStamp);
  }
  function spin(e) {
    if (drag.current?.id !== e.pointerId) return;
    const { last } = drag.current,
      next = angle(e);
    drag.current.last = next;
    if (last === null || next === null) {
      drag.current.samples.length = 0;
      return;
    }
    drag.current.spin += nearestTurn(next - last);
    sampleRotation(drag.current.samples, drag.current, e.timeStamp);
    rotate(drag.current.spin);
  }
  function settle(e) {
    if (e.pointerId !== drag.current?.id) return;
    if (
      e.type !== "pointerup" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return move(0);
    spin(e);
    const motion = releaseRotation(drag.current.samples, performance.now());
    drag.current = null;
    if (!motion) return move(0);
    // Ease into the nearest stop while the wheel is still moving.
    const end = rotationAt(motion, Infinity).spin;
    const target = Math.round(end / increment) * increment;
    if ((target - motion.spin) * motion.yawRate <= 0) return move(0);
    motion.yawRate *= (target - motion.spin) / (end - motion.spin);
    function coast(time) {
      const next = rotationAt(motion, time);
      rotate(next.done ? target : next.spin);
      if (next.done) grab(false);
      else frame.current = requestAnimationFrame(coast);
    }
    frame.current = requestAnimationFrame(coast);
  }
  return (
    <div className="interests-view" style={{ "--accent": current.color }}>
      <div className="wheel-box">
        <div
          className={"platter " + (grabbing ? "hold" : "")}
          tabIndex="0"
          role="slider"
          aria-label="Spin through interests"
          aria-valuemin="1"
          aria-valuemax={interests.length}
          aria-valuenow={index + 1}
          aria-valuetext={current.label}
          onPointerDown={down}
          onPointerMove={spin}
          onPointerUp={settle}
          onPointerCancel={settle}
          onLostPointerCapture={settle}
          onKeyDown={(e) => {
            if (
              [
                "ArrowUp",
                "ArrowDown",
                "ArrowLeft",
                "ArrowRight",
                "Home",
                "End",
              ].includes(e.key)
            ) {
              e.preventDefault();
              if (e.key === "Home") select(0);
              else if (e.key === "End") select(interests.length - 1);
              else move(e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          <div
            className="jog-rotor"
            style={{ transform: "rotate(" + turn + "rad)" }}
            aria-hidden="true"
          >
            {grip}
          </div>
          <div className="label" aria-hidden="true">
            <b key={index} className="reveal">
              {current.stamp}
            </b>
            <span>
              {two(index + 1)} / {two(interests.length)}
            </span>
          </div>
        </div>
        <p className="hint">Spin the wheel or tap an interest.</p>
      </div>
      <article className="interest-copy">
        <div className="interest-header">
          <h1>Off the clock</h1>
          <ArrowPair subject="interest" move={move} />
        </div>
        <ol className="interest-list">
          {interests.map((item, i) => (
            <li
              key={item.label}
              className="interest-row"
              style={{ "--accent": item.color }}
            >
              <button
                className="interest-select"
                aria-pressed={i === index}
                onClick={() => select(i)}
              >
                <span className="micro" aria-hidden="true">
                  {two(i + 1)}
                </span>
                <span className="interest-fact">
                  <strong>{item.label}</strong>
                  <span>{item.body}</span>
                </span>
              </button>
              {item.link && (
                <a
                  className="profile"
                  href={item.link.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {item.link.name} <span aria-hidden="true">↗</span>
                </a>
              )}
              {item.photos?.length > 0 && (
                <PhotoGallery
                  pause={pause}
                  title={item.album ?? item.label}
                  photos={item.photos}
                />
              )}
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
