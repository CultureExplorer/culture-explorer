/**
 * Compare Leaflet container points with MapLibre projections on the world maps.
 * Usage: node scripts/check-world-map-alignment.mjs [baseUrl]
 * Requires puppeteer-core and Chrome. Exits non-zero if any city is more than 3px off.
 */
import puppeteer from "puppeteer-core";

const base = process.argv[2] || "http://localhost:4321";
const chrome = process.env.CHROME_PATH || "/usr/bin/google-chrome";
const widths = [390, 768, 1100, 1280, 1920];
const pages = [
  ["homepage", "/", "#home-journeys-map"],
  ["journeys", "/journeys/", "#journeys-map"],
];

function measure(selector) {
  const el = document.querySelector(selector);
  const map = el && el._ceMap;
  if (!map) return { error: "map missing" };
  let gl = null;
  map.eachLayer((layer) => {
    if (layer.getMaplibreMap) gl = layer.getMaplibreMap();
  });
  if (!gl) return { error: "vector map missing", basemap: map._ceBasemap || null };
  const canvas = gl.getCanvas();
  const canvasRect = canvas.getBoundingClientRect();
  const mapRect = el.getBoundingClientRect();
  const offsetX = canvasRect.left - mapRect.left;
  const offsetY = canvasRect.top - mapRect.top;
  const points = [
    ["San Francisco", 37.7793, -122.4193],
    ["New York", 40.7128, -74.006],
    ["Rome", 41.9028, 12.4964],
    ["Kyoto", 35.0116, 135.7681],
  ].map(([name, lat, lon]) => {
    const leaflet = map.latLngToContainerPoint([lat, lon]);
    const projected = gl.project([lon, lat]);
    const dx = projected.x + offsetX - leaflet.x;
    const dy = projected.y + offsetY - leaflet.y;
    return { name, dx, dy, off: Math.hypot(dx, dy) };
  });
  const bounds = map.getBounds();
  return {
    basemap: map._ceBasemap || null,
    zoom: map.getZoom(),
    minZoom: map.getMinZoom(),
    glZoom: gl.getZoom(),
    canvas: [canvas.clientWidth, canvas.clientHeight],
    container: [el.clientWidth, el.clientHeight],
    west: bounds.getWest(),
    east: bounds.getEast(),
    points,
  };
}

async function ready(page, selector) {
  await page.waitForFunction(
    (selector) => {
      const el = document.querySelector(selector);
      const map = el && el._ceMap;
      if (!map) return false;
      let gl = null;
      map.eachLayer((layer) => {
        if (layer.getMaplibreMap) gl = layer.getMaplibreMap();
      });
      return Boolean(gl && gl.isStyleLoaded && gl.isStyleLoaded() && map._ceBasemap === "vector");
    },
    { timeout: 25000 },
    selector,
  );
}

async function sample(page, selector, label) {
  const result = await page.evaluate(measure, selector);
  const worst = result.points ? Math.max(...result.points.map((point) => point.off)) : Infinity;
  const failed = !result.points || result.points.some((point) => point.off > 3);
  console.log(JSON.stringify({ label, worst: Number(worst.toFixed(2)), failed, ...result }));
  return failed;
}

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  args: ["--no-sandbox", "--disable-gpu"],
});

let failures = 0;
try {
  for (const width of widths) {
    const page = await browser.newPage();
    await page.setViewport({ width, height: width < 500 ? 844 : 900 });
    for (const [name, path, selector] of pages) {
      await page.setViewport({ width, height: width < 500 ? 844 : 900 });
      await page.goto(base + path, { waitUntil: "networkidle2", timeout: 60000 });
      await page.evaluate((selector) => {
        document.querySelector(selector)?.scrollIntoView({ block: "center" });
      }, selector);
      await ready(page, selector);
      if (await sample(page, selector, `${name}@${width} initial`)) failures += 1;

      await page.evaluate((selector) => {
        const map = document.querySelector(selector)._ceMap;
        map.setZoom(Math.min(map.getZoom() + 1, map.getMaxZoom()), { animate: false });
      }, selector);
      await new Promise((resolve) => setTimeout(resolve, 400));
      if (await sample(page, selector, `${name}@${width} zoomed-in`)) failures += 1;

      await page.evaluate((selector) => {
        const map = document.querySelector(selector)._ceMap;
        map.setZoom(map.getMinZoom(), { animate: false });
      }, selector);
      await new Promise((resolve) => setTimeout(resolve, 400));
      if (await sample(page, selector, `${name}@${width} zoomed-out`)) failures += 1;

      const nextWidth = width >= 1100 ? 900 : width + 220;
      await page.setViewport({ width: nextWidth, height: width < 500 ? 844 : 900 });
      await new Promise((resolve) => setTimeout(resolve, 700));
      await page.evaluate((selector) => {
        document.querySelector(selector)?.scrollIntoView({ block: "center" });
        const map = document.querySelector(selector)._ceMap;
        map.invalidateSize();
      }, selector);
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (await sample(page, selector, `${name}@${width} resized-to-${nextWidth}`)) failures += 1;
    }
    await page.close();
  }
} finally {
  await browser.close();
}

if (failures) {
  console.error(`alignment failures: ${failures}`);
  process.exit(1);
}
console.log("alignment ok");
