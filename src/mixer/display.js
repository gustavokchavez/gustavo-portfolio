import { bpm } from "./library.js";
import { headings } from "../portfolio.js";
import { two } from "./math.js";
import { valueText } from "./audio.js";

export const names = { levels: "Volume", pan: "Pan", tone: "Filter" };
export function drawDisplay(c, state) {
  const { hot, control, meters } = state;
  const selected = hot;
  const main =
    selected < 0
      ? state.deck
        ? "MIX + FX"
        : "GUSTAVO CHAVEZ"
      : control || state.deck
        ? "CHANNEL " + two(selected + 1)
        : headings[selected]?.toUpperCase() || "GC–04";
  function text(label, x, y, color, align = "left", width = 144) {
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(label, x, y, width);
  }
  c.font = "bold 13px Menlo,monospace";
  text(main, 7, 17, "#faf9f4");
  text(
    selected < 0
      ? state.deck && state.synced
        ? bpm + " BPM"
        : "MIX"
      : control || state.deck
        ? "AUDIO"
        : "OPEN",
    207,
    17,
    "#ff8b52",
    "right",
  );
  if (selected >= 0 && control) {
    text(names[control].toUpperCase(), 7, 39, "#b2d7ff");
    text(
      valueText(control, state[control][selected]),
      207,
      39,
      "#faf9f4",
      "right",
    );
  } else if (!state.playing) {
    text(state.deck ? "TAP TO PLAY" : "AUDIO OFF", 7, 39, "#b2d7ff");
    text("4 CH", 207, 39, "#afb4bd", "right");
  } else {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 10; j++) {
        c.fillStyle =
          meters[i] > j / 10 ? (j > 7 ? "#ff9661" : "#8cebc0") : "#3b444d";
        c.fillRect(8 + 51 * i + j * 4.8, 29, 3.2, 11);
      }
  }
}
