import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { JSDOM, VirtualConsole } from "jsdom";
import { build } from "vite";
import { headings, stories } from "../src/portfolio.js";

// Render the app in a simulated DOM without a GPU. Drawing commands are
// stubbed here, but the app, fallback geometry and event listeners run.
test("pads navigate the stories independently of volume, filter and pan", async (t) => {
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
  one(".enter").click();
  await until(() => one(".sound"));
  assert.equal(one(".player").dataset.renderer, "canvas");
  assert.equal(all(".key[type=range]").length, 12);
  assert.deepEqual(
    all(".key.pad").map((el) => el.getAttribute("aria-label")),
    headings,
  );
  for (const [i, name] of headings.entries()) {
    const pad = all(".key.pad")[i];
    assert.match(pad.style.clipPath, /polygon/);
    pad.click();
    await until(() => one(".chapter")?.textContent === stories[i][0][1]);
    one(".next").click();
    await until(() => one(".chapter").textContent === stories[i][1][1]);
    const f = all(".key.levels")[i];
    f.value = 0;
    f.dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.equal(f.getAttribute("aria-valuetext"), "Mute");
    const pointer = (type, y) =>
      f.dispatchEvent(
        Object.assign(new w.Event(type, { bubbles: true, cancelable: true }), {
          pointerId: 1,
          isPrimary: true,
          clientX: 80,
          clientY: y,
          button: 0,
        }),
      );
    pointer("pointerdown", 200);
    pointer("pointermove", 0);
    pointer("lostpointercapture", 0);
    assert.equal(f.getAttribute("aria-valuetext"), "0.0 dB");
    for (const control of ["pan", "tone"]) {
      const knob = all(".key." + control)[i];
      knob.value = 230;
      knob.dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    await wait(25);
    assert.equal(one(".chapter").textContent, stories[i][1][1]);
    assert.equal(pad.getAttribute("aria-pressed"), "true");
    assert.match(one(".eyebrow").textContent, new RegExp(name));
    one(".next").click();
    await until(() => one(".chapter").textContent === stories[i][2][1]);
    if (i === 0) {
      assert.equal(one("output").textContent, "64 / 100");
      all(".sample button")[1].click();
      await until(() => one("output").textContent === "39 / 100");
    }
    one(".next").click();
    await until(() => one(".chapter").textContent === stories[i][3][1]);
    one(".all").click();
    await until(() => !one("article"));
  }
  one(".sound").click();
  await until(() => one("dialog")?.open);
  assert.equal(all("input[type=file]").length, 4);
  one("dialog header button").click();
  await until(() => !one("dialog"));
  one(".home").click();
  await until(() => one(".enter"));
  assert.deepEqual(errors, []);
});
