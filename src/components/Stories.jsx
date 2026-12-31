import { useState, useEffect, useRef } from "react";
import { work, projects, interests } from "../portfolio.js";
import { two } from "../mixer/math.js";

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

export function Projects() {
  const [active, pick] = useState(0),
    [step, setStep] = useState(0);
  const project = projects[active];
  function select(i) {
    pick(i);
    setStep(0);
  }
  function move(d) {
    select(wrap(active + d, projects.length));
  }
  useArrows(move);
  return (
    <div className="rack-view">
      <div className="rack">
        <i className="bolt" />
        <i className="bolt" />
        <i className="bolt" />
        <i className="bolt" />
        <div className="rack-head">
          <strong>GC–FX</strong>
          <span className="micro">Project sampler</span>
          <i />
        </div>
        <div className="lcd">
          <div className="lcd-top micro">
            <span>
              P{two(active + 1)} &nbsp; / &nbsp; {project.type}
            </span>
            <span>0{step + 1}–03</span>
          </div>
          <article
            className="reveal"
            key={active + "-" + step}
            aria-live="polite"
          >
            <h1>{project.name}</h1>
            <p>{project.notes[step]}</p>
            {project.url && (
              <a href={project.url} target="_blank" rel="noreferrer">
                Source on GitHub ↗
              </a>
            )}
          </article>
        </div>
        <div className="banks" role="group" aria-label="Project details">
          {["Idea", "Process", "Build"].map((name, i) => (
            <button
              key={name}
              onClick={() => setStep(i)}
              aria-pressed={i === step}
            >
              <i />
              {name}
            </button>
          ))}
        </div>
        <div className="pads" role="group" aria-label="Select a project">
          {projects.map((p, i) => (
            <button
              key={p.name}
              aria-label={p.name}
              aria-pressed={i === active}
              onClick={() => select(i)}
            >
              <small>{two(i + 1)}</small>
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>
      <p className="hint">Tap a pad to switch projects.</p>
    </div>
  );
}

export function Interests() {
  const [turn, rotate] = useState(0),
    [grabbing, grab] = useState(false);
  const drag = useRef(null);
  const increment = 360 / interests.length;
  const index = wrap(Math.round(turn / increment), interests.length);
  const current = interests[index];
  function select(i) {
    const half = Math.floor(interests.length / 2);
    move(wrap(i - index + half, interests.length) - half);
  }
  function move(direction) {
    rotate((t) => (Math.round(t / increment) + direction) * increment);
  }
  useArrows(move);
  function angle(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) < r.width * 0.09) return null;
    return (Math.atan2(y, x) * 180) / Math.PI;
  }
  function down(e) {
    if (e.button !== 0 || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab(true);
    drag.current = { id: e.pointerId, last: angle(e) };
  }
  function spin(e) {
    if (drag.current?.id !== e.pointerId) return;
    const { last } = drag.current,
      next = angle(e);
    drag.current.last = next;
    if (last === null || next === null) return;
    const delta = wrap(next - last + 180, 360) - 180;
    rotate((t) => t + delta);
  }
  function settle(e) {
    if (e.pointerId !== drag.current?.id) return;
    drag.current = null;
    grab(false);
    move(0);
  }
  return (
    <div className="interests-view">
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
              if (e.key === "Home") rotate(0);
              else if (e.key === "End")
                rotate((interests.length - 1) * increment);
              else move(e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : -1);
            }
          }}
        >
          <div
            className="record"
            style={{ transform: "rotate(" + turn + "deg)" }}
            aria-hidden="true"
          >
            <i className="ring" />
            <i className="strobe" />
            <i className="vinyl" />
            <span className="index-mark" />
          </div>
          <div className="label" aria-hidden="true">
            <b key={index} className="reveal">
              {current.stamp}
            </b>
            <span>
              GC–{two(index + 1)} / {two(interests.length)}
            </span>
          </div>
        </div>
        <p className="hint">Spin the record or tap a track.</p>
      </div>
      <article className="interest-copy">
        <div className="interest-header">
          <h1>Off the clock</h1>
          <ArrowPair subject="interest" move={move} />
        </div>
        <ol className="interest-list">
          {interests.map((item, i) => (
            <li key={item.label} className="interest-row">
              <button aria-pressed={i === index} onClick={() => select(i)}>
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
                <div className="photos">
                  {item.photos.map(({ src, alt }) => (
                    <a key={src} href={src} target="_blank" rel="noreferrer">
                      <img src={src} alt={alt} loading="lazy" />
                    </a>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      </article>
    </div>
  );
}
