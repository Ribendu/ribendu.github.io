# AZ-104 Microsoft Azure Administrator — Exam Prep

Study app for Microsoft exam **AZ-104: Microsoft Azure Administrator**, fully offline.
Same engine as the ITIL Foundation study app, with the syllabus, exam shape and
question bank swapped for AZ-104.

- 📖 10 study-note sections covering all five skill areas, with comparison tables for the pairs that decide most wrong answers (availability sets vs zones, Backup vs Site Recovery, service vs private endpoints, RBAC vs Policy, the six redundancy options)
- 🃏 131 flashcards with spaced repetition (Leitner boxes, daily due queue) and text-to-speech
- ✏️ Practice quizzes by skill area with an explanation for every answer — a 307-question bank
- ⏱️ Exam simulator: **50 questions, 100 minutes, 35/50 (70%) to pass**, weighted to the published skills-measured percentages, with five modes (Warm-up, Realistic, Hard, Focus, Untimed), flag-for-review, a question map and auto-save
- 📄 Two self-contained practice papers of 50 scenario questions each, which never affect XP, coins or history
- 🔁 "Review my mistakes" deck with spaced repetition and 🎯 an adaptive "Focus mix" weighted toward your weakest areas
- 🤔 "I guessed" marking sends lucky guesses back to the review deck; 🔎 searchable EN↔ES / EN↔PT glossary, plus a 69-term concept glossary with exam tips
- 🧭 Exam readiness indicator, 🔥 daily goal and streak, per-question miss counters, 📅 a guided 14-day study plan
- 🎮 Quiz Battle — Classic, Lightning and Sudden death — pass-and-play for 2-4 players plus shareable challenge links
- 🎮 Gamification: XP with Azure-themed ranks, combo multipliers, daily and weekly missions, a 13-achievement trophy case, and a coin shop with accent themes, avatars and power-ups
- 💬 "Ask Azure": offline retrieval across the notes, flashcards, glossary and every explanation. Hidden during quizzes so it cannot be used to look up an answer
- 🌙 Light/dark theme · 📱 installable PWA with home-screen shortcuts · 🖨 printable cheat sheet and syllabus overview · ♿ skip link, aria-live announcements, reduced-motion support
- 🔒 Security headers (CSP, nosniff, referrer and permissions policies) via `render.yaml`

100% static (HTML/CSS/JS) — no server, no accounts; progress is saved in the
browser under `az104-progress-v1`, with JSON export/import to move it between
devices. The storage key is distinct from the ITIL app's, so the two never share
or overwrite each other's progress.

The interface is available in English, Spanish and Portuguese; the study content
itself is authored in English. The per-language accessors in `app.js` are intact,
so a translated bank can be dropped in later without touching the engine.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Markup, icon sprite and the boot loader |
| `app.js` | The whole engine: views, quizzes, exam, battle, gamification, i18n |
| `data-az104.js` | All content: topics, question bank, practice papers, flashcards, notes, glossary |
| `styles.css` | Theme tokens (Azure blue) and every component style |
| `guide.js` | Printable user guide, fetched on demand from Settings |
| `sw.js` | Service worker: network-first with cache fallback, full offline support |
| `check-data.mjs` | Content integrity checks — run before pushing |

## Checking the question data

Before pushing content changes, run:

```
node check-data.mjs
```

It verifies the bank and both practice papers structurally (option counts, key
indices, topic tags that the app can actually render), measures the test-taking
tells that would let a learner beat a paper without reading it (pick-longest,
pick-shortest and pick-second-longest against the 25% chance baseline, plus
questions where eliminating absolutes leaves only the key), confirms every skill
area holds enough questions to fill its quota in a 50-question paper, flags
near-duplicate questions across the whole corpus, and checks that `index.html`,
`sw.js` and `app.js` all reference the same data file. It exits non-zero on
failure.

## Deploying

The app is a static site — any static host works. `render.yaml` deploys it on
Render as a free static site with the security headers already configured.

## Content accuracy

The bank was audited module by module against the structure of the official
AZ-104 courseware (11 modules, from Administer Identity through Administer
Monitoring) and extended where a unit was thin — Azure tooling and Resource
Manager, Azure Firewall and DNS, intersite connectivity, the MARS agent and
Network Watcher. No courseware text is reproduced: the questions, notes and
flashcards are original.

A third pass then audited the bank against current Microsoft documentation
(August 2026) and added the behaviour that has changed since the courseware was
written: the retirement of NSG flow logs and the move to virtual network flow
logs, the retirement of Basic SKU public IPs, the Azure Bastion SKU tiers, the
Log Analytics agent retirement and the Analytics/Basic/Auxiliary table plans, and
Azure Backup's enhanced policies, immutable vaults and multi-user authorization.

The courseware predates the current exam in two ways, and the app follows the
current exam rather than the book:

- It still says Azure Active Directory rather than Microsoft Entra ID, and
  predates changes such as the retirement of Basic SKU public IPs. Where the book
  and current Microsoft Learn documentation disagree, the app follows Learn.
- It teaches Azure Kubernetes Service as examinable. The current skills outline
  covers containers as Azure Container Instances, Azure Container Apps and Azure
  Container Registry, so no AKS content is included — AKS appears only as a
  distractor in "which container service should you use" questions.

Azure changes constantly. Where a limit, default or portal path matters, confirm
it against current Microsoft Learn documentation before exam day. Nothing here is
reproduced from a real exam; every question, flashcard and note was written for
this app.
