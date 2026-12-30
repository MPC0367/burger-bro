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

// ---------- the looks ----------
// Colours and quiet animation, and nothing else: no characters, no pictures (Burger Bro, 31 Dec 2026: "make it subtle").
// fx: what moves, without end (ambience.js); bits: its colours on the page, inside: its colours behind the game.
// flowers: Songkran's blossoms; fxInside: what is only behind the game. sky: the page's gradient, cab: the gradient behind the board. vars are the page's own colour tokens.
const RAINBOW = ["#E4342B", "#FF8A1F", "#F2B90F", "#4FAE3C", "#2F8FE0", "#8E4FD6"];
export const THEMES = {
  newyear: { en: "Happy New Year {ce}", th: "สวัสดีปีใหม่ {be}", fx: ["fireworks", "confetti"], bits: ["#C42B1C", "#E08A00", "#2F6FD0", "#D43F78"],
    vars: { paper: "#FFF3D2", deep: "#FBDF9C", white: "#FFFAEB", red: "#AB2214", mustard: "#F6B52E", ox: "#1F2C66" }, sky: ["#FFF6DC", "#FFE2A6", "#FFCB8E"], cab: ["#4A2358", "#1F2C66", "#34449A"], inside: ["#FFE36B", "#FF86AC", "#7CC8F5", "#FFFFFF"], board: "#10173A", spark: ["#FFE36B", "#FF86AC", "#45ADE6", "#FFFFFF", "#F9C93A"] },
  cny: { en: "Happy Chinese New Year", th: "สุขสันต์วันตรุษจีน", night: true, fx: ["dragon", "embers"], bits: ["#FFE08A", "#F7B733"], title: "#FFD75E",
    vars: { paper: "#FFF0D2", deep: "#FBD990", white: "#FFF8E6", red: "#B3170F", mustard: "#F7B733", ox: "#7A0C0A" }, sky: ["#5E0606", "#8E100C", "#9E1510"], cab: ["#4A0606", "#7A0C0A", "#9C140E"], inside: ["#FFE08A", "#F7B733"], board: "#2A0606", spark: ["#FFE36B", "#F1A62B", "#FFFFFF", "#FF6B4A"] },
  valentine: { en: "Happy Valentine's Day", th: "สุขสันต์วันวาเลนไทน์", fx: ["hearts"], bits: ["#F2789C", "#E8557F", "#FF9DB8"],
    vars: { paper: "#FFE8EE", deep: "#FFCBD8", white: "#FFF7F9", red: "#A80F3E", mustard: "#FFB0C6", ox: "#7C1039" }, sky: ["#FFF3F0", "#FFDCE5", "#FFC9DA"], cab: ["#4E0B33", "#7C1039", "#9A1848"], inside: ["#FF9DB8", "#FF6F98", "#FFD3DF"], board: "#2B0A18", spark: ["#FF86AC", "#FFFFFF", "#FFB9CE", "#FF4F7E"] },
  easter: { en: "Happy Easter", th: "สุขสันต์วันอีสเตอร์", fx: ["eggs"], bits: ["#F59BBB", "#B793E6", "#F2C94C", "#6CC4E8"],
    vars: { paper: "#ECF8E6", deep: "#CDEBC0", white: "#FBFFF8", red: "#A52C67", mustard: "#FFD861", ox: "#56398A" }, sky: ["#D3EEFB", "#E6F6DF", "#FFF3D3"], cab: ["#2F4C86", "#56398A", "#6A48A8"], inside: ["#FF9DBF", "#B99BF0", "#FFD25A", "#86D6F2"], board: "#1D1433", spark: ["#FFE36B", "#FF86AC", "#C6EEFC", "#B8EB8C", "#FFFFFF"] },
  songkran: { en: "Happy Songkran", th: "สุขสันต์วันสงกรานต์", fx: ["splashes", "blossoms"], bits: ["#1E9BE0", "#54BDF0", "#0F7CC4"], flowers: ["#FFD23F", "#FF8FB8", "#FFFFFF", "#FF9A4D"],
    vars: { paper: "#DFF4FC", deep: "#B4E4F6", white: "#F6FCFF", red: "#0A649A", mustard: "#FFC93C", ox: "#0B4C7C" }, sky: ["#A9E4FB", "#D9F6F4", "#FFF3C4", "#FFDDE8"], cab: ["#0A3260", "#0B4C7C", "#0D5C89"], inside: ["#BDEBFF", "#FFFFFF"], board: "#07243D", spark: ["#C6EEFC", "#FFFFFF", "#45ADE6", "#FFE36B"] },
  burgerday: { en: "Happy International Burger Day", th: "สุขสันต์วันเบอร์เกอร์สากล", fx: ["seeds"], bits: ["#FFF9E6", "#FFFFFF"],
    vars: { paper: "#FFE9AE", deep: "#FFD262", white: "#FFF9E8", red: "#A01D10", mustard: "#F6A92B", ox: "#8A1A10" }, sky: ["#FFF4CF", "#FFE09A", "#FFCF6B"], cab: ["#54100B", "#8A1A10", "#8E1F10"], inside: ["#FFF3D6", "#FFE3A0"], board: "#241009", spark: ["#F6C431", "#58A33A", "#FFB09C", "#FFF3D6", "#D2412C"] },
  pride: { en: "Happy Pride Month", th: "สุขสันต์เดือนไพรด์", fx: ["confetti"], bits: RAINBOW,
    vars: { paper: "#FFF9EE", deep: "#F1E4FB", white: "#FFFFFF", red: "#8A2BA0", mustard: "#FFD53D", ox: "#3A1D66" }, sky: ["#FFE8EC", "#FFF6DE", "#E6F6EE", "#ECE3FF"], cab: ["#1D3F8C", "#4B2390", "#8E2A6E"], inside: ["#FF7A70", "#FFB45C", "#FFE36B", "#8FE07A", "#7CC8F5", "#D0A0FF"], board: "#170D26", spark: RAINBOW },
  halloween: { en: "Happy Halloween", th: "สุขสันต์วันฮาโลวีน", night: true, fx: ["mist", "ghosts"], bits: ["#A98BD8", "#FF9A2E"], title: "#FF9A2E",
    vars: { paper: "#FBEBD3", deep: "#F0D0A2", white: "#FFF8EC", red: "#B2440A", mustard: "#FF9A2E", ox: "#33184F" }, sky: ["#120A24", "#35195A", "#5A2440"], cab: ["#5A2412", "#33184F", "#4A2470"], inside: ["#FF9A2E", "#B98AF0"], board: "#0F0819", spark: ["#FF8A1F", "#FFE36B", "#B98AF0", "#FFFFFF"] },
  loykrathong: { en: "Happy Loy Krathong", th: "สุขสันต์วันลอยกระทง", night: true, fx: ["glows"], fxInside: ["pond"], bits: ["#FFC65C", "#FFB042"], title: "#FFD98A",
    vars: { paper: "#FFF3DC", deep: "#F7DDAE", white: "#FFFAEF", red: "#A83E12", mustard: "#FFC04A", ox: "#142A5C" }, sky: ["#060F2C", "#17316B", "#37408A"], cab: ["#2B2466", "#142A5C", "#24468C"], inside: ["#FFC65C", "#FFB042"], board: "#081128", spark: ["#FFC65C", "#FFFFFF", "#FF86AC", "#FFE36B"] },
  christmas: { en: "Merry Christmas", th: "สุขสันต์วันคริสต์มาส", night: true, fx: ["snow"], bits: ["#FFFFFF"], title: "#FFFFFF",
    vars: { paper: "#FBF6EA", deep: "#E4EEDC", white: "#FFFFFF", red: "#BC2217", mustard: "#F4BE48", ox: "#0E4A30" }, sky: ["#062A20", "#0E4530", "#17593F"], cab: ["#07301F", "#0E4A30", "#145C41"], inside: ["#FFFFFF"], board: "#06211A", spark: ["#FFFFFF", "#FF6B5A", "#8FE07A", "#FFE36B"] },
  nye: { en: "Happy New Year's Eve", th: "ส่งท้ายปีเก่า {be}", night: true, fx: ["fireworks", "embers"], bits: ["#FFD66B", "#FFF1B8", "#E8A93A"], title: "#FFD66B",
    vars: { paper: "#FFF6E0", deep: "#F1DFB0", white: "#FFFCF3", red: "#8C5A05", mustard: "#F3C14B", ox: "#1B1B2E" }, sky: ["#08080F", "#1C1C42", "#3B2A5C"], cab: ["#33224A", "#1B1B2E", "#30305E"], inside: ["#FFD66B", "#FFF1B8", "#E8A93A"], board: "#0A0A14", spark: ["#FFE36B", "#FFFFFF", "#F1A62B", "#FFF1B8"] },
};
for (const [id, th] of Object.entries(THEMES)) th.id = id;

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
