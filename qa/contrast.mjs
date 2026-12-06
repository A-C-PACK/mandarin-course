// Checks every text-color token in DESIGN.md §2 against the backgrounds it is used on
// (WCAG 2.2: 4.5:1 for text, 3:1 for UI). node qa/contrast.mjs   (--md prints the DESIGN.md table)
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const L = (h) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const bg = { paper: "#FAF7F2", surface: "#FFFFFF", "surface-2": "#F2EDE4", "indigo-tint": "#E6EDF7", "cinnabar-tint": "#FBE9E6", "gold-tint": "#FBF1DC", "bamboo-tint": "#E4F2EA", "error-tint": "#FCE8E5", chat: "#EDEDED", "chat-me": "#E2F6D5" };
const text = { ink: "#1C1A17", "ink-2": "#47423B", "ink-3": "#676057", indigo: "#24477A", cinnabar: "#B3261E", "cinnabar-dark": "#8C1C16", "gold-text": "#7A5300", bamboo: "#2B6E4B", error: "#A3261F" };
const tones = { t1: "#C0261F", t2: "#A35200", t3: "#2A7A33", t4: "#1F5BA6", t5: "#6B655D" };
const cast = { LEAH: "#24477A", CHEN: "#B3261E", ZHANG: "#7A4E9C", LIU: "#2B6E4B", ZHOU: "#6B4F2A", MA: "#A04A10", HUANG: "#245F73", OTHER: "#5B5550" };
let fail = 0;
const rows = [];
const row = (name, fg, bgn, min) => { const r = ratio(fg, bg[bgn] || bgn); const ok = r >= min; if (!ok) fail++; rows.push([name, bgn, r, min]); console.log(`${ok ? "✓" : "✗"} ${name.padEnd(16)} on ${String(bgn).padEnd(14)} ${r.toFixed(2)} (min ${min})`); };
for (const [n, c] of Object.entries(text)) for (const b of ["paper", "surface", "surface-2"]) row(n, c, b, 4.5);
for (const [n, c] of Object.entries(tones)) for (const b of ["paper", "surface", "surface-2", "indigo-tint", "gold-tint", "bamboo-tint", "cinnabar-tint", "error-tint", "chat-me"]) row("tone " + n, c, b, 4.5);
row("ink-2", text["ink-2"], "indigo-tint", 4.5); row("ink-2", text["ink-2"], "gold-tint", 4.5); row("ink-3", text["ink-3"], "surface-2", 4.5);
row("ink", text.ink, "chat", 4.5); row("ink-3", text["ink-3"], "chat", 4.5); row("ink-3", text["ink-3"], "chat-me", 4.5);
row("gold-text", text["gold-text"], "gold-tint", 4.5); row("bamboo", text.bamboo, "bamboo-tint", 4.5); row("error", text.error, "error-tint", 4.5);
row("cinnabar-dark", text["cinnabar-dark"], "cinnabar-tint", 4.5); row("indigo", text.indigo, "indigo-tint", 4.5); row("cinnabar", text.cinnabar, "cinnabar-tint", 4.5);
row("white", "#FFFFFF", text.cinnabar, 4.5); row("white", "#FFFFFF", text["cinnabar-dark"], 4.5); row("white", "#FFFFFF", text.indigo, 4.5); row("white", "#FFFFFF", text.bamboo, 4.5);
row("line-strong (UI)", "#8A8175", "paper", 3); row("line-strong (UI)", "#8A8175", "surface", 3);
for (const [n, c] of Object.entries(cast)) row("white/" + n, "#FFFFFF", c, 4.5);
console.log(fail ? `${fail} pairs fail` : "all pairs pass");
if (process.argv.includes("--md")) {
  const best = {};
  for (const [n, b, r] of rows) if (b === "paper" || b === "surface") (best[n] ||= {})[b] = r.toFixed(2);
  for (const [n, v] of Object.entries(best)) console.log(`| ${n} | ${v.paper || "—"} / ${v.surface || "—"} |`);
}
process.exit(fail ? 1 : 0);
