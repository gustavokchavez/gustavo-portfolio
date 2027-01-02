import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { JSDOM, VirtualConsole } from "jsdom";
import { build } from "vite";
import {
  headings,
  work,
  mixer,
  interests,
  personalMix,
} from "../src/portfolio.js";

// Render the app in a simulated DOM without a GPU. Drawing commands are
// stubbed here, but the app, fallback geometry and event listeners run.
test("explore sections, flip, re-center and run the audio desk", async (t) => {
  const result = await build({
    logLevel: "error",
    build: {
      write: false,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  });
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", (e) => errors.push(e.message));
  virtualConsole.on("error", (e) => errors.push(String(e)));
  const { window: w } = new JSDOM('<main id="root"></main>', {
    runScripts: "outside-only",
    pretendToBeVisual: true,
    virtualConsole,
  });
  t.after(() => w.close());
  const doc = w.document;
  w.IntersectionObserver = w.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  const motion = Object.assign(new w.EventTarget(), {
    matches: true,
    addListener() {},
    removeListener() {},
  });
  w.matchMedia = () => motion;
  function reduceMotion(matches) {
    motion.matches = matches;
    motion.dispatchEvent(new w.Event("change"));
  }
  w.HTMLElement.prototype.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 390,
    height: 844,
  });
  w.HTMLElement.prototype.setPointerCapture = () => {};
  const drawn = new Set();
  const poses = new Set();
  const context = new Proxy(
    {
      fillText: (label) => drawn.add(label),
      measureText: (label) => ({ width: label.length * 9 }),
      transform: (a, b, c, d) => poses.add([a, b, c, d].join(",")),
    },
    { get: (target, key) => target[key] || (() => ({ addColorStop() {} })) },
  );
  w.HTMLCanvasElement.prototype.getContext = (name) =>
    name === "2d" ? context : null;
  if (!w.HTMLDialogElement.prototype.showModal) {
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new w.Event("close"));
    };
  }
  w.eval(result.output.find((o) => o.type === "chunk").code);
  const one = (s) => doc.querySelector(s),
    all = (s) => Array.from(doc.querySelectorAll(s));
  async function until(check) {
    for (let i = 0; i < 100; i++) {
      assert.deepEqual(errors, []);
      if (check()) return;
      await wait(15);
    }
    assert.fail("Expected " + String(check));
  }
  await until(() => one(".enter"));
  assert.match(one(".phrase").textContent, /Gustavo/);
  assert.match(
    one(".intro-copy").textContent,
    /data product governance at Salesforce/,
  );
  assert.ok(
    one(".intro-copy").textContent.endsWith(
      "I also DJ, so I built a mixer you can play with.",
    ),
  );
  assert.deepEqual(
    all(".paths .enter").map((b) => b.textContent.replace("→", "").trim()),
    ["See my work", "Play the mixer"],
  );
  one(".work-path").click();
  await until(() => one(".foot .try-mixer"));
  assert.equal(one(".top .sound"), null);
  assert.equal(one(".story"), null);
  assert.equal(one(".frame").inert, false);
  assert.equal(one(".work-mode").textContent, "Portfolio");
  assert.match(one(".try-mixer").textContent, /Try the mixer with real music/);
  assert.equal(one(".tracks"), null);
  assert.equal(all(".key.inspect:not([hidden])").length, 9);
  assert.equal(all("input.key:not([hidden])").length, 0);
  assert.deepEqual(headings, ["Work", "Projects", "Interests"]);

  const pointer = (el, type, x, y) =>
    el.dispatchEvent(
      Object.assign(new w.Event(type, { bubbles: true, cancelable: true }), {
        pointerId: 1,
        isPrimary: true,
        clientX: x,
        clientY: y,
        button: 0,
      }),
    );
  const key = (k) =>
    doc.dispatchEvent(
      new w.KeyboardEvent("keydown", { key: k, bubbles: true }),
    );
  const click = (sel) => one(sel).click();
  const pads = () => all(".key.pad:not([hidden])");
  await until(
    () =>
      one(".instrument").dataset.renderer === "canvas" &&
      !one(".channels").hidden,
  );
  assert.deepEqual(
    pads().map((el) => el.getAttribute("aria-label")),
    headings,
  );
  assert.ok(drawn.has("GC-18"));
  assert.equal(mixer.name, "GC-18");
  const verifyColumns = () => {
    const centerX = (el) =>
      parseFloat(el.style.left) + parseFloat(el.style.width) / 2;
    for (const kind of ["pan", "tone", "levels"]) {
      const row = all(".key." + kind + ":not([hidden])");
      assert.equal(row.length, pads().length);
      row.forEach((el, i) =>
        assert.ok(Math.abs(centerX(el) - centerX(pads()[i])) < 6),
      );
    }
  };
  verifyColumns();
  for (const kind of ["pan", "tone", "levels"]) {
    for (const [i, control] of all(".inspect." + kind).entries()) {
      const [name, score] = personalMix[i][kind];
      const label = headings[i] + ", " + name + " " + score + "%, fixed";
      assert.equal(control.getAttribute("aria-label"), label);
      drawn.clear();
      if (kind === "pan") pointer(control, "pointerenter", 10, 10);
      else if (kind === "tone") control.focus();
      else control.click();
      await until(
        () => drawn.has(name.toUpperCase()) && drawn.has(score + "%"),
      );
      pointer(control, "pointerdown", 120, 220);
      pointer(control, "pointermove", 120, 540);
      pointer(control, "pointerup", 120, 540);
      assert.equal(control.getAttribute("aria-label"), label);
      assert.equal(one(".story"), null);
    }
  }
  for (const [i, pad] of pads().entries()) {
    drawn.clear();
    pointer(pad, "pointerenter", 0, 0);
    await until(
      () =>
        drawn.has(personalMix[i].preview.toUpperCase()) && drawn.has("OPEN"),
    );
  }
  const stage = one(".stage");
  function flick() {
    pointer(stage, "pointerdown", 100, 80);
    pointer(stage, "pointermove", 160, 80);
    pointer(stage, "pointerup", 160, 80);
    pointer(stage, "lostpointercapture", 160, 80);
  }
  // Below the angle that hides the controls, only a throw should hide them.
  flick();
  await wait(75);
  assert.equal(one(".channels").hidden, false);
  click(".center");
  await wait(50);
  reduceMotion(false);
  poses.clear();
  flick();
  await until(() => one(".channels").hidden && poses.size > 2);
  pointer(stage, "pointerdown", 180, 100);
  pointer(stage, "pointerup", 180, 100);
  poses.clear();
  await wait(110);
  assert.ok(poses.size <= 1, "catching the case stops the throw");
  flick();
  await until(() => one(".channels").hidden);
  click(".center");
  await until(() => !one(".channels").hidden);
  reduceMotion(true);
  pointer(stage, "pointerdown", 50, 80);
  pointer(stage, "pointermove", 339, 80);
  pointer(stage, "pointerup", 339, 80);
  await until(() => one(".channels").hidden);
  await wait(100);
  assert.equal(one(".channels").hidden, true);
  click(".center");
  await until(() => !one(".channels").hidden);
  click(".rotate");
  await until(() => one(".channels").hidden);
  click(".center");
  await until(() => !one(".channels").hidden);
  assert.equal(one(".story"), null);
  pads()[0].click();
  await until(() => one(".identity h1")?.textContent === "Salesforce");
  assert.equal(all(".cue").length, 5);
  assert.equal(one(".cue[aria-pressed=true]").classList.contains("long"), true);
  const current = work.at(-1);
  assert.equal(all(".topics button").length, 4);
  for (const [i, topic] of current.topics.entries()) {
    all(".topics button")[i].click();
    await until(() => one(".notes h2").textContent === topic.title);
    assert.equal(one(".identity .summary").textContent, current.summary);
    assert.equal(one(".notes p").textContent, topic.body);
    assert.equal(
      one(".topics button[aria-pressed=true]").textContent,
      topic.label,
    );
    assert.equal(one(".notes output"), null);
  }
  for (const [i, item] of work.entries()) {
    all(".cue")[i].click();
    await until(() => one(".identity p").textContent === item.role);
    assert.equal(
      one(".notes h2").textContent,
      item.topics?.[0].title ?? item.title,
    );
  }
  key("ArrowLeft");
  await until(() => one(".identity h1").textContent === "GSD&M");
  click(".back");
  await until(() => !one(".story") && !one(".channels").hidden);
  pads()[1].click();
  await until(() => one(".rack"));
  assert.equal(one(".rack-head strong").textContent, "GC-18");
  assert.match(one(".lcd article p").textContent, /18 was my soccer number/);
  assert.equal(one(".project-actions a").href, mixer.url);
  assert.equal(one('[aria-label="Select a project"]'), null);
  assert.deepEqual(
    all(".pads button span").map((el) => el.textContent),
    ["Idea", "Design", "Build"],
  );
  for (const [i, note] of mixer.notes.entries()) {
    all(".pads button")[i].click();
    await until(() => one("h1").textContent === note.title);
    assert.equal(one(".lcd article p").textContent, note.body);
  }
  key("ArrowRight");
  await until(() => one(".lcd h1").textContent === mixer.notes[0].title);
  key("Escape");
  await until(() => !one(".story"));
  pads()[2].click();
  await until(() => one(".platter"));
  assert.equal(one(".chapter-no").textContent, "03 / 03");
  assert.equal(one(".story").getAttribute("aria-label"), "Interests");
  assert.equal(one(".interest-header h1").textContent, "Off the clock");
  const wheel = one(".platter");
  assert.deepEqual(
    all(".interest-row").map((row) => [
      row.querySelector("strong").textContent,
      row.style.getPropertyValue("--accent"),
    ]),
    [
      ["DJing", "#5097ff"],
      ["Soccer", "#ff444b"],
      ["Running", "#49c982"],
      ["Texas Athletics", "#bf5700"],
    ],
  );
  const selected = (i) =>
    one(".interest-select[aria-pressed=true] strong")?.textContent ===
      interests[i].label &&
    wheel.getAttribute("aria-valuetext") === interests[i].label &&
    one(".interests-view").style.getPropertyValue("--accent") ===
      interests[i].color &&
    one(".platter .label b").textContent === interests[i].stamp;
  assert.deepEqual(
    all(".interest-fact > span").map((el) => el.textContent),
    interests.map((item) => item.body),
  );
  assert.deepEqual(
    all(".profile").map((el) => el.href),
    [
      "https://open.spotify.com/user/gustavokchavez",
      "https://www.strava.com/athletes/128219477",
    ],
  );
  const albums = interests.filter((item) => item.photos?.length);
  assert.equal(all(".photos").length, albums.length);
  assert.ok(selected(0));
  const viewerKey = (key) =>
    one(".photo-viewer[open] button").dispatchEvent(
      new w.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  for (const [i, { photos, album, label }] of albums.entries()) {
    const gallery = all(".photos")[i];
    assert.equal(gallery.getAttribute("aria-label"), album ?? label);
    assert.equal(
      gallery.querySelectorAll(".photo-preview").length,
      Math.min(4, photos.length),
    );
    assert.equal(one(".photo-stage img"), null);
    gallery.querySelector(".photo-preview").click();
    const showing = (photo) =>
      one(".photo-viewer[open] .photo-stage img")?.getAttribute("src") ===
      photo.src;
    await until(() => showing(photos[0]));
    assert.equal(one(".photo-stage img").alt, photos[0].alt);
    if (photos.length === 1) {
      assert.equal(one(".photo-nav"), null);
      click('[aria-label="Close gallery"]');
    } else {
      const strip = all(".photo-strip button");
      assert.equal(strip.length, photos.length);
      viewerKey("ArrowLeft");
      await until(() => showing(photos.at(-1)));
      assert.equal(strip.at(-1).getAttribute("aria-current"), "true");
      const area = one(".photo-stage");
      pointer(area, "pointerdown", 230, 80);
      pointer(area, "pointerup", 100, 85);
      await until(() => showing(photos[0]));
      click('[aria-label="Next photo"]');
      await until(() => showing(photos[1]));
      strip[0].click();
      await until(() => showing(photos[0]));
      viewerKey("Escape");
    }
    await until(() => !one(".photo-viewer[open]") && !one(".photo-stage"));
    assert.ok(selected(0), "Gallery controls leave the jogwheel in place");
  }
  pointer(wheel, "pointerdown", 335, 422);
  pointer(wheel, "pointermove", 195, 562);
  pointer(wheel, "pointerup", 195, 562);
  await until(() => selected(1));
  pointer(wheel, "pointerdown", 195, 562);
  pointer(wheel, "pointermove", 335, 422);
  pointer(wheel, "pointerup", 335, 422);
  await until(() => selected(0));
  key("ArrowLeft");
  await until(() => selected(3));
  all(".interest-select")[2].click();
  await until(() => selected(2));
  wheel.dispatchEvent(
    new w.KeyboardEvent("keydown", { key: "Home", bubbles: true }),
  );
  await until(() => selected(0));
  click('[aria-label="Next interest"]');
  await until(() => selected(1));
  reduceMotion(false);
  const rotor = one(".jog-rotor");
  pointer(wheel, "pointerdown", 335, 422);
  pointer(wheel, "pointermove", 195, 562);
  pointer(wheel, "pointerup", 195, 562);
  await until(() => wheel.classList.contains("hold"));
  const startAngle = rotor.style.transform;
  await until(() => rotor.style.transform !== startAngle);
  pointer(wheel, "pointerdown", 335, 422);
  await wait(50);
  const caught = rotor.style.transform;
  await wait(70);
  assert.equal(rotor.style.transform, caught);
  pointer(wheel, "pointerup", 335, 422);
  await until(() => !wheel.classList.contains("hold"));
  pointer(wheel, "pointerdown", 335, 422);
  pointer(wheel, "pointermove", 195, 282);
  pointer(wheel, "pointerup", 195, 282);
  await until(() => wheel.classList.contains("hold"));
  all(".interest-select")[3].click();
  await until(() => selected(3) && !wheel.classList.contains("hold"));
  await wait(90);
  assert.ok(selected(3), "choosing an interest cancels the throw");
  reduceMotion(true);
  assert.equal(all(".interest-row").length, 4);
  click(".back");
  await until(() => !one(".story"));
  drawn.clear();
  click(".foot .try-mixer");
  await until(
    () => one(".tracks") && pads().length === 4 && !one(".channels").hidden,
  );
  await until(() => drawn.has("GC-18"));
  assert.equal(all("input.key:not([hidden])").length, 15);
  verifyColumns();
  assert.equal(all(".inspect:not([hidden])").length, 0);
  assert.ok(
    all("input.key.pan,input.key.tone").every((el) => el.value === "500"),
  );
  assert.equal(one("input.key.levels").value, "780");
  const tone = one("input.key.tone");
  pointer(tone, "pointerdown", 100, 150);
  pointer(tone, "pointermove", 100, 62);
  pointer(tone, "lostpointercapture", 100, 62);
  assert.match(tone.getAttribute("aria-valuetext"), /^HP /);
  tone.dispatchEvent(new w.MouseEvent("dblclick", { bubbles: true }));
  assert.equal(tone.value, "500");
  assert.equal(tone.getAttribute("aria-valuetext"), "Open");
  const f = one("input.key.levels");
  pointer(f, "pointerdown", 120, 220);
  pointer(f, "pointermove", 120, 540);
  pointer(f, "lostpointercapture", 120, 540);
  assert.equal(f.getAttribute("aria-valuetext"), "Mute");

  assert.equal(one(".try-mixer"), null);
  assert.match(one(".sound").textContent, /Portfolio/);
  assert.equal(all(".strip input[type=file]").length, 4);
  assert.deepEqual(
    all(".strip .launch b").map((el) => el.textContent),
    [
      "Warehouse Semaphore",
      "Gravel Groove Engine",
      "Bolt Cutter Bounce",
      "Rubber Floor",
    ],
  );
  assert.match(one(".tempo").textContent, /127 BPM/);
  assert.equal(all(".credits a").length, 5);
  assert.equal(all(".strip [aria-pressed=true]").length, 0);

  const knobs = all("input.key.fx:not([hidden])");
  assert.deepEqual(
    knobs.map((el) => el.getAttribute("aria-label")),
    ["Echo", "Room", "Drive"],
  );
  assert.ok(knobs.every((el) => el.value === "0"));
  for (const dial of knobs) {
    pointer(dial, "pointerdown", 75, 150);
    pointer(dial, "pointermove", 75, 80);
    pointer(dial, "lostpointercapture", 75, 80);
    await until(() => dial.value === "500");
    assert.equal(dial.getAttribute("aria-valuetext"), "50%");
    await until(() => drawn.has("50%"));
    dial.dispatchEvent(new w.MouseEvent("dblclick", { bubbles: true }));
    assert.equal(dial.value, "0");
  }
  knobs[0].value = "380";
  knobs[0].dispatchEvent(new w.Event("input", { bubbles: true }));
  assert.equal(knobs[0].getAttribute("aria-valuetext"), "38%");
  click(".resetFX");
  assert.equal(knobs[0].value, "0");
  assert.equal(f.value, "0", "Reset FX leaves channel levels alone");
  click(".sound");
  await until(() => one(".try-mixer") && !one(".inspect").hidden);
  assert.equal(all("input.key:not([hidden])").length, 0);
  drawn.clear();
  one(".inspect.levels").click();
  await until(
    () => drawn.has("INFLUENCE") && drawn.has(personalMix[0].levels[1] + "%"),
  );
  assert.ok(drawn.has("GC-18"));
  assert.equal(pads().length, 3);
  verifyColumns();
  pads()[1].click();
  await until(() => one(".project-actions button"));
  click(".project-actions button");
  await until(
    () => !one(".story") && one(".tracks") && !one("input.key.levels").hidden,
  );
  assert.equal(one(".pause"), null);
  assert.equal(one("input.key.levels").getAttribute("aria-valuetext"), "Mute");
  knobs[1].value = "450";
  knobs[1].dispatchEvent(new w.Event("input", { bubbles: true }));
  click(".reset-mix");
  assert.equal(knobs[1].value, "0");
  assert.equal(f.value, "780");
  click(".home");
  await until(() => one(".play-path"));
  click(".play-path");
  await until(
    () => one(".tracks") && pads().length === 4 && !one(".channels").hidden,
  );
  assert.ok(
    all(".key.pad").every(
      (el, i) =>
        el.getAttribute("aria-label") === "Play or pause channel " + (i + 1),
    ),
  );
  assert.ok(
    all("input.key.pan,input.key.tone").every((el) => el.value === "500"),
  );
  assert.ok(all("input.key.fx").every((el) => el.value === "0"));
  key("Escape");
  await until(() => one(".try-mixer") && pads().length === 3);
  assert.deepEqual(
    pads().map((el) => el.getAttribute("aria-label")),
    headings,
  );
  click(".home");
  await until(() => one(".work-path"));
  assert.deepEqual(errors, []);
});
