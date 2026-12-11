"use strict";
const assert = require("node:assert/strict");
const {chromium} = require("playwright");

const base = "http://127.0.0.1:3000/RePubReader/alpess/game/archive/";
const key = "alpess-archive-reka-v1";

async function check(browser, viewport) {
  const context = await browser.newContext({viewport});
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(base + "reka/");
    await page.locator("#locked").waitFor({state: "visible"});
    assert.equal(await page.locator("#record").isVisible(), false);
    await page.goto(base + "grammar/");
    await page.locator("#locked").waitFor({state: "visible"});
    await page.evaluate(() => {
      localStorage.setItem("alpess-training-v1", JSON.stringify({completed: 6, index: 5, drafts: {}}));
      for (const key of ["alpess-archive-v1", "alpess-archive-chronology-v1"]) {
        localStorage.setItem(key, JSON.stringify({complete: true, draft: null}));
      }
      localStorage.setItem("alpess-archive-numerals-excerpt-v1", "true");
      localStorage.setItem("alpess-archive-numerals-v1", JSON.stringify({complete: false, draft: null}));
    });
    await page.goto(base + "numerals/");
    await page.locator("#record").waitFor({state: "visible"});
    assert.equal(await page.locator("#next-record").isVisible(), false);
    await page.goto(base + "reka/");
    await page.locator("#locked").waitFor({state: "visible"});
    // Simulate an existing save made by the earlier release.
    await page.evaluate(() => localStorage.setItem("alpess-archive-numerals-v1", JSON.stringify({complete: true, draft: null})));
    await page.goto(base + "numerals/");
    await page.locator("#next-record").waitFor({state: "visible"});
    await page.locator("#next-record").click();
    await page.waitForURL(base + "reka/");
    await page.locator("#record").waitFor({state: "visible"});
    assert.equal(await page.locator("#order li").count(), 8);
    assert.equal(await page.locator("#retained tr").count() + await page.locator("#excluded tr").count(), 8);
    assert.equal(await page.locator("#document-directory [aria-current=page] .directory-id").textContent(), "REK-04");
    assert.equal(await page.locator("html").getAttribute("data-code-script"), "ardia-segment");
    for (const script of ["latin", "ardia-standard", "ardia-segment"]) {
      await page.locator("[data-script-select]").selectOption(script);
      assert.equal(await page.locator("html").getAttribute("data-code-script"), script);
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    const starter = await page.locator("#code").inputValue();
    await page.locator("#run").click();
    await page.waitForFunction(() => !document.getElementById("run").disabled, null, {timeout: 60000});
    assert.match(await page.locator("#run-status").textContent(), /原目録の順/);
    assert.equal(await page.locator("#archive-completed").isVisible(), false);
    const body = [
      "    suç number we order:",
      "        jetanen fragment = -1",
      "        ma number we retained:",
      "            fragment = retained[number]",
      "        ma number we excluded:",
      "            fragment = excluded[number]",
      "        zēloma(fragment)",
    ].join("\n");
    const source = starter.replace("    ()", body);
    assert.notEqual(source, starter);
    await page.locator("#code").fill(source);
    await page.reload();
    await page.locator("#record").waitFor({state: "visible"});
    assert.equal(await page.locator("#code").inputValue(), source);
    await page.locator("#run").click();
    await page.locator("#archive-completed").waitFor({state: "visible", timeout: 60000});
    assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).complete, key), true);
    assert.equal((await page.locator("#stdout").textContent()).trim().split("\n").length, 8);
    const restored = (await page.locator("#stdout").textContent()).trim().split("\n").map(Number);
    await page.reload();
    await page.locator("#archive-completed").waitFor({state: "visible"});
    assert.equal(await page.locator("#code").inputValue(), source);
    assert.equal(await page.locator("#document-directory [aria-current=page] .directory-state").textContent(), "照合済");
    await page.locator("#next-record").waitFor({state: "visible"});
    await page.locator("#next-record").click();
    await page.waitForURL(base + "grammar/");
    await page.locator("#record").waitFor({state: "visible"});
    assert.equal(await page.locator("#grammar-rows tr").count(), 8);
    assert.equal(await page.locator("#document-directory [aria-current=page] .directory-id").textContent(), "GRM-05");
    const initial = await page.locator("#code").inputValue();
    await page.locator("#run").click();
    await page.waitForFunction(() => !document.getElementById("run").disabled, null, {timeout: 60000});
    assert.equal(await page.locator("#archive-completed").isVisible(), false);
    const solved = initial.replace("    brefen 0", "    ma verb == (stem + \"e\"):\n        ma object == (dative):\n            brefen 1\n    ma verb == (\"l'\" + stem + \"aðt\"):\n        ma object == (\"er \" + noun):\n            brefen 2\n    ma verb == (\"eð\" + stem + \"t\"):\n        ma object == (dative):\n            brefen 3\n    ma verb == (stem):\n        ma object == (\"er \" + noun):\n            brefen 4\n    ma verb == (\"ll'\" + stem + \"aðt\"):\n        ma object == (\"er \" + genitive):\n            brefen 5\n    ma verb == (\"eð\" + stem + \"till\"):\n        ma object == (dative):\n            brefen 6\n    brefen 0")
      .replace(/sace order = \[[^\]]+\]/, "sace order = [" + restored.join(", ") + "]");
    await page.locator("#code").fill(solved);
    await page.reload();
    await page.locator("#record").waitFor({state: "visible"});
    assert.equal(await page.locator("#code").inputValue(), solved);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
    await page.locator("#run").click();
    await page.locator("#archive-completed").waitFor({state: "visible", timeout: 60000});
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("alpess-archive-grammar-v1")).complete), true);
    const lines = (await page.locator("#stdout").textContent()).trim().split("\n").map(Number);
    assert.deepEqual(lines.filter((_, i) => i % 2 === 0), restored);
    await page.reload();
    await page.locator("#archive-completed").waitFor({state: "visible"});
    console.log("GRM-05 browser checks passed:", viewport.width, "x", viewport.height);
    assert.deepEqual(errors, []);
    console.log("REK-04 browser checks passed:", viewport.width, "x", viewport.height);
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({headless: true});
  try {
    await check(browser, {width: 1280, height: 900});
    await check(browser, {width: 390, height: 844});
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
