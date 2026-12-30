// Stamps every file the game loads with one version (?v=…), made from the files' own contents, so a browser or an edge
// cache can never pair a new file with an old one (31 Dec 2026: a new arcade.js met an old themes.js and the game did not
// open). Run after any change in arcade/:  node tools/arcade-version.mjs        Check only:  … --check
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (f) => readFileSync(new URL(f, root), "utf8");
const files = [...readdirSync(new URL("arcade/", root)).filter((f) => /\.(js|css|html)$/.test(f)).sort().map((f) => "arcade/" + f), "index.html", "menu/menu.js"];
const bare = (s) => s.replace(/(\.(?:js|css))\?v=[0-9a-f]{8}(?=")/g, "$1");
const h = createHash("sha256");
for (const f of files) if (f.startsWith("arcade/")) h.update(f + "\0" + bare(read(f)) + "\0");
const v = h.digest("hex").slice(0, 8);
const LOADS = [
  /((?:from |import\()"\.\/[a-z0-9]+\.js)(?=")/g, // modules inside arcade/
  /(import\("\.{1,2}\/arcade\/arcade\.js)(?=")/g, // the pages that open the game
  /(new URL\("\.\/arcade\.(?:js|css))(?=")/g,
  /(<script type="module" src="\.\/staff\.js)(?=")/g,
];
const stale = [];
for (const f of files) {
  const was = read(f);
  let s = bare(was);
  for (const re of LOADS) s = s.replace(re, `$1?v=${v}`);
  if (s !== was) { stale.push(f); if (!process.argv.includes("--check")) writeFileSync(new URL(f, root), s); }
}
if (process.argv.includes("--check") && stale.length) { console.error("arcade version is out of date (run node tools/arcade-version.mjs): " + stale.join(", ")); process.exit(1); }
console.log(`arcade version ${v}` + (stale.length ? `: ${stale.length} files stamped` : ": up to date"));
