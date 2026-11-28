// Verifies that every literal t("...") key used in src/ exists in the English catalog.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";



const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|mts)$/.test(f) && !p.includes("messages")) files.push(p);
  }
})("src");

const src = readFileSync("src/messages/en.ts", "utf8");
const objText = src.slice(src.indexOf("export const en = ") + "export const en = ".length, src.lastIndexOf("} as const;") + 1);
const en = Function(`return (${objText});`)();
const has = (key) => key.split(".").reduce((o, k) => (o && typeof o === "object" && k in o ? o[k] : undefined), en) !== undefined;

const missing = new Set();
const re = /\bt\(\s*"([a-zA-Z0-9_.\-]+)"/g;
for (const f of files) {
  const text = readFileSync(f, "utf8");
  let m;
  while ((m = re.exec(text))) if (!has(m[1])) missing.add(`${m[1]}  (${f})`);
}
if (missing.size) {
  console.log([...missing].sort().join("\n"));
  process.exit(1);
}
console.log(`i18n OK — ${files.length} files checked`);

