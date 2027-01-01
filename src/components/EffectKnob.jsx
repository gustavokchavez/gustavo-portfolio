import { useRef } from "react";
import { settingFromDrag } from "../mixer/scene.js";

export function EffectKnob({ label, value, onChange }) {
  const drag = useRef(null);
  const percent = Math.round(value * 100);

  function begin(e) {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.focus({ preventScroll: true });
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      pointer: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      initial: value,
      kind: "effect",
      scale: 140,
    };
  }

  function move(e) {
    const start = drag.current;
    if (!start || e.pointerId !== start.pointer) return;
    const next = settingFromDrag(
      start,
      e.clientX - start.x,
      e.clientY - start.y,
    );
    const rounded = Math.round(next * 100);
    if (rounded !== percent) onChange(rounded / 100);
  }

  return (
    <label className="send">
      {label}
      <span className="fx-dial" style={{ "--angle": percent * 1.4 + "deg" }}>
        <span className="fx-cap" aria-hidden="true" />
        <input
          type="range"
          min="0"
          max="100"
          value={percent}
          aria-label={label}
          aria-valuetext={percent + "%"}
          title="Drag up or right to increase. Double-click to reset."
          onChange={(e) => onChange(e.target.valueAsNumber / 100)}
          onPointerDown={begin}
          onPointerMove={move}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onDoubleClick={() => onChange(0)}
        />
      </span>
      <output>{percent}%</output>
    </label>
  );
}
