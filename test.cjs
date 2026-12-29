const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const projects = require("./projects.json");
const systemFonts = process.env.SYSTEM_FONTS === "1";
const baseURL = systemFonts ? "http://127.0.0.1:8082" : "http://127.0.0.1:8081";
const errors = [];
async function run(browser) {
  for (const colorScheme of ["light", "dark"]) {
    const page = await browser.newPage({ baseURL, colorScheme });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (!r.ok() && r.status() !== 304) errors.push(r.url());
    });
    let plates = [];
    page.on("request", (r) => {
      if (r.url().endsWith(".webp")) plates.push(r.url().split("/").pop());
    });
    for (const width of [1536, 320, 390, 768, 960, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: 1024 });
      for (const route of ["/", "/projects/", "/404.html"]) {
        if (route === "/404.html" && width !== 1536) continue;
        plates = [];
        await page.goto(route);
        const result = await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((i) => i.decode()));
          const map = document.querySelector(".map");
          if (map) {
            const img = new Image();
            img.src = getComputedStyle(map).backgroundImage.slice(5, -2);
            await img.decode();
          }
          const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
          const links = [...document.links].map((el) =>
            el.getAttribute("href"),
          );
          const targets = [...document.querySelectorAll(".pin,.duck button")];
          const boxes = targets.map((el) => {
            const rect = el.getBoundingClientRect();
            const extra = getComputedStyle(el, "::before");
            const w = Math.max(rect.width, parseFloat(extra.width) || 0);
            const h = Math.max(rect.height, parseFloat(extra.height) || 0);
            return new DOMRect(
              rect.x + (rect.width - w) / 2,
              rect.y + (rect.height - h) / 2,
              w,
              h,
            );
          });
          return {
            valid:
              (!map ||
                (document.querySelector(".duck img").width ===
                  (innerWidth <= 530 ? 20 : innerWidth <= 1100 ? 26 : 38) &&
                  boxes.at(-1).height >= 44 &&
                  boxes.at(-1).width >= 44)) &&
              ids.length === new Set(ids).size &&
              document.querySelectorAll("h1").length === 1 &&
              !!document.title &&
              !!document.querySelector("meta[name=description]") &&
              [...document.images].every((i) => i.hasAttribute("alt")),
            links,
            overflow: document.documentElement.scrollWidth - innerWidth,
            fonts: [...document.fonts].filter((f) => f.status === "loaded")
              .length,
            rows: [...document.querySelectorAll(".index a")].map((a) => [
              a.href,
              a.innerText.replace(/\s+/g, " "),
            ]),
            pins: targets.slice(0, -1).map((a) => [a.href, a.ariaLabel]),
            hit: boxes.every(
              (r, i) =>
                document
                  .elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
                  ?.closest("button,a") === targets[i] &&
                boxes.every(
                  (s, j) =>
                    i === j ||
                    s.left >= r.right ||
                    s.right <= r.left ||
                    s.top >= r.bottom ||
                    s.bottom <= r.top,
                ),
            ),
            current: document
              .querySelector("[aria-current]")
              ?.getAttribute("href"),
          };
        });
        const key = width + " " + route + " " + colorScheme;
        if (
          !result.valid ||
          result.overflow ||
          !result.hit ||
          result.fonts !== (systemFonts ? 0 : 3)
        )
          errors.push([key, result]);
        assert.deepEqual(result.links, [
          "/",
          "/",
          "/projects/",
          "https://research.getmoist.dev/",
          ...Array(route === "/" ? 2 : route === "/projects/" ? 1 : 0)
            .fill(projects.map((p) => p.url))
            .flat(),
        ]);
        assert.equal(result.current, route === "/404.html" ? undefined : route);
        if (route != "/404.html")
          assert.deepEqual(
            result.rows,
            projects.map((p) => [
              p.url,
              p.number + " " + p.name + " " + p.description,
            ]),
          );
        if (route === "/")
          assert.deepEqual(
            result.pins,
            projects.map((p) => [p.url, p.number + " " + p.name]),
          );
        assert.deepEqual(
          plates,
          route === "/"
            ? [colorScheme === "dark" ? "night.webp" : "day.webp"]
            : [],
        );
        await page.screenshot({
          path:
            "screenshots/" +
            colorScheme +
            "-" +
            width +
            "-" +
            (route === "/" ? "map" : route.split("/")[1]) +
            ".png",
          fullPage: true,
        });
      }
    }
    const duck = page.locator(".duck button");
    await page.goto("/");
    await duck.click();
    for (const [key, state] of [
      ["Escape", false],
      ["Space", true],
      ["Enter", false],
      ["Enter", true],
      ["Tab", false],
    ]) {
      await page.keyboard.press(key);
      assert.equal(await page.locator("output").isVisible(), state);
    }
    await page.locator("#theme").click();
    await page.click('nav a[href="/projects/"]');
    await page.reload();
    assert.equal(
      (await page.locator("html").getAttribute("class")) === "dark",
      colorScheme === "light",
    );
    await page.locator("#theme").press("Escape");
    assert.equal(
      (await page.locator("html").getAttribute("class")) === "dark",
      colorScheme === "dark",
    );
    await page.close();
  }
  for (const javaScriptEnabled of [true, false]) {
    const p = await browser.newPage({
      baseURL,
      javaScriptEnabled,
      viewport: { width: 640, height: 450 },
      deviceScaleFactor: 2,
    });
    await p.addInitScript(() =>
      Object.defineProperty(window, "localStorage", {
        get() {
          throw Error("denied");
        },
      }),
    );
    for (const route of ["/", "/projects/"]) {
      await p.goto(route);
      assert.equal(await p.locator(".index a").count(), 5);
      assert.equal(await p.isVisible("#theme"), javaScriptEnabled);
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        640,
      );
      if (route === "/") {
        assert.equal(await p.isVisible(".duck button"), javaScriptEnabled);
        assert.equal(await p.isVisible(".duck img"), true);
        assert.equal(await p.locator(".pin").count(), 5);
      }
      for (const colorScheme of ["dark", "light"]) {
        await p.emulateMedia({ colorScheme });
        await p.waitForFunction(
          (dark) =>
            getComputedStyle(document.body).backgroundColor ===
            (dark ? "rgb(40, 40, 40)" : "rgb(251, 241, 199)"),
          colorScheme === "dark",
        );
      }
      await p.keyboard.press("Tab");
      await p.keyboard.press("Tab");
      await p.keyboard.press("Tab");
      assert.equal(
        await p.evaluate(() => document.activeElement.textContent),
        "Index",
      );
      if (javaScriptEnabled) await p.locator("#theme").press("Enter");
    }
    const missing = await p.goto("/no/such/path/");
    assert.equal(missing.status(), 404);
    assert.equal(await p.locator("h1").innerText(), "Page not found.");
    assert.equal(
      await p.locator("header").evaluate((el) => getComputedStyle(el).display),
      "flex",
    );
    await p.route("**/*", (route) =>
      route.request().resourceType() === "image"
        ? route.abort()
        : route.continue(),
    );
    for (const route of ["/", "/projects/"]) {
      await p.goto(route);
      assert.equal(
        await p.locator(".index a:visible").count(),
        projects.length,
      );
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
}
chromium
  .launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" })
  .then(async (b) => {
    try {
      await run(b);
      console.log("Checks passed");
    } finally {
      await b.close();
    }
  });
