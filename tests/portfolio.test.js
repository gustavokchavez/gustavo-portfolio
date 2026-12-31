import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { JSDOM, VirtualConsole } from "jsdom";
import { build } from "vite";
import { headings, work, projects, interests } from "../src/portfolio.js";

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
  w.matchMedia = () => ({
    matches: true,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  w.HTMLElement.prototype.getBoundingClientRect = () => ({
    left: 0,
    top: 0,
    width: 390,
    height: 844,
  });
  w.HTMLElement.prototype.setPointerCapture = () => {};
  const context = new Proxy(
    {},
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
  one(".enter").click();
  await until(() => one(".sound"));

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
  const stage = one(".stage");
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
  const f = one(".key.levels");
  pointer(f, "pointerdown", 120, 220);
  pointer(f, "pointermove", 120, 540);
  pointer(f, "lostpointercapture", 120, 540);
  assert.equal(f.getAttribute("aria-valuetext"), "Mute");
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
  for (const [i, p] of projects.entries()) {
    all(".pads button")[i].click();
    await until(() => one("h1").textContent === p.name);
    all(".banks button")[2].click();
    await until(() => one("article p").textContent === p.notes[2]);
  }
  key("Escape");
  await until(() => !one(".story"));
  pads()[2].click();
  await until(() => one(".platter"));
  const wheel = one(".platter");
  const selected = (i) =>
    one(".interest-select[aria-pressed=true] strong")?.textContent ===
      interests[i].label &&
    wheel.getAttribute("aria-valuetext") === interests[i].label &&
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
    assert.ok(selected(0), "Gallery controls leave the record in place");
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
  assert.equal(all(".interest-row").length, 4);
  click(".back");
  await until(() => !one(".story"));
  click(".sound");
  await until(() => pads().length === 4);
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

  assert.equal(one(".key.levels").getAttribute("aria-valuetext"), "Mute");
  const input = one(".send input");
  Object.getOwnPropertyDescriptor(
    w.HTMLInputElement.prototype,
    "value",
  ).set.call(input, "38");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await until(() => one(".send output").textContent === "38%");
  click(".legend button");
  await until(() => one(".send output").textContent === "0%");
  click(".sound");
  await until(() => pads().length === 3);
  click(".home");
  await until(() => one(".enter"));
  assert.deepEqual(errors, []);
});
