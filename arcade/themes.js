// Festive themes for Block Party (Burger Bro, 31 Dec 2026). The theme follows the date in Bangkok and changes by itself
// every year. Looks only: the rules, the scores and the server's replay never see any of this.
//   Look at any theme on any day:  play.html?theme=halloween   (theme=none shows the everyday game)

// ---------- which day ----------
// Chinese New Year and Loy Krathong follow the moon, so their days are listed. Chinese New Year: the new moon in China's
// time. Loy Krathong: the full moon of the twelfth Thai month; Thailand confirms the day about a year ahead (2030 and
// 2031 are the two years where published lists differ by a day). Add years here before 2061.
const CNY = { 2027: "02-06", 2028: "01-26", 2029: "02-13", 2030: "02-03", 2031: "01-23", 2032: "02-11", 2033: "01-31", 2034: "02-19", 2035: "02-08", 2036: "01-28", 2037: "02-15", 2038: "02-04", 2039: "01-24", 2040: "02-12", 2041: "02-01", 2042: "01-22", 2043: "02-10", 2044: "01-30", 2045: "02-17", 2046: "02-06", 2047: "01-26", 2048: "02-14", 2049: "02-02", 2050: "01-23", 2051: "02-11", 2052: "02-01", 2053: "02-19", 2054: "02-08", 2055: "01-28", 2056: "02-15", 2057: "02-04", 2058: "01-24", 2059: "02-12", 2060: "02-02" };
const LOY = { 2027: "11-13", 2028: "11-01", 2029: "11-20", 2030: "11-10", 2031: "11-29", 2032: "11-17", 2033: "11-06", 2034: "11-25", 2035: "11-15", 2036: "11-03", 2037: "11-22", 2038: "11-11", 2039: "10-31", 2040: "11-18", 2041: "11-08", 2042: "11-27", 2043: "11-16", 2044: "11-04", 2045: "11-23", 2046: "11-13", 2047: "11-02", 2048: "11-20", 2049: "11-09", 2050: "11-28", 2051: "11-18", 2052: "11-06", 2053: "11-25", 2054: "11-14", 2055: "11-03", 2056: "11-21", 2057: "11-11", 2058: "10-31", 2059: "11-19", 2060: "11-07" };

// Easter Sunday (the Gregorian rule), as "MM-DD".
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return String(Math.floor(n / 31)).padStart(2, "0") + "-" + String((n % 31) + 1).padStart(2, "0");
}

// The day in Bangkok (UTC+7 all year), wherever the phone is.
export function bangkokDay(now = new Date()) {
  const [y, m, d] = new Date(now.getTime() + 7 * 3600e3).toISOString().slice(0, 10).split("-");
  return { year: Number(y), md: m + "-" + d };
}

// The first match wins, so when two fall on one day the moon festivals come first, then Songkran over Easter.
export function themeIdFor(now = new Date()) {
  const { year, md } = bangkokDay(now);
  if (md === "01-01") return "newyear";
  if (md === "12-31") return "nye";
  if (md === CNY[year]) return "cny";
  if (md === LOY[year]) return "loykrathong";
  if (md === "02-14") return "valentine";
  if (md >= "04-13" && md <= "04-15") return "songkran";
  if (md === easter(year)) return "easter";
  if (md === "05-28") return "burgerday";
  if (md >= "06-01" && md <= "06-30") return "pride";
  if (md === "10-31") return "halloween";
  if (md === "12-24" || md === "12-25") return "christmas";
  return null;
}

// ---------- pixel art ----------
const PAL = { k: "#221511", b: "#DB944C", B: "#A8622F", h: "#F6CB90", s: "#FFF6DF", g: "#5FAE3C", G: "#2F6E1E", c: "#F9C93A", C: "#CB8F14", p: "#74432A", P: "#45230F",
  r: "#DE3B2A", R: "#8E2214", w: "#FFFFFF", W: "#D5DCEA", o: "#FF8A1F", O: "#C25708", y: "#FFE36B", m: "#FF86AC", M: "#CF1E54", n: "#24336F", u: "#45ADE6", U: "#0B6FA8",
  v: "#9358DA", V: "#54298C", l: "#C6EEFC", t: "#30B8A2", x: "#8D93A3", a: "#F1A62B", e: "#FFF1B8" };

const BURGER = [
  "....kkkkkkkk....", "..kkbhhhhbbbkk..", ".kbhsbbbsbbbbBk.", "kbhbbbsbbbbsbbBk", "kbbbbbbbbbbbbbBk", "kbbkwbbbbkwbbbBk", "kbbkkbkkbkkbbbBk",
  "kggGgggGggGggggk", "kcccCccccccCccck", "kppCpppppppCpppk", "kPPPPPPPPPPPPPPk", "kbbbbbbbbbbbbBBk", ".kBBBBBBBBBBBBk.", "..kkkkkkkkkkkk.."];
const HATS = {
  party: [".......yy.......", ".......yy.......", "......krrk......", "......kryk......", ".....krrrrk.....", ".....kyrrrk.....", "....krrrryrk....", "....kuuuuuuk...."],
  ingot: [".....kkkkkk.....", "..kk.kyyyak.kk..", ".kyak.kyak.kyak.", ".kyyakyyaakyaak.", "..kyyyyyaaaaak..", "...kaaaaaaaak..."],
  heart: ["....kk...kk.....", "...kmmk.kmMk....", "...kmwmkmmMk....", "...kmmmmmmMk....", "....kmmmmMk.....", ".....kmmMk......", "......kMk......."],
  bunny: ["...kkk....kkk...", "..kwwwk..kwwwk..", "..kwmwk..kwmwk..", "..kwmwk..kwmwk..", "..kwmwk..kwmwk..", "..kwmwk..kwmwk..", "...kwwk..kwwk..."],
  garland: [".kk..kk..kk..kk.", "kyykkookkyykkook", "kyoykoyokyoykoyk", ".kyykkookkyykkk.", "..kGk.kGk.kGk..."],
  crown: ["..k....kk....k..", ".kyk..kyyk..kyk.", ".kyyk.kyyk.kyyk.", ".kyyyykyykyyyak.", ".kyyryyyuyyyrak.", ".kaaaaaaaaaaaak."],
  rainbow: ["....kkkkkkkk....", "..kkrrrrrrrrkk..", ".krroooooooorrk.", "krooyyyyyyyyoork", "krooyggggggyoork", "kroyyguuuugyyork", "kroygguvvuggyork"],
  witch: ["........kkk.....", ".......kVVvk....", "......kVVVkk....", ".....kVVVvk.....", ".....kVVVvk.....", "....kVVVVVvk....", "....koooyook....", "..kkkVVVVVVkkk..", ".kVVVVVVVVVVvvk.", "..kkkkkkkkkkkk.."],
  lotus: [".......kk.......", "...kk.kmmk.kk...", "..kmmkkwmkkmmk..", "..kmwmkwmkmwmk..", ".kkmmmwwmmmmmkk.", "kmmkMmmwmmMkmmMk", ".kMMMmmmmmMMMk.."],
  santa: ["......kkkkk.....", "....kkrrrrrkk...", "...krrrrrrrrRkk.", "..krrrrrrrRkkwwk", "..krrrrrrrRkkwwk", ".kwwwwwwwwwwkkk.", ".kwwwWWWWWWWk..."],
  top: ["....kkkkkkkk....", "....knnnnnnk....", "....knnnnnnk....", "....knnnnnnk....", "....kyyyyaak....", ".kkkknnnnnnkkkk.", ".kkkkkkkkkkkkkk."],
};
const mascot = (hat, over = 1, base = BURGER) => [...hat.slice(0, hat.length - over), ...merge(hat.slice(hat.length - over), base.slice(0, over)), ...base.slice(over)];
function merge(top, bottom) { return top.map((r, i) => [...r].map((c, x) => (c === "." ? (bottom[i] || "")[x] || "." : c)).join("")); }
const PRIDE_BURGER = [...BURGER.slice(0, 7), "krrrrrrrrrrrrrrk", "kooooooooooooook", "kyyyyyyyyyyyyyyk", "kggggggggggggggk", "kuuuuuuuuuuuuuuk", "kvvvvvvvvvvvvvvk", ...BURGER.slice(11)];

const ART = {
  firework: ["......y......", "..r...y...u..", "...r..y..u...", "....r...u....", "......w......", ".....www.....", "yyy.wwwww.yyy", ".....www.....", "......w......", "....g...m....", "...g..y..m...", "..g...y...m..", "......y......"],
  balloon: ["...kkkkk...", "..krrrrrk..", ".krwwrrrrk.", ".krwrrrrRk.", ".krrrrrrRk.", ".krrrrrRRk.", "..krrrRRk..", "...kkRkk...", "....kkk....", ".....k.....", "....k......", ".....k.....", ".....k....."],
  lantern: ["......a......", "...kkkkkkk...", "...kyyaaak...", "..kkkkkkkkk..", ".krrRrrrRrRk.", "krryRryrRrRRk", "krryRryrRrRRk", "krryRryrRrRRk", ".krrRrrrRrRk.", "..kkkkkkkkk..", "...kyyaaak...", "...kkkkkkk...", ".....a.a.....", ".....a.a.....", "....a..a....."],
  coin: ["....kkkkk....", "..kkyyyyykk..", ".kyyeyyyyaak.", ".kyeyyyyyyak.", "kyeykkkkkyaak", "kyyykOOOkyaak", "kyyykOOOkyaak", "kyyykOOOkyaak", "kyyykkkkkyaak", ".kyyyyyyyaak.", ".kyyyyyyaaak.", "..kkaaaaakk..", "....kkkkk...."],
  hearts: [".kkk...kkk.", "kmmmk.kmmMk", "kmwwmkmmmMk", "kmwmmmmmmMk", "kmmmmmmmmMk", ".kmmmmmmMk.", "..kmmmmMk..", "...kmmMk...", "....kMk....", ".....k....."],
  rose: ["...kkkkk...", "..kMrrMMk..", ".kMrMMrrMk.", ".krMrrMrMk.", ".kMrMMrMMk.", "..kMrrMMk..", "...kkMkk...", ".kk..G.....", "kggk.G.kk..", ".kggkGkggk.", "...kkGggk..", ".....Gkk...", ".....G....."],
  egg: ["....kkk....", "...kuuuk...", "..kulluuk..", ".kuluuuuuk.", ".kyyuyyuyk.", "kyymyymyyyk", "kmmmmmmmmmk", "kmmwmmwmmMk", "kmmmmmmmMMk", "kyyyyyyyyak", ".kttttttGk.", "..kttttGk..", "...kkkkk..."],
  egg2: ["....kkk....", "...kyyyk...", "..kyeyyyk..", ".kyeyyyyak.", ".kvvvvvvvk.", "kvwvvwvvwVk", "kvvvvvvvvVk", "kgggggggggk", "kgyggyggyGk", "kgggggggGGk", ".kmmmmmmMk.", "..kmmmmMk..", "...kkkkk..."],
  chick: ["...kkkkk...", "..kyyyyyk..", ".kyyyyyyak.", ".kykyykyak.", ".kyyookyak.", "kkyyookyakk", "kyyyyyyyyak", "kyyyyyyyaak", ".kyyyyyaak.", "..kkkkkkk..", "...o...o..."],
  watergun: [".............ll.", "..kkkk......l..l", "..kuuk.....ll...", ".kkkkkkkkkkk..l.", "kooooooooooykll.", "koyoooooooookl..", "kkkkkooookkkk...", "...koook.k......", "...koookk.......", "..koook.........", "..kkkkk........."],
  bowl: ["...ll..l...ll...", "..l..mm..yy..l..", ".kkkmwmkyoykkkk.", "kllllmlllyllllUk", "kWwwwwwwwwwwwWxk", ".kWwyyyyyyyyWxk.", ".kWwwwwwwwwwWxk.", "..kWWyyyyyyWxk..", "...kxxxxxxxxk...", "....kkkkkkkk...."],
  marigold: ["...kkkkk...", ".kkoyoyokk.", "kooyoyoyook", "koyoOoOoyok", "kyoOyyyOoyk", "koyOyayOyok", "kyoOyyyOoyk", "koyoOoOoyok", "kooyoyoyook", ".kkoyoyokk.", "...kkkkk..."],
  fries: ["..kk.kk..kk..", ".kyykyykkyyk.", ".kyykyykyyak.", "kkyakyakyakkk", "kyykyykyykyyk", "kyykyykyykyak", "krrrrrrrrrrRk", "krwwwrrrwwwRk", "krrrwwwwwrrRk", ".krrrrrrrrRk.", ".krrrrrrrRRk.", "..kkkkkkkkk.."],
  sauce: ["....kk....", "...krrk...", "...krrk...", "..kkkkkk..", ".krrrrrRk.", ".krwrrrRk.", ".krwrrrRk.", ".kyyyyyak.", ".kyrryyak.", ".kyyyyyak.", ".krrrrrRk.", ".krrrrRRk.", "..kkkkkk.."],
  flag: ["kk..............", "karrrrrrr.rrrr..", "karrrrrrrrrrrrr.", "kaooooooooooooo.", "kaooooooooooooo.", "kayyyyyyyyyyyyy.", "kayyyyyyyyyyyyy.", "kaggggggggggggg.", "kauuuuuuuuuuuuu.", "kavvvvvvv.vvvvv.", "ka..............", "ka..............", "ka..............", "ka.............."],
  prideheart: [".kkk...kkk.", "krrrk.krrrk", "krwrrkrrrrk", "koooooooook", "kyyyyyyyyyk", ".kgggggggk.", "..kuuuuuk..", "...kvvvk...", "....kvk....", ".....k....."],
  pumpkin: [".......kGk......", "......kGk.......", "..kkkkkGkkkkkk..", ".koooOooooOooOk.", "kooooOooooOoooOk", "kookkoooookkooOk", "kokyykookyykoOOk", "kokkkkookkkkoOOk", "koooookkoooooOOk", "kokkoooooookkOOk", "kokykkykkykykOOk", ".kokyyyyyyykOOk.", "..kokkkkkkkOOk..", "...kkkkkkkkkk..."],
  ghost: ["...kkkkk...", "..kwwwwwk..", ".kwwwwwwWk.", "kwwkkwkkwWk", "kwwkkwkkwWk", "kwwwwwwwwWk", "kwmwkkwmwWk", "kwwwkkwwwWk", "kwwwwwwwwWk", "kwwwwwwwwWk", "kwkwwkwwkWk", ".k.kk.kk.k."],
  bat: ["k..............k", "kk....k..k....kk", "kVkk..kkkk..kkVk", "kVVVkkVVVVkkVVVk", "kVVVVVyVVyVVVVVk", ".kVVVVVVVVVVVVk.", ".kVkkVVwwVVkkVk.", "..k..kVVVVk..k..", "......kVVk......", ".......kk......."],
  krathong: ["........y.......", ".......yoy......", "........o.......", "...k....w....k..", "..kmk..kwk..kmk.", ".kmwmkkkwkkkmwmk", ".kmmmkyywyykmmmk", "gkkkkkmmmmmkkkkg", "kgkgkgkgkgkgkgkg", "kggGggGggGggGggk", ".kgGGgGGgGGgGGk.", "..kGGGGGGGGGGk..", "...kkkkkkkkkk...", "llll..llll..llll", "..llll..llll...."],
  skylantern: ["..kkkkkkk..", ".keeeeeeyk.", "keeeeeeeyak", "keeeeeeeyak", "keeeeeeyyak", "keeeeeeyyak", "keeweeeyyak", "keewweyyyak", "keewweyyaak", ".keewyyyak.", ".kyyyoyyak.", ".kyyooyyak.", ".kkkooykkk.", "...koyk....", "....k.k...."],
  moon: ["....eeeeee....", "..eewwwwwwee..", ".ewwwwwyywwwe.", ".ewwywwyyywwe.", "ewwyyywwwwwwwe", "ewwwywwwwwwwwe", "ewwwwwwwwyywwe", "ewwwwwwwyyyywe", "ewyywwwwyyyywe", "ewyywwwwwyywwe", ".ewwwwywwwwwe.", ".ewwwyyywwwwe.", "..eewwywwwee..", "....eeeeee...."],
  tree: [".......y.......", "......yyy......", ".......y.......", "......kgk......", ".....kgggk.....", "....kgrgggk....", "...kggggygGk...", "....kgggGGk....", "...kgugggrGk...", "..kggggygggGk..", ".kgggrggggGGGk.", "...kggggguGGk..", "..kgyggggggGGk.", ".kgggggrgggyGGk", "kkkkkkkkkkkkkkk", "......kPpk.....", "......kkkk....."],
  gift: ["...kkk.kkk...", "..kyyykyyyk..", "..kykyyykyk..", "kkkkkyyykkkkk", "krrrryyyrrrRk", "krrrryyyrrrRk", "kkkkkkkkkkkkk", ".krrryyyrrRk.", ".krrryyyrrRk.", ".kyyyyyyyyyk.", ".krrryyyrrRk.", ".krrryyyrrRk.", ".kkkkkkkkkkk."],
  candycane: ["...kkkkk..", "..krwwrrk.", ".krwkkrwwk", ".kwrk.kwrk", ".kkk..krwk", ".....kwwrk", ".....krrwk", ".....kwrrk", ".....krwwk", ".....kwwrk", ".....krrwk", ".....kwrrk", "......kkk."],
  clock: [".....kkkkk.....", "...kkaaaaakk...", "..kaawwkwwaak..", ".kaawwwkwwwaak.", ".kawwwwkwwwwak.", "kawwwwwkwwwwwak", "kawwwwwkwwwwwak", "kakwwwwrwwwwkak", "kawwwwwwwwwwwak", "kawwwwwwwwwwwak", ".kawwwwwwwwwak.", ".kaawwwwwwwaak.", "..kaawwkwwaak..", "...kkaaaaakk...", ".....kkkkk....."],
  goldwork: ["......y......", "..a...y...a..", "...a..y..a...", "....a...a....", "......w......", ".....wew.....", "yyy.weeew.yyy", ".....wew.....", "......w......", "....a...a....", "...a..y..a...", "..a...y...a..", "......y......"],
  popper: ["......y....u.", "..m......g...", "....y.r......", "......kk..y..", "..u..kyyk....", "....kvvyyk.m.", "...kvyyvvk...", "..kvvvyyk....", ".kyyvvkk..r..", ".kvyykk......", "kvvkk........", "kkk.........."],
};

export function spriteSvg(rows, cls = "") {
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length, paths = {};
  rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (PAL[c]) paths[c] = (paths[c] || "") + `M${x} ${y}h${n}v1h-${n}z`; x += n; } });
  return `<svg class="${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${Object.entries(paths).map(([c, d]) => `<path fill="${PAL[c]}" d="${d}"/>`).join("")}</svg>`;
}
export function drawSprite(ctx, rows, x, y, u) {
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (PAL[c]) { ctx.fillStyle = PAL[c]; ctx.fillRect(x + i * u, y + j * u, u, u); } }));
}

// ---------- the blocks ----------
// A block keeps its ingredient's place in the set (seven blocks, seven colours and patterns); on a festival some of them
// dress up. art is 5 x 5 "pixels": l and d are the block's own light and dark, other letters are colours from PAL.
const HEART = [".l.l.", "lllll", "lllll", ".lll.", "..l.."];
const STAR = ["..l..", ".lll.", "lllll", ".lll.", "l...l"];
const FLOWER = [".l.l.", "llyll", ".yOy.", "llyll", ".l.l."];
const T = (base, dark, light, art) => ({ base, dark, light, art });

const RAINBOW = ["#E4342B", "#FF8A1F", "#FFD53D", "#4FAE3C", "#2F8FE0", "#8E4FD6"];

export const THEMES = {
  newyear: { en: "Happy New Year {ce}", th: "สวัสดีปีใหม่ {be}", mascot: mascot(HATS.party), props: ["firework", "balloon", "popper"], fall: ["#C42B1C", "#F1A62B", "#2F8FE0", "#58A33A", "#FF86AC"], shape: "bit",
    vars: { paper: "#FFF3D2", deep: "#FBDF9C", white: "#FFFAEB", red: "#AB2214", mustard: "#F6B52E", ox: "#1F2C66" }, sky: ["#FFF3D2", "#FFD98A"], floor: "#F6B52E",
    stripe: ["#C42B1C", "#F6B52E", "#1F2C66", "#F6B52E"], board: "#10173A", spark: ["#FFE36B", "#FF86AC", "#45ADE6", "#FFFFFF", "#F9C93A"],
    tiles: { O: T("#F6C431", "#C98F12", "#FFF3BF", STAR), Z: T("#D2412C", "#8E2214", "#FFE36B", ["l...l", ".l.l.", "..l..", ".l.l.", "l...l"]), J: T("#3C6FC4", "#213F7E", "#BBD6FF", ["..l..", ".....", "l.l.l", ".....", "..l.."]) } },
  cny: { en: "Happy Chinese New Year", th: "สุขสันต์วันตรุษจีน", night: true, mascot: mascot(HATS.ingot), props: ["lantern", "coin", "lantern"], fall: ["#FFE36B", "#F1A62B", "#FFC94A"], shape: "coin",
    vars: { paper: "#FFF0D2", deep: "#FBD990", white: "#FFF8E6", red: "#B3170F", mustard: "#F7B733", ox: "#7A0C0A" }, sky: ["#8E0F0B", "#AE1B13"], floor: "#F1A62B", title: "#FFD75E",
    stripe: ["#B3170F", "#F7B733"], board: "#2A0606", spark: ["#FFE36B", "#F1A62B", "#FFFFFF", "#FF6B4A"],
    tiles: { O: T("#F6C431", "#B97A0A", "#FFF3BF", [".ddd.", "dllld", "dlkld", "dllld", ".ddd."]), Z: T("#C81E16", "#7D0D08", "#FF9A7A", ["y...y", ".yyy.", ".yOy.", ".yyy.", "y...y"]), L: T("#F08A24", "#B25408", "#FFD9A0", ["..G..", ".lll.", "ll.l.", "l....", "....."]) } },
  valentine: { en: "Happy Valentine's Day", th: "สุขสันต์วันวาเลนไทน์", mascot: mascot(HATS.heart, 2), props: ["hearts", "rose", "hearts"], fall: ["#FF86AC", "#CF1E54", "#FFB9CE"], shape: "heart", rise: true,
    vars: { paper: "#FFE8EE", deep: "#FFCBD8", white: "#FFF7F9", red: "#A80F3E", mustard: "#FFB0C6", ox: "#7C1039" }, sky: ["#FFE8EE", "#FFC4D4"], floor: "#F47A9F",
    stripe: ["#CF1E54", "#FFB0C6"], board: "#2B0A18", spark: ["#FF86AC", "#FFFFFF", "#FFB9CE", "#FF4F7E"],
    tiles: { Z: T("#D91E4F", "#86102F", "#FFC1D2", HEART), O: T("#FF9DB8", "#D3557C", "#FFFFFF", HEART) } },
  easter: { en: "Happy Easter", th: "สุขสันต์วันอีสเตอร์", mascot: mascot(HATS.bunny), props: ["egg", "chick", "egg2"], fall: ["#FF86AC", "#FFFFFF", "#FFE36B", "#C9A7F0"], shape: "bit",
    vars: { paper: "#ECF8E6", deep: "#CDEBC0", white: "#FBFFF8", red: "#A52C67", mustard: "#FFD861", ox: "#56398A" }, sky: ["#DDF3FB", "#ECF8E6"], floor: "#7CC25A",
    stripe: ["#FF86AC", "#FFE36B", "#7CC25A", "#9358DA"], board: "#1D1433", spark: ["#FFE36B", "#FF86AC", "#C6EEFC", "#B8EB8C", "#FFFFFF"],
    tiles: { I: T("#FF7FA6", "#B53F67", "#FFE0EA", ["l.l.l", ".l.l.", ".....", "l.l.l", ".l.l."]), O: T("#FFD94D", "#D29A12", "#FFFFFF", ["l...l", "..l..", "l...l", "..l..", "l...l"]), T: T("#8B5CC9", "#54298C", "#E0C9FF", ["lllll", ".....", "ddddd", ".....", "lllll"]), J: T("#45ADE6", "#1B6D9E", "#DDF4FF", [".l.l.", "lllll", ".lll.", "lllll", ".l.l."]) } },
  songkran: { en: "Happy Songkran", th: "สุขสันต์วันสงกรานต์", mascot: mascot(HATS.garland), props: ["watergun", "bowl", "marigold"], fall: ["#45ADE6", "#8FD8F7", "#FFFFFF"], shape: "drop",
    vars: { paper: "#DFF4FC", deep: "#B4E4F6", white: "#F6FCFF", red: "#0A649A", mustard: "#FFC93C", ox: "#0B4C7C" }, sky: ["#BDE9FA", "#E9F8FE"], floor: "#45ADE6",
    stripe: ["#0A649A", "#8FD8F7", "#FFC93C", "#8FD8F7"], board: "#07243D", spark: ["#C6EEFC", "#FFFFFF", "#45ADE6", "#FFE36B"],
    tiles: { I: T("#1E8AD0", "#0B5788", "#C6EEFC", ["..l..", ".lll.", "lllll", "llwll", ".lll."]), L: T("#F47A12", "#A34B04", "#FFE36B", [".l.l.", "lllll", ".lOl.", "lllll", ".l.l."]), Z: T("#E2457B", "#93204A", "#FFFFFF", FLOWER) } },
  burgerday: { en: "Happy International Burger Day", th: "สุขสันต์วันเบอร์เกอร์สากล", mascot: mascot(HATS.crown), props: ["fries", "sauce", "burger"], fall: ["#58A33A", "#F6C431", "#D2412C", "#FFF3D6"], shape: "bit",
    vars: { paper: "#FFE9AE", deep: "#FFD262", white: "#FFF9E8", red: "#A01D10", mustard: "#F6A92B", ox: "#8A1A10" }, sky: ["#FFE9AE", "#FFC94A"], floor: "#C42B1C",
    stripe: ["#D8A35A", "#58A33A", "#F6C431", "#6A3A22", "#D2412C"], board: "#241009", spark: ["#F6C431", "#58A33A", "#FFB09C", "#FFF3D6", "#D2412C"],
    tiles: { L: T("#E0A050", "#A8722F", "#FFF6DF", ["l.l.l", ".....", ".l.l.", ".....", "l.l.l"]), T: T("#6A3A22", "#3E1F10", "#A8673F", ["ccccc", "cc.cc", "c...c", "..l..", "l...l"]), O: T("#F6C431", "#C98F12", "#FFF0B0", ["yyyyy", "dd.yy", "dd...", "...dd", "l..dd"]) } },
  pride: { en: "Happy Pride Month", th: "สุขสันต์เดือนไพรด์", mascot: mascot(HATS.party, 1, PRIDE_BURGER), props: ["flag", "prideheart", "flag"], fall: RAINBOW, shape: "bit",
    vars: { paper: "#FFF9EE", deep: "#F1E4FB", white: "#FFFFFF", red: "#8A2BA0", mustard: "#FFD53D", ox: "#3A1D66" }, sky: ["#FFF9EE", "#F3E3FF"], floor: "rainbow",
    stripe: RAINBOW, board: "#170D26", spark: RAINBOW,
    tiles: { Z: T("#E4342B", "#93170F", "#FFB4AC"), L: T("#FF8A1F", "#B95305", "#FFE0B8"), O: T("#FFD53D", "#C99508", "#FFF5BF"), S: T("#4FAE3C", "#286D19", "#BDF0A8"), I: T("#2F8FE0", "#17588F", "#BFE2FF"), T: T("#8E4FD6", "#54298C", "#DEC4FF"), J: T("#FF79A8", "#B63A68", "#FFE0EB") } },
  halloween: { en: "Happy Halloween", th: "สุขสันต์วันฮาโลวีน", night: true, mascot: mascot(HATS.witch, 2), props: ["pumpkin", "ghost", "bat"], fall: ["#FF8A1F", "#9358DA", "#FFE36B"], shape: "bit", slow: true,
    vars: { paper: "#FBEBD3", deep: "#F0D0A2", white: "#FFF8EC", red: "#B2440A", mustard: "#FF9A2E", ox: "#33184F" }, sky: ["#160C28", "#3E1D5E"], floor: "#0D0718", title: "#FF9A2E",
    stripe: ["#FF8A1F", "#160C28"], board: "#0F0819", spark: ["#FF8A1F", "#FFE36B", "#B98AF0", "#FFFFFF"],
    tiles: { O: T("#FF8A1F", "#B04D05", "#FFC98A", [".....", "k...k", "kk.kk", ".....", "kykyk"]), L: T("#E9ECF5", "#9AA2B8", "#FFFFFF", [".....", ".k.k.", ".k.k.", ".....", ".kkk."]), J: T("#7DAF2C", "#46691A", "#D5F08A", [".www.", "wwwww", "wwkww", "wwwww", ".www."]) } },
  loykrathong: { en: "Happy Loy Krathong", th: "สุขสันต์วันลอยกระทง", night: true, mascot: mascot(HATS.lotus), props: ["krathong", "skylantern", "moon"], fall: ["#FFC65C", "#FFE3A0", "#FF9E3D"], shape: "lantern", rise: true, slow: true,
    vars: { paper: "#FFF3DC", deep: "#F7DDAE", white: "#FFFAEF", red: "#A83E12", mustard: "#FFC04A", ox: "#142A5C" }, sky: ["#081433", "#1D3A78"], floor: "water", title: "#FFD98A",
    stripe: ["#2F6E1E", "#FFC04A", "#FF86AC", "#FFC04A"], board: "#081128", spark: ["#FFC65C", "#FFFFFF", "#FF86AC", "#FFE36B"],
    tiles: { S: T("#4B9A33", "#25591A", "#B5E88A", ["l...l", "ll.ll", "lllll", ".lll.", "..l.."]), Z: T("#EE5C8E", "#9B2453", "#FFD9E6", ["..l..", "l.l.l", "lllll", ".lll.", "..l.."]), O: T("#F9B933", "#B97A0A", "#FFF3BF", ["..o..", ".oyo.", ".ywy.", ".yyy.", "..k.."]) } },
  christmas: { en: "Merry Christmas", th: "สุขสันต์วันคริสต์มาส", night: true, mascot: mascot(HATS.santa), props: ["tree", "gift", "candycane"], fall: ["#FFFFFF", "#E8F4FF"], shape: "snow",
    vars: { paper: "#FBF6EA", deep: "#E4EEDC", white: "#FFFFFF", red: "#BC2217", mustard: "#F4BE48", ox: "#0E4A30" }, sky: ["#0B3B27", "#14613F"], floor: "#FFFFFF", title: "#FFFFFF",
    stripe: ["#C42B1C", "#FFFFFF"], board: "#06211A", spark: ["#FFFFFF", "#FF6B5A", "#8FE07A", "#FFE36B"], snow: true,
    tiles: { O: T("#F6C431", "#B97A0A", "#FFF6CF", STAR), Z: T("#D2281C", "#86140C", "#FF9A8C", ["..y..", "..y..", "yyyyy", "..y..", "..y.."]), S: T("#2F8A3C", "#175021", "#9BE08A", ["..l..", ".lrl.", ".lll.", "lylll", "..d.."]) } },
  nye: { en: "Happy New Year's Eve", th: "ส่งท้ายปีเก่า {be}", night: true, mascot: mascot(HATS.top), props: ["goldwork", "clock", "popper"], fall: ["#F1C04F", "#FFE9A8", "#FFFFFF"], shape: "bit",
    vars: { paper: "#FFF6E0", deep: "#F1DFB0", white: "#FFFCF3", red: "#8C5A05", mustard: "#F3C14B", ox: "#1B1B2E" }, sky: ["#0B0B16", "#24244A"], floor: "#F1C04F", title: "#FFD66B",
    stripe: ["#F3C14B", "#0B0B16"], board: "#0A0A14", spark: ["#FFE36B", "#FFFFFF", "#F1A62B", "#FFF1B8"],
    tiles: { O: T("#F3C14B", "#A97708", "#FFF6CF", STAR), J: T("#5E6BC8", "#333C82", "#D6DCFF", ["l.d.l", ".d.d.", "d.l.d", ".d.d.", "l.d.l"]), Z: T("#C9372B", "#7D160E", "#FFE36B", ["l...l", ".l.l.", "..l..", ".l.l.", "l...l"]) } },
};
for (const [id, th] of Object.entries(THEMES)) th.id = id;
ART.burger = BURGER;
export const artOf = (name) => ART[name];
export const colorOf = (c) => PAL[c];

// The theme for today, or the one asked for in the address (?theme=…), or null for the everyday game.
export function currentTheme(now = new Date(), search = typeof location === "undefined" ? "" : location.search) {
  const asked = new URLSearchParams(search).get("theme");
  const id = asked === "none" || Object.hasOwn(THEMES, asked || "") ? asked : themeIdFor(now);
  return THEMES[id] || null;
}
export function greeting(theme, lang, now = new Date()) {
  const y = bangkokDay(now).year;
  return (lang === "th" ? theme.th : theme.en).replace("{ce}", y).replace("{be}", y + 543);
}
