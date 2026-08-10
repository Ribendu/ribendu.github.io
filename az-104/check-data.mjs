#!/usr/bin/env node
// Data integrity check for the AZ-104 question bank and practice papers.
//
//   node check-data.mjs
//
// Exits non-zero if anything fails. Run it before pushing content changes.
//
// It guards five things:
//
//   1. Structure — four unique options, a valid key index, a topic tag the app
//      actually renders, and a non-empty explanation on every item.
//   2. Test-taking tells — a learner must not be able to beat a paper without
//      reading it. Three strategies are measured against the 25% chance
//      baseline: picking the longest option, picking the shortest, and picking
//      the second-longest (making the key second-longest every time is just as
//      exploitable as making it longest). A fourth check catches items where
//      eliminating every option containing an absolute leaves only the key.
//   3. Blueprint feasibility — each topic must hold enough questions to fill its
//      quota in a 50-question simulated exam, otherwise papers quietly fall back
//      to the whole bank and stop resembling the real exam.
//   4. Near-duplicates across the whole corpus, so a practice paper does not
//      simply replay the bank a learner has already drilled.
//   5. Boot loading — index.html fetches the bank before app.js runs, so it must
//      reference the same data file the app expects.

import fs from 'fs';
import vm from 'vm';
import path from 'path';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const DATA_FILE = 'data-az104.js';
const PAPERS = ['QUESTIONS_AZ', 'SIM_EXAM_AZ', 'SIM_EXAM_2_AZ'];
const SETS = ['TOPICS_AZ', 'FLASHCARDS_AZ', 'NOTES_AZ', 'GLOSSARY_AZ'];

// The data file declares top-level `const`s, which vm does not expose as context
// properties, so collect them with a trailing expression instead.
const names = PAPERS.concat(SETS);
const collect = '\n;({' + names.map((n) => `${n}: typeof ${n} !== "undefined" ? ${n} : undefined`).join(',') + '})';
const DATA = vm.runInNewContext(read(DATA_FILE) + collect, { window: {}, document: {} });

const ABSOLUTES = /\b(always|never|all|only|every|none|cannot|must|impossible|entirely|completely|no other)\b/i;
const MAX_TELL = 32;   // pick-longest / pick-shortest ceiling, 25% is chance
const MAX_RANK1 = 45;  // key-is-second-longest ceiling
const MAX_JACCARD = 0.55;

// Must match AZ_EXAM_QUOTA in app.js: a paper cannot be built if a topic runs dry.
const QUOTA = { identity: 12, storage: 9, compute: 12, network: 10, monitor: 7 };

const fail = [];
const note = (m) => fail.push(m);
const pct = (n, d) => Math.round((100 * n) / d);

// ---- 1. structure -----------------------------------------------------------
const TOPICS = DATA.TOPICS_AZ;
if (!TOPICS || typeof TOPICS !== 'object') note('TOPICS_AZ: missing');
for (const name of SETS.slice(1)) {
  if (!Array.isArray(DATA[name]) || !DATA[name].length) note(`${name}: missing or empty`);
}
// The 14-day study plan in app.js reads notes sections by index, up to 8.
if (Array.isArray(DATA.NOTES_AZ) && DATA.NOTES_AZ.length < 9) {
  note(`NOTES_AZ: ${DATA.NOTES_AZ.length} sections — the study plan reads up to index 8`);
}

for (const name of PAPERS) {
  const arr = DATA[name];
  if (!Array.isArray(arr)) { note(`${name}: missing or not an array`); continue; }
  arr.forEach((q, i) => {
    const at = `${name}[${i}]`;
    if (!q.q || !q.e) note(`${at}: empty question or explanation`);
    if (!TOPICS[q.t]) note(`${at}: topic tag "${q.t}" is not in TOPICS_AZ`);
    if (!Array.isArray(q.o) || q.o.length !== 4) note(`${at}: ${q.o ? q.o.length : 0} options, expected 4`);
    else if (new Set(q.o).size !== 4) note(`${at}: duplicate option text`);
    if (typeof q.a !== 'number' || q.a < 0 || q.a > 3) note(`${at}: key index ${q.a} out of range`);
  });
}

// ---- 2. tells ---------------------------------------------------------------
for (const name of PAPERS) {
  const arr = DATA[name];
  if (!Array.isArray(arr) || !arr.length) continue;
  let longest = 0, shortest = 0, rank1 = 0, leak = 0;
  arr.forEach((q) => {
    if (!Array.isArray(q.o) || q.o.length !== 4) return;
    const len = q.o.map((o) => o.length);
    const desc = [...len].sort((a, b) => b - a);
    const rank = desc.indexOf(len[q.a]);
    if (rank === 0 && len.filter((x) => x === desc[0]).length === 1) longest++;
    if (rank === 3 && len.filter((x) => x === desc[3]).length === 1) shortest++;
    if (rank === 1) rank1++;
    const survivors = q.o.map((o, k) => ({ o, k })).filter((x) => !ABSOLUTES.test(x.o));
    if (survivors.length === 1 && survivors[0].k === q.a) leak++;
  });
  if (pct(longest, arr.length) > MAX_TELL)
    note(`${name}: picking the longest option scores ${pct(longest, arr.length)}% (max ${MAX_TELL}%, chance is 25%)`);
  if (pct(shortest, arr.length) > MAX_TELL)
    note(`${name}: picking the shortest option scores ${pct(shortest, arr.length)}% (max ${MAX_TELL}%)`);
  if (pct(rank1, arr.length) > MAX_RANK1)
    note(`${name}: the key is the second-longest option ${pct(rank1, arr.length)}% of the time (max ${MAX_RANK1}%)`);
  if (leak)
    note(`${name}: ${leak} question(s) where eliminating absolutes leaves only the key`);
}

// ---- 3. blueprint feasibility ----------------------------------------------
{
  const bank = DATA.QUESTIONS_AZ;
  if (Array.isArray(bank)) {
    const have = {};
    bank.forEach((q) => { have[q.t] = (have[q.t] || 0) + 1; });
    for (const [topic, need] of Object.entries(QUOTA)) {
      if ((have[topic] || 0) < need)
        note(`QUESTIONS_AZ: topic "${topic}" has ${have[topic] || 0} questions but a paper needs ${need}`);
    }
    for (const topic of Object.keys(TOPICS || {})) {
      if (!(topic in QUOTA)) note(`QUOTA: topic "${topic}" exists in TOPICS_AZ but has no exam quota`);
    }
  }
}

// ---- 4. near-duplicates across the whole corpus -----------------------------
const words = (s) => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 3));
const jaccard = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / (a.size + b.size - n); };
const pool = [];
for (const name of PAPERS) {
  const arr = DATA[name];
  if (!Array.isArray(arr)) continue;
  arr.forEach((q, i) => { if (Array.isArray(q.o) && q.o[q.a]) pool.push({ at: `${name}[${i}]`, k: words(`${q.q} ${q.o[q.a]}`) }); });
}
for (let i = 0; i < pool.length; i++) {
  for (let j = i + 1; j < pool.length; j++) {
    const s = jaccard(pool[i].k, pool[j].k);
    if (s < MAX_JACCARD) continue;
    note(`near-duplicate ${s.toFixed(2)}: ${pool[i].at} and ${pool[j].at}`);
  }
}

// ---- 5. the boot loader fetches the bank the app actually renders ------------
{
  const html = read('index.html');
  if (!html.includes(`<script src="${DATA_FILE}"></script>`))
    note(`boot check: index.html does not load ${DATA_FILE} before app.js`);
  if (!read('sw.js').includes(`"./${DATA_FILE}"`))
    note(`boot check: sw.js does not precache ${DATA_FILE}, so the app would not work offline`);
  const app = read('app.js');
  if (!app.includes(`loadDataFile("${DATA_FILE}")`))
    note(`boot check: app.js does not self-heal by fetching ${DATA_FILE}`);
}

// ---- report -----------------------------------------------------------------
if (fail.length) {
  console.error(`check-data: ${fail.length} problem(s)\n`);
  for (const f of fail) console.error('  ' + f);
  process.exit(1);
}
const total = PAPERS.reduce((n, p) => n + (DATA[p] || []).length, 0);
console.log(`check-data: OK — ${total} questions across ${PAPERS.length} arrays, ` +
  `${DATA.FLASHCARDS_AZ.length} flashcards, ${DATA.NOTES_AZ.length} notes sections, ` +
  `${DATA.GLOSSARY_AZ.length} glossary entries. No structural faults, no tells above threshold.`);
