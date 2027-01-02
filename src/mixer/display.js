import { bpm } from "./library.js";
import { mixer, personalMix } from "../portfolio.js";
import { two, graphite, effects, fxWidth } from "./math.js";
import { valueText } from "./audio.js";

export const names = { levels: "Volume", pan: "Pan", tone: "Filter" };

// Shared silkscreen for the right-hand plate in both renderers.
export function drawFXPanel(c) {
  const x = fxWidth / 2;
  c.save();
  c.fillStyle = "#24262c";
  c.fillRect(0, 0, fxWidth, 472);
  c.fillStyle = "#111215";
  c.fillRect(0, 0, 2, 472);
  c.fillStyle = "#494b53";
  c.fillRect(2, 0, 1, 472);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = "bold 14px monospace";
  c.fillStyle = "#ff935e";
  c.fillText("MASTER FX", x, 25);
  for (const { name, y } of effects) {
    c.fillStyle = "#f5f5f2";
    c.font = '600 18px "Familjen Grotesk Variable",Arial,sans-serif';
    c.fillText(name, x, y - 48);
    c.save();
    c.translate(x, y);
    for (let k = 0; k <= 12; k++) {
      c.fillStyle = k === 0 ? "#ff935e" : "#c3c5ca";
      c.fillRect(-1, -37, 2, k % 3 === 0 ? 6 : 3);
      c.rotate(2.44 / 12);
    }
    c.restore();
  }
  c.restore();
}

// The icon and label share one pad and one hit area in both renderers.
export function drawPadLabel(c, x, y, width, label, accent) {
  c.save();
  c.font =
    "600 " +
    (accent ? 18.7 : 16.5) +
    'px "Familjen Grotesk Variable", Arial, sans-serif';
  c.textBaseline = "middle";
  c.textAlign = "center";
  if (accent) {
    const radius = 10.5,
      gap = 7;
    width -= 2 * radius + gap;
    const textWidth = Math.min(c.measureText(label).width, width);
    c.save();
    c.translate(x - (textWidth + gap) / 2, y);
    c.fillStyle = accent;
    c.beginPath();
    c.arc(0, 0, radius, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = c.strokeStyle = "#101317";
    c.beginPath();
    c.moveTo(-2.75, -4.55);
    c.lineTo(4.85, 0);
    c.lineTo(-2.75, 4.55);
    c.closePath();
    c.lineWidth = 1.25;
    c.lineJoin = "round";
    c.fill();
    c.stroke();
    c.restore();
    x += radius + gap / 2;
  }
  c.fillStyle = "#fff";
  c.fillText(label, x, y, width);
  c.restore();
}

export function drawDisplay(c, state) {
  const { hot: selected, control, meters } = state;
  function text(label, x, y, color, align = "left", width = 144) {
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(label, x, y, width);
  }
  c.font = "bold 13px Menlo,monospace";
  if (state.deck && control === "fx") {
    text("MASTER FX", 7, 17, "#ff935e");
    text(effects[selected].name.toUpperCase(), 7, 39, "#b2d7ff");
    text(valueText("fx", state.fx[selected]), 207, 39, "#faf9f4", "right");
    return;
  }
  if (!state.deck) {
    const channel = personalMix[selected];
    const color = graphite[selected];
    text(
      channel
        ? two(selected + 1) + " " + channel.label.toUpperCase()
        : "MY MIX",
      7,
      17,
      "#faf9f4",
    );
    if (channel && control) {
      const [name, value] = channel[control];
      // Keep the lock on screen while the value is visible.
      c.save();
      c.fillStyle = c.strokeStyle = color;
      c.lineWidth = 1.65;
      c.beginPath();
      c.arc(164, 10, 3.5, Math.PI, 0);
      c.stroke();
      c.fillRect(158.5, 10, 11, 7.5);
      c.restore();
      text(value + "%", 207, 17, "#faf9f4", "right");
      text(name.toUpperCase(), 7, 39, "#b2d7ff", "left", 119);
      c.fillStyle = "#3b444d";
      c.fillRect(133, 31, 74, 7);
      c.fillStyle = color;
      c.fillRect(133, 31, (74 * value) / 100, 7);
    } else if (channel) {
      text("OPEN", 207, 17, color, "right");
      text(channel.preview.toUpperCase(), 7, 39, "#b2d7ff", "left", 200);
    } else {
      text("FIXED", 207, 17, "#ff8b52", "right");
      text("CHOOSE A SECTION", 7, 39, "#b2d7ff");
      text("↓", 207, 39, "#b2d7ff", "right");
    }
    return;
  }
  text(
    selected < 0 ? "MIX + FX" : "CHANNEL " + two(selected + 1),
    7,
    17,
    "#faf9f4",
  );
  text(
    selected < 0 ? (state.synced ? bpm + " BPM" : mixer.name) : "AUDIO",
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
    text("TAP TO PLAY", 7, 39, "#b2d7ff");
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
