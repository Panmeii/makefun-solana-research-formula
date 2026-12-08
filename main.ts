// The Daily Solana Research Formula — make.fun bounty entry.
// A Node program that prints a practical, runnable daily Solana market
// research + alerting formula and verifies it is complete before writing
// it to $MAKEFUN_OUTPUT_DIR/entry.txt (default ./output/entry.txt).
// The gate requires 1-600 UTF-8 characters of non-whitespace text.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const FORMULA =
  "SOLANA DAILY RESEARCH LOOP \u2014 06/12/18/00 UTC (cron). " +
  "1) INGEST: CoinGecko price+volume, Birdeye DEX pairs, Helius RPC " +
  "(tx count, active wallets, SOL staked), Santiment social, LunarCrush " +
  "sentiment. 2) SCORE: 24h change, volume >2x 30d median, new wallets " +
  "+15%, whale tx >$1M. 3) ACT: >=7/10 alert; 4-6 watchlist; <4 ignore. " +
  "4) ALERT: Telegram bot, #sol-alerts Discord, 07:00 UTC digest; dedupe " +
  "signal hash 6h, 2h cooldown/token, mute <2% moves. 5) OPS: Helius 10 " +
  "req/s, retry 3x backoff, CoinGecko cache 60s, missing feed -> last-good " +
  "+ PagerDuty; cost cap $5/day; Sunday retunes thresholds.";

// verifyGate: the formula must name its data sources, order its daily
// checks, state real signal thresholds, and show alert routing plus
// dedup. Any missing piece fails the run with a non-zero exit.
function verifyGate(text: string): string[] {
  const failures: string[] = [];
  const need = (label: string, re: RegExp) => {
    if (!re.test(text)) failures.push(label);
  };
  // Every named source must appear on its own: one source is not a
  // research pipeline. Each source is checked individually so a later
  // edit that drops one fails loudly instead of silently passing.
  const sources = ["CoinGecko", "Birdeye", "Helius", "Santiment", "LunarCrush"];
  for (const s of sources) {
    if (!text.includes(s)) failures.push(`missing data source: ${s}`);
  }
  // Each of the five ordered steps must be present, in order.
  const steps = ["1) INGEST", "2) SCORE", "3) ACT", "4) ALERT", "5) OPS"];
  let lastIdx = -1;
  for (const step of steps) {
    const idx = text.indexOf(step);
    if (idx === -1) failures.push(`missing step: ${step}`);
    else if (idx < lastIdx) failures.push(`steps out of order at: ${step}`);
    else lastIdx = idx;
  }
  // Real thresholds: at least three distinct numeric cutoffs must be
  // stated, otherwise the formula is hand-waving, not a rule.
  const thresholds = text.match(/>\d+x|\+?\d+%|>\$\d+M|>=\d+\/10|\d+h|\d+ req\/s|\$\d+\/day/g) ?? [];
  if (new Set(thresholds).size < 3) {
    failures.push(`only ${new Set(thresholds).size} distinct thresholds, need >= 3`);
  }
  need("alert routing", /Telegram|Discord|digest/);
  need("alert dedup", /dedupe|cooldown|mute/);
  need("failure handling", /retry|last-good|PagerDuty/);
  if (text.length < 1 || text.length > 600) {
    failures.push(`length ${text.length} outside 1-600`);
  }
  if (!text.trim()) failures.push("blank text");
  return failures;
}

function main(): void {
  const failures = verifyGate(FORMULA);
  if (failures.length > 0) {
    console.error("verifyGate FAILED:");
    for (const f of failures) console.error(` - ${f}`);
    process.exit(1);
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.txt"), FORMULA, "utf8");
  console.log(FORMULA);
  console.log(`\nWrote ${FORMULA.length} chars to ${join(outDir, "entry.txt")}`);
}

main();
