import { useLayoutEffect, useRef, useState } from "react";
import { two } from "../mixer/math.js";

export function PhotoGallery({ photos, title, pause }) {
  const [index, setIndex] = useState(null);
  const dialog = useRef(null);
  const strip = useRef(null);
  const start = useRef(null);
  const count = photos.length;
  const current = photos[index];

  useLayoutEffect(() => {
    if (!current) return;
    if (!dialog.current.open) dialog.current.showModal();
    const row = strip.current;
    if (!row) return;
    const button = row.children[index];
    row.scrollLeft =
      button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2;
  }, [current, index]);

  function move(step) {
    setIndex((i) => (i + step + count) % count);
  }

  function key(e) {
    // The mixer also listens for arrows and Escape at the document level.
    e.stopPropagation();
    if (e.metaKey || e.altKey || e.ctrlKey) return;
    switch (e.key) {
      case "ArrowLeft":
        move(-1);
        break;
      case "ArrowRight":
        move(1);
        break;
      case "Home":
        setIndex(0);
        break;
      case "End":
        setIndex(count - 1);
        break;
      case "Escape":
        dialog.current.close();
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  function swipe(e) {
    const from = start.current;
    if (!from || from.id !== e.pointerId) return;
    start.current = null;
    const dx = e.clientX - from.x,
      dy = e.clientY - from.y;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) move(dx < 0 ? 1 : -1);
  }

  return (
    <div className="photos" role="group" aria-label={title}>
      {photos.slice(0, 4).map(({ src, thumb, alt, focus }, i) => (
        <button
          key={src}
          className="photo-preview"
          aria-haspopup="dialog"
          aria-label={`${title}, open photo ${i + 1} of ${count}. ${alt}`}
          onClick={() => setIndex(i)}
        >
          <img
            src={thumb ?? src}
            style={{ objectPosition: `50% ${focus ?? "50%"}` }}
            alt=""
            loading="lazy"
          />
          {i === 3 && count > 4 && (
            <span className="photo-more" aria-hidden="true">
              +{count - 3}
            </span>
          )}
          {i === 0 && count > 1 && (
            <span className="photo-total" aria-hidden="true">
              <svg
                viewBox="0 0 16 16"
                width="13"
                height="13"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <rect x="5" y="1.5" width="9.5" height="9.5" rx="1.4" />
                <path d="M1.5 5v8q0 1.5 1.5 1.5h8" />
              </svg>
              {count}
            </span>
          )}
        </button>
      ))}
      <dialog
        ref={dialog}
        className="photo-viewer"
        aria-label={title}
        onKeyDown={key}
        onClose={() => {
          start.current = null;
          setIndex(null);
        }}
      >
        {current && (
          <>
            <header>
              <strong>{title}</strong>
              <span className="micro" aria-live="polite" aria-atomic="true">
                {two(index + 1)} / {two(count)}
              </span>
              {pause}
              <button
                className="photo-control"
                aria-label="Close gallery"
                onClick={() => dialog.current.close()}
              >
                ×
              </button>
            </header>
            <div
              className="photo-stage"
              onPointerDown={(e) => {
                if (count === 1 || !e.isPrimary || e.button !== 0) return;
                start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={swipe}
              onLostPointerCapture={() => {
                start.current = null;
              }}
              onPointerCancel={() => {
                start.current = null;
              }}
            >
              <img
                key={current.src}
                src={current.src}
                alt={current.alt}
                draggable={false}
              />
            </div>
            {count > 1 && (
              <div className="photo-nav">
                <button
                  className="photo-control"
                  aria-label="Previous photo"
                  onClick={() => move(-1)}
                >
                  ←
                </button>
                <div className="photo-strip" ref={strip}>
                  {photos.map(({ src, thumb, alt, focus }, i) => (
                    <button
                      key={src}
                      aria-label={`Photo ${i + 1}. ${alt}`}
                      aria-current={i === index ? "true" : undefined}
                      onClick={() => setIndex(i)}
                    >
                      <img
                        src={thumb ?? src}
                        style={{ objectPosition: `50% ${focus ?? "50%"}` }}
                        alt=""
                      />
                    </button>
                  ))}
                </div>
                <button
                  className="photo-control"
                  aria-label="Next photo"
                  onClick={() => move(1)}
                >
                  →
                </button>
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
