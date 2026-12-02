// Site icons from Burger Bro's logo, media/logo.svg (1 Dec 2026; before that the drawn badge in favicon.svg):
// /favicon.ico (16, 32, 48), /favicon-burger-bro.png and media/icon-192.png (192),
// /apple-touch-icon.png (180, on the paper colour) and media/favicon.svg (the 192 picture inside
// an SVG, because an SVG icon cannot load the logo's typeface). favicon-burger-bro.png is the stable
// Google Search favicon URL introduced with the owner's new logo on 2 Dec 2026; do not rename it.
// Run: node tools/icons.mjs   (uses the Suan Zen site's Playwright; loads Archivo Black from Google Fonts)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, "..");
const { chromium } = await import(path.resolve(site, "../../Suan Zen Omakase/site/node_modules/playwright/index.mjs"));
const svg = fs.readFileSync(path.join(site, "media/logo.svg"), "utf8").replace(/<!--[\s\S]*?-->\s*/, "");
const FONT = '<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&text=BURGEO%21&display=block" rel="stylesheet">';
const br = await chromium.launch();
async function png(size, bg, pad = 0) {
  const pg = await br.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await pg.setContent(`<html><head>${FONT}</head><body style="margin:0;background:${bg || "transparent"}"><div style="width:${size}px;height:${size}px;display:grid;place-items:center">${svg.replace("<svg", `<svg width="${size - pad * 2}" height="${size - pad * 2}"`)}</div></body></html>`);
  await pg.evaluate(() => document.fonts.ready);
  if (!(await pg.evaluate(() => document.fonts.check("49px 'Archivo Black'", "BURGEO!")))) throw new Error("Archivo Black did not load");
  const b = await pg.screenshot({ omitBackground: !bg, type: "png" });
  await pg.close();
  return b;
}
const ico = async (sizes) => {
  const imgs = await Promise.all(sizes.map((s) => png(s)));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let off = head.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(s >= 256 ? 0 : s, e); head.writeUInt8(s >= 256 ? 0 : s, e + 1);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(imgs[i].length, e + 8); head.writeUInt32LE(off, e + 12);
    off += imgs[i].length;
  });
  return Buffer.concat([head, ...imgs]);
};
const p192 = await png(192);
fs.writeFileSync(path.join(site, "favicon.ico"), await ico([16, 32, 48]));
fs.writeFileSync(path.join(site, "favicon-burger-bro.png"), p192);
fs.writeFileSync(path.join(site, "media/icon-192.png"), p192);
fs.writeFileSync(path.join(site, "apple-touch-icon.png"), await png(180, "#F5EEDF", 14));
fs.writeFileSync(path.join(site, "media/favicon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 192 192"><image width="192" height="192" xlink:href="data:image/png;base64,${p192.toString("base64")}"/></svg>\n`);
await br.close();
console.log("favicon.ico, favicon-burger-bro.png, media/icon-192.png, apple-touch-icon.png, media/favicon.svg written");
