// AZ-104 Microsoft Azure Administrator study app logic.
// Same engine as the ITIL Foundation study app, with the syllabus, exam shape
// and question bank swapped for AZ-104. Progress is persisted in localStorage
// under "az104-progress-v1", so the two apps never share or overwrite state.

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  // Version scheme: semantic (MAJOR.MINOR.PATCH). Superseded the original
  // sequential builds — see verKey() for how the two schemes compare.
  const APP_VERSION = "1.0.0";
  // Gold coin marker used wherever coin amounts appear in HTML templates.
  const COIN = '<svg class="ic coin-ic" aria-hidden="true"><use href="#i-coin"/></svg>';
  // Avatars stay emoji-keyed in storage (no migration), but every render site
  // draws the bespoke two-tone character for that key.
  const AV_SVG = {
    "🎓": "i-cap", "🦉": "av-owl", "🚀": "av-rocket", "🧠": "av-brain",
    "🐱": "av-cat", "🔥": "av-flame", "🥷": "av-ninja", "🦾": "av-cyborg",
    "🏆": "av-trophy", "👑": "av-crown", "🧙": "av-wizard", "💎": "av-gem",
    "🔱": "av-trident", "🐉": "av-dragon",
    "⭐": "av-star", "🤖": "av-robot", "🦊": "av-fox", "🦁": "av-lion",
    "🐝": "av-bee", "🐧": "av-penguin", "🦋": "av-butterfly", "🐺": "av-wolf",
    "🎯": "av-target", "🦅": "av-eagle", "🪐": "av-planet", "🦄": "av-unicorn",
    "☄️": "av-comet", "🧿": "av-amulet"
  };
  function avatarHtml(a, cls) {
    const sym = AV_SVG[a || "🎓"];
    // Known avatars render as an inline sprite. Anything else (e.g. a tampered
    // or imported progress value) is emitted escaped so it can never inject
    // markup when this string is dropped into innerHTML.
    return sym ? `<svg class="ic ${cls || "ava-ic"}" aria-hidden="true"><use href="#${sym}"/></svg>` : escapeHtml(a || "");
  }
  // ===== Syllabus =====
  // One syllabus only: the current AZ-104 skills outline. The simulator mirrors
  // the real exam's shape — Microsoft serves 40-60 items in 100 minutes and
  // scores them on a scaled 1000-point scale where 700 passes, so the app
  // standardises on 50 questions and a 35/50 (70%) pass mark, which is the
  // closest fixed equivalent a self-scored practice exam can offer.
  const storeKey = () => "az104-progress-v1";
  const EXAM_QUESTIONS = 50;
  const EXAM_SECONDS = 100 * 60;
  const PASS_MARK = 35;

  function loadProgress() {
    let p;
    try {
      p = JSON.parse(localStorage.getItem(storeKey())) || {};
    } catch {
      p = {};
    }
    p.answered = p.answered || 0;
    p.correct = p.correct || 0;
    p.exams = p.exams || [];
    p.missed = p.missed || {};   // question id -> {box, due}
    Object.keys(p.missed).forEach((k) => {
      if (p.missed[k] === true) p.missed[k] = { box: 0, due: Date.now() };
    });
    if (!p.srs) {                // flashcard index -> {box, due}; migrate legacy known-cards
      p.srs = {};
      Object.keys(p.knownCards || {}).forEach((i) => { p.srs[i] = { box: 3, due: Date.now() }; });
    }
    delete p.knownCards;
    p.topicStats = p.topicStats || {}; // topic -> {n, ok}
    p.topicHist = p.topicHist || {};   // topic -> recent outcomes (1 ok / 0 wrong), for trend sparklines
    p.qstats = p.qstats || {};         // question id -> {n, wrong}
    p.bookmarks = p.bookmarks || {};   // question id -> true (starred drill deck)
    p.daily = p.daily || {};           // YYYY-MM-DD -> questions answered
    p.fontScale = p.fontScale || 0;    // 0/1/2 -> 100/109/118% root font size
    if (p.xp === undefined) p.xp = 2 * (p.correct || 0) + 60 * (p.exams || []).length; // retro-credit
    if (p.coins === undefined) p.coins = (p.correct || 0) + 20 * (p.exams || []).length; // retro-credit coins
    p.avatar = p.avatar || "🎓";
    // Never trust a stored/imported avatar to be a known sprite — fall back to
    // the default rather than rendering an arbitrary string.
    if (!AV_SVG[p.avatar]) p.avatar = "🎓";
    p.ownedAvatars = p.ownedAvatars || { "🎓": true };
    p.recentExamQ = Array.isArray(p.recentExamQ) ? p.recentExamQ : [];
    p.prestige = p.prestige || 0;
    p.inv = p.inv || { hint: 0, fifty: 0, shield: 0 };
    p.ownedThemes = p.ownedThemes || {};          // coin-bought palettes
    if (p.xpBoostLeft === undefined) p.xpBoostLeft = 0; // double-XP actions remaining
    p.shielded = p.shielded || {};
    p.dx = p.dx || {};                 // YYYY-MM-DD -> {mist, r80, battle}
    p.missionsDone = p.missionsDone || {}; // YYYY-MM-DD -> {missionIdx: true}
    p.weeklyDone = p.weeklyDone || {};     // ISO-week -> {idx: true}
    p.achievements = p.achievements || {}; // id -> timestamp
    p.muted = !!p.muted;
    if (p.haptics === undefined) p.haptics = true;
    p.onboarded = !!p.onboarded;
    p.navMin = !!p.navMin;
    p.iosHintDone = !!p.iosHintDone;
    if (p.lastLevel === undefined) p.lastLevel = 0;
    if (p.boostLeft === undefined) p.boostLeft = 0; // double-coin actions remaining
    p.homeOpen = p.homeOpen || {}; // collapsible home sections
    p.planStart = p.planStart || null; // timestamp when the 14-day plan began
    p.planChecks = p.planChecks || {}; // dayIdx -> {taskIdx: true} manual checkmarks
    if (!["en", "es", "pt", "br"].includes(p.lang)) delete p.lang; // unset -> browser-language detection
    p.theme = p.theme === "dark" || p.theme === "light" ? p.theme : null;
    return p;
  }
  function saveProgress(p) {
    localStorage.setItem(storeKey(), JSON.stringify(p));
  }
  let progress = loadProgress();

  // ===== i18n =====
  const UI = {
    en: {
      "nav.home": "Home",
      "nav.notes": "Study Notes",
      "nav.flash": "Flashcards",
      "nav.practice": "Practice",
      "nav.exam": "Exam Simulator",
      "home.title": "Welcome!",
      "home.intro": "Your goal: pass <b>AZ-104: Microsoft Azure Administrator</b> — 40-60 questions, 100 minutes, <b>700/1000 to pass</b>. Study the notes, drill the flashcards, practice by skill area, then take full exam simulations until you consistently score 80%+.",
      "stat.bank": "Questions in bank",
      "stat.answered": "Answered (practice)",
      "stat.accuracy": "Practice accuracy",
      "stat.best": "Best exam score",
      "home.chart": "Exam scores (last 10 attempts)",
      "home.passline": "26 to pass",
      "home.recent": "Recent exam attempts",
      "menu.notes.h": "Study Notes",
      "menu.notes.p": "The whole skills outline condensed: identities and governance, storage, compute, virtual networking, and monitoring.",
      "menu.flash.h": "Flashcards",
      "menu.flash.p": "Flip-cards with the exact service names, limits and defaults the exam loves to test.",
      "menu.practice.h": "Practice by Topic",
      "menu.practice.p": "Untimed quizzes with instant feedback and explanations for every answer.",
      "menu.exam.h": "Exam Simulator",
      "menu.exam.p": "50 random questions, 100-minute countdown, real pass mark, full review at the end.",
      "notes.title": "Study Notes",
      "notes.sub": "Everything in the AZ-104 skills outline, organized the way the exam tests it. Tap a section to expand.",
      "flash.title": "Flashcards",
      "flash.sub": "Spaced repetition: tap the card to flip it, then mark whether you recalled it. Cards come back for review right before you'd forget them — check the 'Due today' deck daily.",
      "flash.mode.all": "All cards",
      "flash.mode.learning": "Due today",
      "flash.known": "known",
      "flash.card": "Card {a} of {b}",
      "flash.tap": "tap to reveal",
      "flash.knew": "✓ Got it",
      "flash.study": "✗ Again",
      "flash.prev": "← Previous",
      "flash.next": "Next →",
      "flash.shuffle": "Shuffle",
      "flash.empty": "No cards due right now — come back tomorrow! 🎉 Switch to 'All cards' to keep practicing.",
      "practice.title": "Practice by Topic",
      "practice.sub": "Untimed. You get instant feedback and an explanation after every answer.",
      "practice.mixed": "Mixed — all topics",
      "practice.mistakes": "Review my mistakes",
      "practice.nomistakes": "no pending mistakes 🎉",
      "practice.bookmarks": "My starred questions",
      "practice.nobookmarks": "star questions to drill them",
      "bm.add": "Star this question",
      "bm.remove": "Remove star",
      "bm.added": "Added to starred",
      "bm.removed": "Removed from starred",
      "practice.qcount": "{n} questions",
      "practice.progress": "Question {a} / {b} · {c} correct",
      "prac.rail.session": "This session",
      "prac.rail.accuracy": "Accuracy",
      "prac.rail.score": "Score",
      "prac.rail.streak": "Current streak",
      "prac.rail.best": "Best streak",
      "setup.exr.title": "Readiness",
      "setup.exr.best": "Best score",
      "setup.exr.passed": "Exams passed",
      "setup.exr.none": "No exams yet",
      "setup.exr.recnew": "New here? Take a <b>Realistic</b> exam for a true baseline.",
      "setup.exr.reclow": "Below the 35/50 pass mark — review the notes, then try <b>Warm-up</b>.",
      "setup.exr.recpass": "You're passing. Push for 42/50+ before exam day.",
      "setup.exr.recready": "Consistently strong — try <b>Hard mode</b> to be sure.",
      "setup.pcr.title": "Your practice",
      "setup.pcr.answered": "Answered",
      "setup.pcr.recstart": "Warm up with <b>Mixed — all topics</b>.",
      "setup.pcr.recfocus": "Sharpen <b>{t}</b> with the <b>Focus mix</b>.",
      "setup.pcr.recmistakes": "You have <b>{n}</b> to review — clear them first.",
      "practice.exit": "✕ Exit",
      "practice.next": "Next →",
      "practice.finish": "Finish ✓",
      "practice.correct": "Correct!",
      "practice.wrong": "Not quite — the answer is {x}.",
      "practice.done": "Round complete!",
      "practice.msg.high": "excellent, exam-ready pace! 🎉",
      "practice.msg.mid": "you'd pass — keep polishing. 👍",
      "practice.msg.low": "keep going, review the notes for this topic. 💪",
      "practice.choose": "Choose topic",
      "practice.again": "Practice again",
      "exam.title": "Exam Simulator",
      "exam.sub": "Exam-shaped practice: <b>50 random questions</b>, <b>100 minutes</b>, no feedback until the end. You need <b>35 correct (70%)</b> to pass — the closest fixed equivalent to Microsoft's 700/1000 scaled score. Flag questions to revisit them, and jump anywhere with the question map. Full review with explanations when you finish.",
      "exam.start": "Start Exam →",
      "exam.progress": "Question {a} / {b} · {n} answered",
      "exam.flag": "Flag for review",
      "exam.unflag": "Flagged — tap to remove",
      "exam.back": "← Back",
      "exam.next": "Next →",
      "exam.finishbtn": "Finish exam",
      "exam.map": "Question map",
      "exam.confirm": "You still have {n} unanswered question(s). Finish anyway?",
      "exam.timeup": "Time is up!",
      "exam.pass": "PASS ✓",
      "exam.fail": "FAIL ✗",
      "exam.summary": "{p}% — pass mark is 35/50 (70%).",
      "exam.congrats": "Congratulations! Keep this level and you're ready for the real exam. 🎉",
      "exam.keepgoing": "Review the explanations below and hit the weak topics in the notes. You'll get there. 💪",
      "exam.retry": "Take another exam",
      "exam.bytopic": "Score by topic",
      "exam.review": "Full review",
      "exam.reviewsub": "Incorrect answers show the right option and the explanation.",
      "review.all": "All questions",
      "review.wrong": "Only wrong ({n})",
      "review.flagged": "Flagged ({n})",
      "review.tap": "Tap to see the whole question",
      "review.qn": "Question {n}",
      "review.youranswer": "your answer",
      "exam.flagged": "Flagged during the exam",
      "exam.noanswer": "(not answered)",
      "exam.abort": "An exam is in progress. Leave it and lose this attempt?",
      "nav.battle": "Battle",
      "menu.battle.h": "Quiz Battle",
      "menu.battle.p": "Play against colleagues: pass-and-play rounds, a 20-second timer, and shareable challenge links.",
      "battle.title": "Quiz Battle",
      "battle.sub": "Play with your colleagues! <b>Pass & play</b> on one device (2–4 players), or play solo and share a <b>challenge link</b> — everyone who opens it gets exactly the same questions. 20 seconds per question; faster correct answers earn more points.",
      "battle.players": "Players",
      "battle.count": "Questions per player",
      "battle.playern": "Player {n}",
      "battle.start": "Start game →",
      "battle.yourname": "Your name (optional)",
      "battle.challengeinfo": "You're playing challenge #{c}. Everyone with this link gets the same questions — beat their score!",
      "battle.passto": "Pass the device to",
      "battle.ready": "I'm ready!",
      "battle.timeout": "Time's up!",
      "battle.correctfb": "Correct! +{p} pts",
      "battle.wrongfb": "The correct answer was {x}.",
      "battle.next": "Next →",
      "battle.results": "Final scores",
      "battle.winner": "{n} wins! 🎉",
      "battle.tie": "It's a tie!",
      "battle.solo.score": "Your score",
      "battle.correctcount": "{x} of {y} correct",
      "battle.again": "Play again",
      "battle.retry": "Rematch",
      "battle.share": "Share challenge link",
      "battle.copied": "Link copied! Send it to your colleagues.",
      "battle.sharetext": "I scored {p} pts in AZ-104 Quiz Battle challenge #{c} — can you beat me? {u}",
      "battle.mode": "Game mode",
      "battle.mode.classic.l": "Classic",
      "battle.mode.classic.d": "20 s per question · speed bonus points",
      "battle.mode.lightning.l": "Lightning",
      "battle.mode.lightning.d": "10 s per question · double speed bonus",
      "battle.mode.sudden.l": "Sudden death",
      "battle.mode.sudden.d": "One mistake eliminates you · longest streak wins",
      "battle.eliminated": "{n} is eliminated! 💀",
      "battle.streak": "{n} in a row",
      "battle.exit": "✕ Exit",
      "battle.abort": "A game is in progress. Leave it?",
      "battle.pts": "pts",
      "ready.none": "Take an exam simulation to see your readiness.",
      "ready.green": "Ready! Your recent scores are comfortably above the pass mark — book the exam.",
      "ready.yellow": "Almost there. You're at passing level, but build more margin before booking.",
      "ready.red": "Not yet. Keep studying and focus on your weakest topics.",
      "ready.weakest": "Weakest topic: {t}",
      "ready.drill": "Drill this topic",
      "streak.today": "Today: {x}/{g} questions",
      "streak.days": "{n}-day streak",
      "data.export": "Export progress",
      "data.import": "Import progress",
      "data.imported": "Progress imported!",
      "data.badfile": "That file doesn't look like a valid progress backup.",
      "data.confirm": "Importing will replace your current progress on this device. Continue?",
      "data.exported": "Backup saved to your device",
      "update.toast": "App updated to {v} — new questions and fixes are in.",
      "data.confirmtitle": "Import progress?",
      "data.donetitle": "Done",
      "data.badtitle": "Import failed",
      "data.reset": "Reset all progress",
      "data.resettitle": "Reset all progress?",
      "data.resetbody": "This permanently erases your XP, streaks, stats, coins, and history on this device. This can't be undone.",
      "common.ok": "OK",
      "common.cancel": "Cancel",
      "common.close": "Close",
      "ask.fab": "Ask",
      "ask.tip": "Exam tip:",
      "ask.def": "Definition",
      "ask.showall": "Show full answer",
      "ask.showless": "Show less",
      "ask.title": "Ask Azure",
      "ask.ph": "Ask a term or a question…",
      "ask.hint": "Answers come from the glossary, your study notes and flashcards — offline, nothing is sent anywhere.",
      "ask.none": "Nothing matched that. Try a single term, like “NSG” or “storage account”.",
      "ask.note": "Note",
      "ask.card": "Flashcard",
      "ask.q": "Question",
      "ask.open": "Open in Study Notes",
      "ask.more": "{n} more results",
      "common.confirmtitle": "Are you sure?",
      "common.leave": "Leave",
      "explain.whynot": "Why your choice doesn't fit —",
      "explain.why": "Why the correct one fits —",
      "hc.missions": "Missions",
      "hc.plan": "14-day study plan",
      "hc.shop": "Reward shop",
      "hc.progress": "Progress & insights",
      "flash.swipe": "Swipe right if you knew it, left to study it again",
      "hist.empty": "No exams yet — your last five results will appear here.",
      "set.title": "Settings",
      "set.appearance": "Appearance",
      "set.syllabus": "Syllabus",
      "set.syllabusdl.lbl": "Official syllabus overview",
      "set.syllabusdl": "Download / print",
      "set.guide.lbl": "User guide",
      "set.guide": "Download / print",
      "set.theme": "Theme",
      "set.font": "Text size",
      "set.lang": "Language",
      "set.sound": "Sound",
      "set.haptics": "Vibration",
      "set.on": "On",
      "set.off": "Off",
      "set.dark": "Dark",
      "set.light": "Light",
      "set.data": "Your data",
      "set.privacy": "All your data stays on this device — nothing is ever sent anywhere.",
      "smart.btn": "Smart session — study what matters now",
      "smart.cards": "{n} flashcards are due — clearing those first.",
      "streak.risk": "Your {n}-day streak is at risk — answer {m} more questions today to keep it.",
      "cmd.placeholder": "Type to jump anywhere…",
      "cmd.theme": "Toggle light/dark theme",
      "notes.search": "Search the notes…",
      "notes.noresults": "No sections match your search.",
      "upd.msg": "A new version is ready.",
      "upd.btn": "Refresh",
      "ios.hint": "Install this app: tap <b>Share</b> and then <b>Add to Home Screen</b>.",
      "ios.gotit": "Got it",
      "install.app": "Install app",
      "install.hint": "Add this app to your device for quick, offline access.",
      "ins.title": "Topic mastery",
      "ins.none": "Answer more questions to unlock your per-topic mastery.",
      "ins.eta.ready": "Forecast: your recent exam scores are at passing level — you're ready to book.",
      "ins.eta.more": "Forecast: at your current pace, about {n} more exam simulations should get you to a passing average.",
      "ins.eta.need": "Take two or more exam simulations to unlock your readiness forecast.",
      "keys.title": "Keyboard shortcuts",
      "keys.k1": "Answer a question",
      "keys.k2": "Next question",
      "keys.k3": "Flag for review (exam)",
      "keys.k4": "Previous / next question (exam)",
      "keys.k5": "Show this overlay",
      "ob.skip": "Skip",
      "ob.next": "Next",
      "ob.start": "Let's go!",
      "ob.t1": "Learn the syllabus",
      "ob.p1": "Bite-size study notes and flashcards cover every AZ-104 skill area — offline, on any device.",
      "ob.t2": "Practice smart",
      "ob.p2": "Topic quizzes and full 50-question exam simulations at three difficulty levels. Wrong answers come back until you master them.",
      "ob.t3": "Stay motivated",
      "ob.p3": "Daily missions, streaks, XP and a readiness meter tell you exactly when you're prepared to pass.",
      "missions.title": "Daily missions",
      "nav.collapse": "Collapse menu",
      "missions.weekly": "Weekly missions",
      "combo.label": "combo",
      "cheat.fast": "You answered too fast — take a moment to read each question (no XP for that one).",
      "break.msg": "You've been studying for a while — how about a short break?",
      "prestige.btn": "Prestige",
      "prestige.title": "Prestige — reset for a star?",
      "prestige.body": "Reset your XP, level, coins and stats in exchange for a permanent prestige star, a coin bounty and a 2x-coin boost. Your avatars, palettes and achievements are kept. This cannot be undone.",
      "prestige.rank": "Prestige {n}",
      "prestige.done": "Prestige {n} reached! +{c} coins and a 2x-coin boost.",
      "ach.title": "Achievements",
      "ach.unlocked": "Achievement unlocked: {n}",
      "ach.avatar": "New avatar unlocked: {a}",
      "celebrate.levelup": "Level {n} reached!",
      "w.wexam": "Take {n} exams this week",
      "w.wq": "Answer {n} questions this week",
      "w.wbattle": "Play {n} battles this week",
      "w.wflash": "Master {n} flashcards",
      "pu.skip": "Skip Token",
      "pu.skip.d": "Skip a battle question without being eliminated",
      "pu.dbl": "Double Coins",
      "pu.xp2": "Double XP",
      "pu.xp2.d": "Earn 2x XP for your next 40 actions",
      "pu.xp2.on": "Double XP active for 40 actions! \ud83c\udf20",
      "pu.freeze": "Time Extension",
      "pu.freeze.d": "Adds 60 seconds to a timed exam",
      "pu.freeze.on": "+60 seconds added \u23f1\ufe0f",
      "pu.dbl.d": "Earn 2x coins for your next 40 actions",
      "pu.dbl.on": "Double coins active for 40 actions! ✨",
      "pu.active": "active x{n}",
      "pu.use.skip": "Skip",
      "m.q": "Answer {n} questions today",
      "m.cards": "Clear your due flashcards",
      "m.exam": "Finish an exam simulation",
      "m.r80": "Score 8+ in a 10-question practice round",
      "m.battle": "Play a Quiz Battle",
      "m.mist": "Answer {n} mistake-deck questions",
      "xp.lvl": "Level {n}",
      "shop.title": "Reward shop",
      "shop.sub": "Unlock accent colors as you level up. Tap to equip.",
      "shop.themes": "Themes",
      "shop.avatars": "Avatars",
      "shop.powerups": "Power-ups",
      "shop.equipped": "Equipped",
      "battle.pickav": "Tap to change avatar",
      "shop.tap": "Tap to equip",
      "pu.hint": "Practice Hint",
      "pu.hint.d": "Removes 2 wrong options in a practice question",
      "pu.fifty": "Battle 50/50",
      "pu.fifty.d": "Removes 2 wrong options in a Quiz Battle",
      "pu.shield": "Streak Shield",
      "pu.shield.d": "Auto-protects your streak on a missed day",
      "pu.use.hint": "Hint",
      "pu.use.fifty": "50/50",
      "practice.guessed": "I guessed — review it later",
      "practice.guessedok": "Added to your mistakes deck ✓",
      "report.q": "Report this question",
      "report.copied": "Question copied to clipboard",
      "err.oops": "Something went wrong. If the app misbehaves, refresh the page.",
      "practice.scheduled": "{n} scheduled for later",
      "notes.print": "Print cheat sheet",
      "print.title": "AZ-104 Azure Administrator — Cheat Sheet",
      "print.sub": "50 questions · 100 minutes · 35/50 (70%) to pass · one correct answer per question",
      "share.card": "Score card",
      "share.saved": "Score card saved to your device",
      "share.fail": "Couldn't create the image — try again",
      "notes.glossary": "9 · Glossary EN ↔ ES",
      "notes.sources": "10 · Sources & method",
      "notes.sourcesbody": "<p><b>What this app is.</b> An independent, <b>unofficial</b> study aid for Microsoft exam <b>AZ-104: Microsoft Azure Administrator</b>. Every question, flashcard and note here was written originally for this app.</p><p><b>How it was built.</b> The material follows the publicly published <i>Skills measured</i> outline for AZ-104 — managing Azure identities and governance, implementing and managing storage, deploying and managing compute resources, implementing and managing virtual networking, and monitoring and maintaining Azure resources — together with the behaviour documented in Microsoft Learn for the services in that outline. The questions are original practice items written to reflect those objectives, and the bank has since been audited module by module against the structure of the official AZ-104 courseware and extended wherever a unit was under-covered.</p><p><b>What it is not.</b> Nothing here is copied from a real exam, and no exam questions are reproduced. Azure changes constantly: where a limit, default or portal path matters, confirm it against current Microsoft Learn documentation before exam day.</p>",
      "notes.glosssearch": "Search a term…",
      "practice.focus": "Focus mix — your weakest topics",
      "practice.missedbadge": "missed {n}×",
      "plan.title": "14-day study plan",
      "plan.intro": "A guided path from zero to exam-ready: notes first, then daily flashcards and practice, then exams of increasing difficulty. Tasks with measurable progress check themselves off; tap the rest (like reading) to mark them done.",
      "plan.start": "Start my 14-day plan",
      "plan.restart": "Restart plan",
      "plan.confirm": "Restart the plan from day 1? Your checkmarks will be cleared.",
      "plan.dayof": "Day {n} of 14",
      "plan.done": "Plan complete! If your readiness is green, book the exam. 🎓",
      "plan.progress": "{x}/{y} tasks completed",
      "task.read": "Read study notes, sections {s}",
      "task.due": "Clear your due flashcards",
      "task.q": "Answer {n} practice questions",
      "task.exam.easy": "Take a Warm-up exam",
      "task.exam.standard": "Take a Realistic exam",
      "task.exam.hard": "Take a Hard mode exam",
      "task.review": "Run a 'Review my mistakes' round",
      "task.battle": "Play a Quiz Battle with a colleague",
      "task.book": "Readiness green? Book the real exam! 🎉",
      "exam.fs": "Full screen",
      "exam.fsexit": "Exit full screen",
      "exam.pace.on": "on pace",
      "exam.pace.behind": "~{m} min behind pace",
      "exam.pace.ahead": "ahead of pace",
      "exam.avgtime": "Average time per question: {s}s.",
      "exam.totaltime": "Finished in {t}.",
      "exam.bystyle": "Score by question style",
      "style.standard": "Recall",
      "style.scenario": "Scenario",
      "style.tooling": "Tooling",
      "style.negative": "Negative",
      "keys.hint": "Tip: answer with A–D or 1–4, Enter for next, F to flag.",
      "exam.diff": "Choose your difficulty",
      "exam.de.l": "Warm-up",
      "exam.de.d": "Definition-style questions only · 120 minutes",
      "exam.ds.l": "Realistic",
      "exam.ds.d": "The real exam mix · 100 minutes",
      "exam.dh.l": "Hard mode",
      "exam.dh.d": "Scenario and trap questions, less time · 80 minutes",
      "exam.df.l": "Focus — my weak areas",
      "exam.df.d": "Questions you got wrong and your weakest areas · 100 minutes",
      "exam.du.l": "No timer",
      "exam.du.d": "The real exam mix, no time limit — relaxed practice · lower reward",
      "exam.sim.tag": "Practice paper",
      "exam.sim.title": "Simulation Exam",
      "exam.sim.sub": "Separate, self-contained practice papers of exam-style scenario questions. Each is timed with a full review at the end — and none of them affect your XP, coins or history.",
      "exam.sim.qs": "questions",
      "exam.sim.papern": "Practice exam {n}",
      "exam.sim.hard": "Hard",
      "exam.sim.qn": "{n} questions",
      "exam.sim.start": "Start",
      "exam.sim.l": "Simulation",
      "exam.simsummary": "{p}% — pass mark is {m}/{b} (65%).",
      "exam.resume": "You have an unfinished exam: {n} answered, {m} left on the clock. Resume it?",
      "exam.resumebtn": "▶ Resume exam",
      "exam.discard": "Discard",
      "notes.study": "Study this topic",
      "flash.duecount": "{n} cards due today",
      "flash.listen": "Listen",
      "footer": "Unofficial study aid for Microsoft exam AZ-104. Microsoft and Azure are trademarks of Microsoft Corporation. Good luck — you've got this! 💪",
      "pass": "PASS",
      "fail": "FAIL"
    },
    es: {
      "nav.home": "Inicio",
      "nav.notes": "Apuntes",
      "nav.flash": "Tarjetas",
      "nav.practice": "Práctica",
      "nav.exam": "Simulacro",
      "home.title": "¡Bienvenido!",
      "home.intro": "Tu meta: aprobar <b>AZ-104: Microsoft Azure Administrator</b> — 40-60 preguntas, 100 minutos, <b>700/1000 para aprobar</b>. Estudia los apuntes, repasa las tarjetas, practica por área y haz simulacros completos hasta lograr un 80%+ de forma constante.",
      "stat.bank": "Preguntas en el banco",
      "stat.answered": "Respondidas (práctica)",
      "stat.accuracy": "Precisión en práctica",
      "stat.best": "Mejor simulacro",
      "home.chart": "Puntuaciones de simulacros (últimos 10)",
      "home.passline": "26 para aprobar",
      "home.recent": "Simulacros recientes",
      "menu.notes.h": "Apuntes de estudio",
      "menu.notes.p": "Todo el temario condensado: identidades y gobernanza, almacenamiento, cómputo, redes virtuales y monitorización.",
      "menu.flash.h": "Tarjetas de memoria",
      "menu.flash.p": "Tarjetas con los nombres de servicio, límites y valores por defecto exactos que el examen adora preguntar.",
      "menu.practice.h": "Práctica por tema",
      "menu.practice.p": "Cuestionarios sin tiempo, con corrección inmediata y explicación en cada respuesta.",
      "menu.exam.h": "Simulacro de examen",
      "menu.exam.p": "50 preguntas aleatorias, cuenta atrás de 100 minutos, nota de corte real y revisión completa al final.",
      "notes.title": "Apuntes de estudio",
      "notes.sub": "Todo el temario de AZ-104, organizado tal como lo evalúa el examen. Toca una sección para expandirla.",
      "flash.title": "Tarjetas de memoria",
      "flash.sub": "Repetición espaciada: toca la tarjeta para voltearla y marca si la recordabas. Las tarjetas vuelven justo antes de que las olvides — revisa el mazo 'Para hoy' cada día.",
      "flash.mode.all": "Todas",
      "flash.mode.learning": "Para hoy",
      "flash.known": "aprendidas",
      "flash.card": "Tarjeta {a} de {b}",
      "flash.tap": "toca para ver",
      "flash.knew": "✓ Me la sé",
      "flash.study": "✗ Otra vez",
      "flash.prev": "← Anterior",
      "flash.next": "Siguiente →",
      "flash.shuffle": "Mezclar",
      "flash.empty": "No hay tarjetas pendientes por ahora — ¡vuelve mañana! 🎉 Cambia a 'Todas' para seguir repasando.",
      "practice.title": "Práctica por tema",
      "practice.sub": "Sin tiempo. Recibes corrección inmediata y una explicación tras cada respuesta.",
      "practice.mixed": "Mixto — todos los temas",
      "practice.mistakes": "Repasar mis errores",
      "practice.nomistakes": "sin errores pendientes 🎉",
      "practice.bookmarks": "Mis preguntas destacadas",
      "practice.nobookmarks": "destaca preguntas para practicarlas",
      "bm.add": "Destacar esta pregunta",
      "bm.remove": "Quitar destacada",
      "bm.added": "Añadida a destacadas",
      "bm.removed": "Quitada de destacadas",
      "practice.qcount": "{n} preguntas",
      "practice.progress": "Pregunta {a} / {b} · {c} correctas",
      "prac.rail.session": "Esta sesión",
      "prac.rail.accuracy": "Precisión",
      "prac.rail.score": "Puntuación",
      "prac.rail.streak": "Racha actual",
      "prac.rail.best": "Mejor racha",
      "setup.exr.title": "Preparación",
      "setup.exr.best": "Mejor nota",
      "setup.exr.passed": "Aprobados",
      "setup.exr.none": "Sin exámenes aún",
      "setup.exr.recnew": "¿Nuevo? Haz un examen <b>Realista</b> para tener una referencia real.",
      "setup.exr.reclow": "Por debajo del aprobado (35/50): repasa los apuntes y prueba <b>Calentamiento</b>.",
      "setup.exr.recpass": "Vas aprobando. Apunta a 42/50+ antes del examen.",
      "setup.exr.recready": "Muy sólido: prueba el <b>Modo difícil</b> para asegurarte.",
      "setup.pcr.title": "Tu práctica",
      "setup.pcr.answered": "Respondidas",
      "setup.pcr.recstart": "Empieza con <b>Mixto — todos los temas</b>.",
      "setup.pcr.recfocus": "Refuerza <b>{t}</b> con la <b>Mezcla enfocada</b>.",
      "setup.pcr.recmistakes": "Tienes <b>{n}</b> por repasar: resuélvelas primero.",
      "practice.exit": "✕ Salir",
      "practice.next": "Siguiente →",
      "practice.finish": "Terminar ✓",
      "practice.correct": "¡Correcta!",
      "practice.wrong": "No exactamente — la respuesta es {x}.",
      "practice.done": "¡Ronda completada!",
      "practice.msg.high": "¡excelente, ritmo de examen! 🎉",
      "practice.msg.mid": "aprobarías — sigue puliendo. 👍",
      "practice.msg.low": "sigue así y repasa los apuntes de este tema. 💪",
      "practice.choose": "Elegir tema",
      "practice.again": "Practicar de nuevo",
      "exam.title": "Simulacro de examen",
      "exam.sub": "Práctica con forma de examen: <b>50 preguntas aleatorias</b>, <b>100 minutos</b>, sin retroalimentación hasta el final. Necesitas <b>35 correctas (70%)</b> para aprobar — el equivalente fijo más cercano al 700/1000 escalado de Microsoft. Marca preguntas para volver a ellas y salta a cualquiera con el mapa. Revisión completa con explicaciones al terminar.",
      "exam.start": "Comenzar examen →",
      "exam.progress": "Pregunta {a} / {b} · {n} respondidas",
      "exam.flag": "Marcar para revisar",
      "exam.unflag": "Marcada — toca para quitar",
      "exam.back": "← Atrás",
      "exam.next": "Siguiente →",
      "exam.finishbtn": "Terminar examen",
      "exam.map": "Mapa de preguntas",
      "exam.confirm": "Aún tienes {n} pregunta(s) sin responder. ¿Terminar de todos modos?",
      "exam.timeup": "¡Se acabó el tiempo!",
      "exam.pass": "APROBADO ✓",
      "exam.fail": "NO APROBADO ✗",
      "exam.summary": "{p}% — la nota de corte es 35/50 (70%).",
      "exam.congrats": "¡Felicitaciones! Mantén este nivel y estás listo para el examen real. 🎉",
      "exam.keepgoing": "Revisa las explicaciones de abajo y refuerza los temas débiles en los apuntes. Lo vas a lograr. 💪",
      "exam.retry": "Hacer otro simulacro",
      "exam.bytopic": "Puntuación por tema",
      "exam.review": "Revisión completa",
      "exam.reviewsub": "Las respuestas incorrectas muestran la opción correcta y la explicación.",
      "review.all": "Todas las preguntas",
      "review.wrong": "Solo falladas ({n})",
      "review.flagged": "Marcadas ({n})",
      "review.tap": "Toca para ver la pregunta completa",
      "review.qn": "Pregunta {n}",
      "review.youranswer": "tu respuesta",
      "exam.flagged": "Marcada durante el examen",
      "exam.noanswer": "(sin responder)",
      "exam.abort": "Hay un examen en curso. ¿Salir y perder este intento?",
      "nav.battle": "Duelo",
      "menu.battle.h": "Duelo de preguntas",
      "menu.battle.p": "Juega contra tus colegas: rondas pasando el dispositivo, temporizador de 20 segundos y retos por enlace.",
      "battle.title": "Duelo de preguntas",
      "battle.sub": "¡Juega con tus colegas! <b>Pasa y juega</b> en un solo dispositivo (2–4 jugadores), o juega solo y comparte un <b>enlace de reto</b> — todos los que lo abran reciben exactamente las mismas preguntas. 20 segundos por pregunta; responder bien más rápido da más puntos.",
      "battle.players": "Jugadores",
      "battle.count": "Preguntas por jugador",
      "battle.playern": "Jugador {n}",
      "battle.start": "Comenzar juego →",
      "battle.yourname": "Tu nombre (opcional)",
      "battle.challengeinfo": "Estás jugando el reto #{c}. Todos los que tengan este enlace reciben las mismas preguntas — ¡supera su puntaje!",
      "battle.passto": "Pasa el dispositivo a",
      "battle.ready": "¡Listo!",
      "battle.timeout": "¡Se acabó el tiempo!",
      "battle.correctfb": "¡Correcta! +{p} pts",
      "battle.wrongfb": "La respuesta correcta era {x}.",
      "battle.next": "Siguiente →",
      "battle.results": "Puntuación final",
      "battle.winner": "¡Gana {n}! 🎉",
      "battle.tie": "¡Empate!",
      "battle.solo.score": "Tu puntaje",
      "battle.correctcount": "{x} de {y} correctas",
      "battle.again": "Jugar de nuevo",
      "battle.retry": "Revancha",
      "battle.share": "Compartir enlace de reto",
      "battle.copied": "¡Enlace copiado! Envíalo a tus colegas.",
      "battle.sharetext": "Hice {p} pts en el reto #{c} del Duelo AZ-104 — ¿puedes superarme? {u}",
      "battle.mode": "Modo de juego",
      "battle.mode.classic.l": "Clásico",
      "battle.mode.classic.d": "20 s por pregunta · puntos por velocidad",
      "battle.mode.lightning.l": "Relámpago",
      "battle.mode.lightning.d": "10 s por pregunta · doble bono de velocidad",
      "battle.mode.sudden.l": "Muerte súbita",
      "battle.mode.sudden.d": "Un error te elimina · gana la racha más larga",
      "battle.eliminated": "¡{n} queda eliminado! 💀",
      "battle.streak": "{n} seguidas",
      "battle.exit": "✕ Salir",
      "battle.abort": "Hay un juego en curso. ¿Salir?",
      "battle.pts": "pts",
      "ready.none": "Haz un simulacro para ver tu nivel de preparación.",
      "ready.green": "¡Listo! Tus puntajes recientes superan con margen la nota de corte — agenda el examen.",
      "ready.yellow": "Casi. Estás en nivel de aprobar, pero gana más margen antes de agendar.",
      "ready.red": "Aún no. Sigue estudiando y enfócate en tus temas más débiles.",
      "ready.weakest": "Tema más débil: {t}",
      "ready.drill": "Practicar este tema",
      "streak.today": "Hoy: {x}/{g} preguntas",
      "streak.days": "Racha de {n} días",
      "data.export": "Exportar progreso",
      "data.import": "Importar progreso",
      "data.imported": "¡Progreso importado!",
      "data.badfile": "Ese archivo no parece un respaldo de progreso válido.",
      "data.confirm": "Importar reemplazará tu progreso actual en este dispositivo. ¿Continuar?",
      "data.exported": "Copia de seguridad guardada en tu dispositivo",
      "update.toast": "App actualizada a {v}: nuevas preguntas y mejoras ya disponibles.",
      "data.confirmtitle": "¿Importar progreso?",
      "data.donetitle": "Listo",
      "data.badtitle": "Error al importar",
      "data.reset": "Restablecer todo el progreso",
      "data.resettitle": "¿Restablecer todo el progreso?",
      "data.resetbody": "Esto borra permanentemente tu XP, rachas, estadísticas, monedas e historial en este dispositivo. No se puede deshacer.",
      "common.ok": "Aceptar",
      "common.cancel": "Cancelar",
      "common.close": "Cerrar",
      "ask.fab": "Consultar",
      "ask.tip": "Consejo de examen:",
      "ask.def": "Definici\u00f3n",
      "ask.showall": "Ver respuesta completa",
      "ask.showless": "Ver menos",
      "ask.title": "Consulta Azure",
      "ask.ph": "Escribe un término o una pregunta…",
      "ask.hint": "Las respuestas salen del glosario, tus apuntes y tarjetas — sin conexión, no se envía nada a ningún sitio.",
      "ask.none": "Nada coincide. Prueba con un solo término, como “NSG” o “cuenta de almacenamiento”.",
      "ask.note": "Apunte",
      "ask.card": "Tarjeta",
      "ask.q": "Pregunta",
      "ask.open": "Abrir en los apuntes",
      "ask.more": "{n} resultados más",
      "common.confirmtitle": "¿Estás seguro?",
      "common.leave": "Salir",
      "explain.whynot": "Por qué tu opción no encaja —",
      "explain.why": "Por qué la correcta sí encaja —",
      "hc.missions": "Misiones",
      "hc.plan": "Plan de estudio de 14 días",
      "hc.shop": "Tienda de recompensas",
      "hc.progress": "Progreso y análisis",
      "flash.swipe": "Desliza a la derecha si la sabías, a la izquierda para repasarla",
      "hist.empty": "Aún no hay simulacros: tus últimos cinco resultados aparecerán aquí.",
      "set.title": "Ajustes",
      "set.appearance": "Apariencia",
      "set.syllabus": "Temario",
      "set.syllabusdl.lbl": "Resumen del temario oficial",
      "set.syllabusdl": "Descargar / imprimir",
      "set.guide.lbl": "Guía de usuario",
      "set.guide": "Descargar / imprimir",
      "set.theme": "Tema",
      "set.font": "Tamaño del texto",
      "set.lang": "Idioma",
      "set.sound": "Sonido",
      "set.haptics": "Vibración",
      "set.on": "Sí",
      "set.off": "No",
      "set.dark": "Oscuro",
      "set.light": "Claro",
      "set.data": "Tus datos",
      "set.privacy": "Todos tus datos se quedan en este dispositivo: nunca se envía nada a ningún lado.",
      "smart.btn": "Sesión inteligente: estudia lo que toca ahora",
      "smart.cards": "Tienes {n} tarjetas pendientes: primero esas.",
      "streak.risk": "Tu racha de {n} días está en riesgo: responde {m} preguntas más hoy para mantenerla.",
      "cmd.placeholder": "Escribe para ir a cualquier parte…",
      "cmd.theme": "Cambiar tema claro/oscuro",
      "notes.search": "Buscar en los apuntes…",
      "notes.noresults": "Ninguna sección coincide con tu búsqueda.",
      "upd.msg": "Hay una nueva versión lista.",
      "upd.btn": "Actualizar",
      "ios.hint": "Instala esta app: toca <b>Compartir</b> y luego <b>Añadir a pantalla de inicio</b>.",
      "ios.gotit": "Entendido",
      "install.app": "Instalar app",
      "install.hint": "Añade esta app a tu dispositivo para acceso rápido y sin conexión.",
      "ins.title": "Dominio por tema",
      "ins.none": "Responde más preguntas para desbloquear tu dominio por tema.",
      "ins.eta.ready": "Pronóstico: tus simulacros recientes están en nivel de aprobado — puedes agendar.",
      "ins.eta.more": "Pronóstico: a tu ritmo actual, unos {n} simulacros más te llevarán a un promedio aprobatorio.",
      "ins.eta.need": "Haz dos o más simulacros para desbloquear tu pronóstico de preparación.",
      "keys.title": "Atajos de teclado",
      "keys.k1": "Responder una pregunta",
      "keys.k2": "Siguiente pregunta",
      "keys.k3": "Marcar para revisar (examen)",
      "keys.k4": "Pregunta anterior / siguiente (examen)",
      "keys.k5": "Mostrar esta ayuda",
      "ob.skip": "Saltar",
      "ob.next": "Siguiente",
      "ob.start": "¡Vamos!",
      "ob.t1": "Aprende el temario",
      "ob.p1": "Apuntes breves y tarjetas de estudio cubren todas las áreas del AZ-104 — sin conexión y en cualquier dispositivo.",
      "ob.t2": "Practica con cabeza",
      "ob.p2": "Cuestionarios por tema y simulacros completos de 50 preguntas en tres niveles. Las respuestas falladas vuelven hasta que las domines.",
      "ob.t3": "Mantén la motivación",
      "ob.p3": "Misiones diarias, rachas, XP y un medidor de preparación te dicen exactamente cuándo estás listo para aprobar.",
      "missions.title": "Misiones diarias",
      "nav.collapse": "Contraer menú",
      "missions.weekly": "Misiones semanales",
      "combo.label": "combo",
      "cheat.fast": "Respondiste demasiado rápido: tómate un momento para leer cada pregunta (sin XP por esa).",
      "break.msg": "Llevas un buen rato estudiando, ¿te tomas un descanso corto?",
      "prestige.btn": "Prestigio",
      "prestige.title": "Prestigio: ¿reiniciar por una estrella?",
      "prestige.body": "Reinicia tu XP, nivel, monedas y estadísticas a cambio de una estrella de prestigio permanente, un botín de monedas y un boost de monedas x2. Tus avatares, paletas y logros se conservan. No se puede deshacer.",
      "prestige.rank": "Prestigio {n}",
      "prestige.done": "¡Prestigio {n} alcanzado! +{c} monedas y un boost de monedas x2.",
      "ach.title": "Logros",
      "ach.unlocked": "¡Logro desbloqueado: {n}!",
      "ach.avatar": "Nuevo avatar desbloqueado: {a}",
      "celebrate.levelup": "¡Nivel {n} alcanzado!",
      "w.wexam": "Haz {n} simulacros esta semana",
      "w.wq": "Responde {n} preguntas esta semana",
      "w.wbattle": "Juega {n} duelos esta semana",
      "w.wflash": "Domina {n} tarjetas",
      "pu.skip": "Ficha de Salto",
      "pu.skip.d": "Salta una pregunta de duelo sin ser eliminado",
      "pu.dbl": "Monedas Dobles",
      "pu.xp2": "XP Doble",
      "pu.xp2.d": "Gana 2x XP en tus pr\u00f3ximas 40 acciones",
      "pu.xp2.on": "\u00a1XP doble activo por 40 acciones! \ud83c\udf20",
      "pu.freeze": "Tiempo Extra",
      "pu.freeze.d": "A\u00f1ade 60 segundos a un examen cronometrado",
      "pu.freeze.on": "+60 segundos a\u00f1adidos \u23f1\ufe0f",
      "pu.dbl.d": "Gana 2x monedas en tus próximas 40 acciones",
      "pu.dbl.on": "¡Monedas dobles activas por 40 acciones! ✨",
      "pu.active": "activo x{n}",
      "pu.use.skip": "Saltar",
      "m.q": "Responde {n} preguntas hoy",
      "m.cards": "Despeja tus tarjetas pendientes",
      "m.exam": "Termina un simulacro de examen",
      "m.r80": "Logra 8+ en una ronda de práctica de 10",
      "m.battle": "Juega un Duelo de preguntas",
      "m.mist": "Responde {n} preguntas de tu mazo de errores",
      "xp.lvl": "Nivel {n}",
      "shop.title": "Tienda de recompensas",
      "shop.sub": "Desbloquea colores de acento al subir de nivel. Toca para equipar.",
      "shop.themes": "Temas",
      "shop.avatars": "Avatares",
      "shop.powerups": "Mejoras",
      "shop.equipped": "Equipado",
      "battle.pickav": "Toca para cambiar avatar",
      "shop.tap": "Toca para equipar",
      "pu.hint": "Pista de Práctica",
      "pu.hint.d": "Elimina 2 opciones incorrectas en una pregunta de práctica",
      "pu.fifty": "50/50 de Duelo",
      "pu.fifty.d": "Elimina 2 opciones incorrectas en un Duelo",
      "pu.shield": "Escudo de Racha",
      "pu.shield.d": "Protege tu racha automáticamente en un día perdido",
      "pu.use.hint": "Pista",
      "pu.use.fifty": "50/50",
      "practice.guessed": "La adiviné — repasarla después",
      "practice.guessedok": "Agregada a tu mazo de errores ✓",
      "report.q": "Informar de esta pregunta",
      "report.copied": "Pregunta copiada al portapapeles",
      "err.oops": "Algo salió mal. Si la app falla, recarga la página.",
      "practice.scheduled": "{n} programadas para después",
      "notes.print": "Imprimir hoja de repaso",
      "print.title": "AZ-104 Azure Administrator — Hoja de repaso",
      "print.sub": "50 preguntas · 100 minutos · 35/50 (70%) para aprobar · una respuesta correcta por pregunta",
      "share.card": "Tarjeta de puntaje",
      "share.saved": "Tarjeta de puntaje guardada en tu dispositivo",
      "share.fail": "No se pudo crear la imagen — inténtalo de nuevo",
      "notes.glossary": "9 · Glosario EN ↔ ES",
      "notes.sources": "10 · Fuentes y método",
      "notes.sourcesbody": "<p><b>Qué es esta app.</b> Una ayuda de estudio independiente y <b>no oficial</b> para el examen <b>AZ-104: Microsoft Azure Administrator</b>. Cada pregunta, tarjeta y nota se redactó originalmente para esta app.</p><p><b>Cómo se creó.</b> El material sigue el temario público <i>Skills measured</i> del AZ-104 — identidades y gobernanza, almacenamiento, recursos de cómputo, redes virtuales y monitorización — junto con el comportamiento documentado en Microsoft Learn. Las preguntas son originales, y el banco se ha auditado módulo a módulo frente a la estructura del material oficial de AZ-104, ampliándolo donde faltaba cobertura.</p><p><b>Qué no es.</b> Nada aquí está copiado de un examen real. Azure cambia constantemente: confirma límites, valores por defecto y rutas del portal en la documentación actual de Microsoft Learn antes del examen.</p>",
      "notes.glosssearch": "Buscar un término…",
      "practice.focus": "Mezcla enfocada — tus temas más débiles",
      "practice.missedbadge": "fallada {n}×",
      "plan.title": "Plan de estudio de 14 días",
      "plan.intro": "Una ruta guiada de cero a listo para el examen: primero los apuntes, luego tarjetas y práctica diarias, y simulacros de dificultad creciente. Las tareas con progreso medible se marcan solas; toca las demás (como la lectura) para marcarlas.",
      "plan.start": "Comenzar mi plan de 14 días",
      "plan.restart": "Reiniciar plan",
      "plan.confirm": "¿Reiniciar el plan desde el día 1? Se borrarán tus marcas.",
      "plan.dayof": "Día {n} de 14",
      "plan.done": "¡Plan completado! Si tu preparación está en verde, agenda el examen. 🎓",
      "plan.progress": "{x}/{y} tareas completadas",
      "task.read": "Leer los apuntes, secciones {s}",
      "task.due": "Despejar tus tarjetas pendientes",
      "task.q": "Responder {n} preguntas de práctica",
      "task.exam.easy": "Hacer un simulacro Calentamiento",
      "task.exam.standard": "Hacer un simulacro Realista",
      "task.exam.hard": "Hacer un simulacro Modo difícil",
      "task.review": "Hacer una ronda de 'Repasar mis errores'",
      "task.battle": "Jugar un Duelo de preguntas con un colega",
      "task.book": "¿Preparación en verde? ¡Agenda el examen real! 🎉",
      "exam.fs": "Pantalla completa",
      "exam.fsexit": "Salir de pantalla completa",
      "exam.pace.on": "a buen ritmo",
      "exam.pace.behind": "~{m} min por detrás del ritmo",
      "exam.pace.ahead": "por delante del ritmo",
      "exam.avgtime": "Tiempo promedio por pregunta: {s}s.",
      "exam.totaltime": "Terminado en {t}.",
      "exam.bystyle": "Puntuación por estilo de pregunta",
      "style.standard": "Recuerdo",
      "style.scenario": "Escenario",
      "style.tooling": "Herramientas",
      "style.negative": "Negativa",
      "keys.hint": "Consejo: responde con A–D o 1–4, Enter para siguiente, F para marcar.",
      "exam.diff": "Elige la dificultad",
      "exam.de.l": "Calentamiento",
      "exam.de.d": "Solo preguntas de definición · 120 minutos",
      "exam.ds.l": "Realista",
      "exam.ds.d": "La mezcla del examen real · 100 minutos",
      "exam.dh.l": "Modo difícil",
      "exam.dh.d": "Preguntas de escenario y trampa, menos tiempo · 80 minutos",
      "exam.df.l": "Enfoque — mis áreas débiles",
      "exam.df.d": "Preguntas que fallaste y tus áreas más débiles · 100 minutos",
      "exam.du.l": "Sin cronómetro",
      "exam.du.d": "La mezcla del examen real, sin límite de tiempo — práctica relajada · menor recompensa",
      "exam.sim.tag": "Prueba de práctica",
      "exam.sim.title": "Examen de simulación",
      "exam.sim.sub": "Pruebas de práctica independientes con preguntas de escenario tipo examen. Cada una es cronometrada y con una revisión completa al final, y ninguna afecta a tu XP, monedas ni historial.",
      "exam.sim.qs": "preguntas",
      "exam.sim.papern": "Examen de práctica {n}",
      "exam.sim.hard": "Difícil",
      "exam.sim.qn": "{n} preguntas",
      "exam.sim.start": "Iniciar",
      "exam.sim.l": "Simulación",
      "exam.simsummary": "{p}% — la nota de corte es {m}/{b} (65%).",
      "exam.resume": "Tienes un examen sin terminar: {n} respondidas, quedan {m} en el reloj. ¿Continuarlo?",
      "exam.resumebtn": "▶ Continuar examen",
      "exam.discard": "Descartar",
      "notes.study": "Estudiar este tema",
      "flash.duecount": "{n} tarjetas para hoy",
      "flash.listen": "Escuchar",
      "footer": "Ayuda de estudio no oficial para el examen AZ-104 de Microsoft. Microsoft y Azure son marcas de Microsoft Corporation. ¡Mucha suerte — tú puedes! 💪",
      "pass": "APROBADO",
      "fail": "NO APROBADO"
    },
    pt: {
      "nav.home": "Início",
      "nav.notes": "Apontamentos",
      "nav.flash": "Cartões de estudo",
      "nav.practice": "Prática",
      "nav.exam": "Simulador de exame",
      "home.title": "Bem-vindo!",
      "home.intro": "O teu objetivo: passar no <b>AZ-104: Microsoft Azure Administrator</b> — 40-60 perguntas, 100 minutos, <b>700/1000 para passar</b>. Estuda os apontamentos, treina os cartões, pratica por área e faz simulações completas até teres 80%+ de forma consistente.",
      "stat.bank": "Perguntas no banco",
      "stat.answered": "Respondidas (prática)",
      "stat.accuracy": "Precisão na prática",
      "stat.best": "Melhor nota de exame",
      "home.chart": "Notas de exame (últimas 10 tentativas)",
      "home.passline": "26 para passar",
      "home.recent": "Tentativas de exame recentes",
      "menu.notes.h": "Apontamentos",
      "menu.notes.p": "Todo o programa condensado: identidades e governação, armazenamento, computação, redes virtuais e monitorização.",
      "menu.flash.h": "Cartões de estudo",
      "menu.flash.p": "Cartões com os nomes de serviço, limites e predefinições exatos que o exame adora testar.",
      "menu.practice.h": "Prática por tópico",
      "menu.practice.p": "Questionários sem tempo, com feedback imediato e explicações para cada resposta.",
      "menu.exam.h": "Simulador de exame",
      "menu.exam.p": "50 perguntas aleatórias, contagem decrescente de 100 minutos, nota mínima real e revisão completa no fim.",
      "notes.title": "Apontamentos",
      "notes.sub": "Tudo o que está no programa do AZ-104, organizado como o exame testa. Toca numa secção para expandir.",
      "flash.title": "Cartões de estudo",
      "flash.sub": "Repetição espaçada: toca no cartão para o virar e marca se te lembraste. Os cartões voltam para revisão mesmo antes de os esqueceres — consulta o baralho 'Para hoje' todos os dias.",
      "flash.mode.all": "Todos os cartões",
      "flash.mode.learning": "Para hoje",
      "flash.known": "sabidos",
      "flash.card": "Cartão {a} de {b}",
      "flash.tap": "toca para revelar",
      "flash.knew": "✓ Acertei",
      "flash.study": "✗ Outra vez",
      "flash.prev": "← Anterior",
      "flash.next": "Seguinte →",
      "flash.shuffle": "Baralhar",
      "flash.empty": "Não há cartões para rever agora — volta amanhã! 🎉 Muda para 'Todos os cartões' para continuares a praticar.",
      "practice.title": "Prática por tópico",
      "practice.sub": "Sem tempo. Recebes feedback imediato e uma explicação depois de cada resposta.",
      "practice.mixed": "Mistura — todos os tópicos",
      "practice.mistakes": "Rever os meus erros",
      "practice.nomistakes": "sem erros pendentes 🎉",
      "practice.bookmarks": "As minhas perguntas destacadas",
      "practice.nobookmarks": "destaca perguntas para as praticar",
      "bm.add": "Destacar esta pergunta",
      "bm.remove": "Remover destaque",
      "bm.added": "Adicionada às destacadas",
      "bm.removed": "Removida das destacadas",
      "practice.qcount": "{n} perguntas",
      "practice.progress": "Pergunta {a} / {b} · {c} certas",
      "prac.rail.session": "Esta sessão",
      "prac.rail.accuracy": "Precisão",
      "prac.rail.score": "Pontuação",
      "prac.rail.streak": "Sequência atual",
      "prac.rail.best": "Melhor sequência",
      "setup.exr.title": "Preparação",
      "setup.exr.best": "Melhor nota",
      "setup.exr.passed": "Aprovados",
      "setup.exr.none": "Sem exames ainda",
      "setup.exr.recnew": "Novo por aqui? Faz um exame <b>Realista</b> para teres uma referência real.",
      "setup.exr.reclow": "Abaixo da nota de aprovação (35/50): revê os apontamentos e tenta <b>Aquecimento</b>.",
      "setup.exr.recpass": "Estás a passar. Aponta a 42/50+ antes do exame.",
      "setup.exr.recready": "Consistentemente forte: experimenta o <b>Modo difícil</b> para teres a certeza.",
      "setup.pcr.title": "A tua prática",
      "setup.pcr.answered": "Respondidas",
      "setup.pcr.recstart": "Aquece com <b>Mistura — todos os tópicos</b>.",
      "setup.pcr.recfocus": "Aperfeiçoa <b>{t}</b> com a <b>Mistura focada</b>.",
      "setup.pcr.recmistakes": "Tens <b>{n}</b> para rever — resolve-as primeiro.",
      "practice.exit": "✕ Sair",
      "practice.next": "Seguinte →",
      "practice.finish": "Terminar ✓",
      "practice.correct": "Certo!",
      "practice.wrong": "Não é bem assim — a resposta é {x}.",
      "practice.done": "Ronda concluída!",
      "practice.msg.high": "excelente, ritmo de exame! 🎉",
      "practice.msg.mid": "passarias — continua a polir. 👍",
      "practice.msg.low": "continua, revê os apontamentos deste tópico. 💪",
      "practice.choose": "Escolher tópico",
      "practice.again": "Praticar outra vez",
      "exam.title": "Simulador de exame",
      "exam.sub": "Prática com o formato do exame: <b>50 perguntas aleatórias</b>, <b>100 minutos</b>, sem feedback até ao fim. Precisas de <b>35 certas (70%)</b> para passar — o equivalente fixo mais próximo do 700/1000 escalado da Microsoft. Marca perguntas para voltares a elas e salta com o mapa. Revisão completa com explicações no fim.",
      "exam.start": "Começar exame →",
      "exam.progress": "Pergunta {a} / {b} · {n} respondidas",
      "exam.flag": "Marcar para rever",
      "exam.unflag": "Marcada — toca para desmarcar",
      "exam.back": "← Voltar",
      "exam.next": "Seguinte →",
      "exam.finishbtn": "Terminar exame",
      "exam.map": "Mapa de perguntas",
      "exam.confirm": "Ainda tens {n} pergunta(s) por responder. Terminar mesmo assim?",
      "exam.timeup": "Acabou o tempo!",
      "exam.pass": "APROVADO ✓",
      "exam.fail": "REPROVADO ✗",
      "exam.summary": "{p}% — a nota de passagem é 35/50 (70%).",
      "exam.congrats": "Parabéns! Mantém este nível e estás pronto para o exame verdadeiro. 🎉",
      "exam.keepgoing": "Revê as explicações abaixo e ataca os tópicos fracos nos apontamentos. Vais lá chegar. 💪",
      "exam.retry": "Fazer outro exame",
      "exam.bytopic": "Nota por tópico",
      "exam.review": "Revisão completa",
      "exam.reviewsub": "As respostas erradas mostram a opção certa e a explicação.",
      "review.all": "Todas as perguntas",
      "review.wrong": "Só as erradas ({n})",
      "review.flagged": "Marcadas ({n})",
      "review.tap": "Toca para ver a pergunta completa",
      "review.qn": "Pergunta {n}",
      "review.youranswer": "a tua resposta",
      "exam.flagged": "Marcada durante o exame",
      "exam.noanswer": "(sem resposta)",
      "exam.abort": "Há um exame em curso. Queres sair e perder esta tentativa?",
      "nav.battle": "Batalha",
      "menu.battle.h": "Batalha de quiz",
      "menu.battle.p": "Joga contra colegas: rondas de passar o dispositivo, temporizador de 20 segundos e ligações de desafio para partilhar.",
      "battle.title": "Batalha de quiz",
      "battle.sub": "Joga com os teus colegas! <b>Passa e joga</b> num só dispositivo (2–4 jogadores), ou joga sozinho e partilha uma <b>ligação de desafio</b> — todos os que a abrirem recebem exatamente as mesmas perguntas. 20 segundos por pergunta; respostas certas mais rápidas valem mais pontos.",
      "battle.players": "Jogadores",
      "battle.count": "Perguntas por jogador",
      "battle.playern": "Jogador {n}",
      "battle.start": "Começar jogo →",
      "battle.yourname": "O teu nome (opcional)",
      "battle.challengeinfo": "Estás a jogar o desafio #{c}. Todos com esta ligação recebem as mesmas perguntas — bate o recorde deles!",
      "battle.passto": "Passa o dispositivo a",
      "battle.ready": "Estou pronto!",
      "battle.timeout": "Acabou o tempo!",
      "battle.correctfb": "Certo! +{p} pts",
      "battle.wrongfb": "A resposta certa era {x}.",
      "battle.next": "Seguinte →",
      "battle.results": "Pontuações finais",
      "battle.winner": "{n} venceu! 🎉",
      "battle.tie": "Empate!",
      "battle.solo.score": "A tua pontuação",
      "battle.correctcount": "{x} de {y} certas",
      "battle.again": "Jogar outra vez",
      "battle.retry": "Desforra",
      "battle.share": "Partilhar ligação de desafio",
      "battle.copied": "Ligação copiada! Envia-a aos teus colegas.",
      "battle.sharetext": "Fiz {p} pts no desafio #{c} da Batalha de quiz AZ-104 — consegues bater-me? {u}",
      "battle.mode": "Modo de jogo",
      "battle.mode.classic.l": "Clássico",
      "battle.mode.classic.d": "20 s por pergunta · bónus de velocidade",
      "battle.mode.lightning.l": "Relâmpago",
      "battle.mode.lightning.d": "10 s por pergunta · bónus de velocidade a dobrar",
      "battle.mode.sudden.l": "Morte súbita",
      "battle.mode.sudden.d": "Um erro elimina-te · ganha a maior sequência",
      "battle.eliminated": "{n} foi eliminado! 💀",
      "battle.streak": "{n} seguidas",
      "battle.exit": "✕ Sair",
      "battle.abort": "Há um jogo em curso. Queres sair?",
      "battle.pts": "pts",
      "ready.none": "Faz uma simulação de exame para veres a tua preparação.",
      "ready.green": "Pronto! As tuas notas recentes estão confortavelmente acima da nota de passagem — marca o exame.",
      "ready.yellow": "Quase lá. Estás ao nível de passagem, mas ganha mais margem antes de marcares.",
      "ready.red": "Ainda não. Continua a estudar e foca-te nos teus tópicos mais fracos.",
      "ready.weakest": "Tópico mais fraco: {t}",
      "ready.drill": "Treinar este tópico",
      "streak.today": "Hoje: {x}/{g} perguntas",
      "streak.days": "Sequência de {n} dias",
      "data.export": "Exportar progresso",
      "data.import": "Importar progresso",
      "data.imported": "Progresso importado!",
      "data.badfile": "Esse ficheiro não parece uma cópia de segurança de progresso válida.",
      "data.confirm": "Importar vai substituir o teu progresso atual neste dispositivo. Continuar?",
      "data.exported": "Cópia de segurança guardada no teu dispositivo",
      "update.toast": "App atualizada para {v} — novas perguntas e melhorias já disponíveis.",
      "data.confirmtitle": "Importar progresso?",
      "data.donetitle": "Concluído",
      "data.badtitle": "Falha na importação",
      "data.reset": "Repor todo o progresso",
      "data.resettitle": "Repor todo o progresso?",
      "data.resetbody": "Isto apaga permanentemente o teu XP, sequências, estatísticas, moedas e histórico neste dispositivo. Não pode ser anulado.",
      "common.ok": "OK",
      "common.cancel": "Cancelar",
      "common.close": "Fechar",
      "ask.fab": "Consultar",
      "ask.tip": "Dica de exame:",
      "ask.def": "Defini\u00e7\u00e3o",
      "ask.showall": "Ver resposta completa",
      "ask.showless": "Ver menos",
      "ask.title": "Consulta Azure",
      "ask.ph": "Escreve um termo ou uma pergunta…",
      "ask.hint": "As respostas vêm do glossário, dos teus apontamentos e cartões — offline, nada é enviado para lado nenhum.",
      "ask.none": "Nada corresponde. Tenta um único termo, como “NSG” ou “conta de armazenamento”.",
      "ask.note": "Apontamento",
      "ask.card": "Cartão",
      "ask.q": "Pergunta",
      "ask.open": "Abrir nos apontamentos",
      "ask.more": "mais {n} resultados",
      "common.confirmtitle": "Tens a certeza?",
      "common.leave": "Sair",
      "explain.whynot": "Porque é que a tua escolha não encaixa —",
      "explain.why": "Porque é que a certa encaixa —",
      "hc.missions": "Missões",
      "hc.plan": "Plano de estudo de 14 dias",
      "hc.shop": "Loja de recompensas",
      "hc.progress": "Progresso e análises",
      "flash.swipe": "Desliza para a direita se sabias, para a esquerda para estudares outra vez",
      "hist.empty": "Ainda sem exames — os teus últimos cinco resultados vão aparecer aqui.",
      "set.title": "Definições",
      "set.appearance": "Aspeto",
      "set.syllabus": "Programa",
      "set.syllabusdl.lbl": "Resumo do programa oficial",
      "set.syllabusdl": "Transferir / imprimir",
      "set.guide.lbl": "Guia do utilizador",
      "set.guide": "Transferir / imprimir",
      "set.theme": "Tema",
      "set.font": "Tamanho do texto",
      "set.lang": "Idioma",
      "set.sound": "Som",
      "set.haptics": "Vibração",
      "set.on": "Ligado",
      "set.off": "Desligado",
      "set.dark": "Escuro",
      "set.light": "Claro",
      "set.data": "Os teus dados",
      "set.privacy": "Todos os teus dados ficam neste dispositivo — nada é enviado para lado nenhum.",
      "smart.btn": "Sessão inteligente — estuda o que importa agora",
      "smart.cards": "{n} cartões para rever — vamos despachar esses primeiro.",
      "streak.risk": "A tua sequência de {n} dias está em risco — responde a mais {m} perguntas hoje para a manteres.",
      "cmd.placeholder": "Escreve para ir a qualquer lado…",
      "cmd.theme": "Alternar tema claro/escuro",
      "notes.search": "Pesquisar nos apontamentos…",
      "notes.noresults": "Nenhuma secção corresponde à tua pesquisa.",
      "upd.msg": "Está pronta uma nova versão.",
      "upd.btn": "Atualizar",
      "ios.hint": "Instala esta app: toca em <b>Partilhar</b> e depois em <b>Adicionar ao ecrã principal</b>.",
      "ios.gotit": "Entendido",
      "install.app": "Instalar app",
      "install.hint": "Adiciona esta app ao teu dispositivo para acesso rápido e offline.",
      "ins.title": "Domínio por tópico",
      "ins.none": "Responde a mais perguntas para desbloqueares o teu domínio por tópico.",
      "ins.eta.ready": "Previsão: as tuas notas recentes estão ao nível de passagem — estás pronto para marcar o exame.",
      "ins.eta.more": "Previsão: ao ritmo atual, cerca de {n} simulações mais devem levar-te a uma média de passagem.",
      "ins.eta.need": "Faz duas ou mais simulações de exame para desbloqueares a previsão de preparação.",
      "keys.title": "Atalhos de teclado",
      "keys.k1": "Responder a uma pergunta",
      "keys.k2": "Pergunta seguinte",
      "keys.k3": "Marcar para rever (exame)",
      "keys.k4": "Pergunta anterior / seguinte (exame)",
      "keys.k5": "Mostrar este painel",
      "ob.skip": "Saltar",
      "ob.next": "Seguinte",
      "ob.start": "Vamos a isso!",
      "ob.t1": "Aprende o programa",
      "ob.p1": "Apontamentos curtos e cartões cobrem todas as áreas do AZ-104 — sem ligação e em qualquer dispositivo.",
      "ob.t2": "Pratica com inteligência",
      "ob.p2": "Questionários por tópico e simulações completas de 50 perguntas em três níveis. As respostas erradas voltam até as dominares.",
      "ob.t3": "Mantém a motivação",
      "ob.p3": "Missões diárias, sequências, XP e um medidor de preparação dizem-te exatamente quando estás pronto para passar.",
      "missions.title": "Missões diárias",
      "nav.collapse": "Recolher menu",
      "missions.weekly": "Missões semanais",
      "combo.label": "combo",
      "cheat.fast": "Respondeste demasiado depressa — dedica um momento a ler cada pergunta (sem XP nessa).",
      "break.msg": "Já estudas há algum tempo — que tal uma pausa curta?",
      "prestige.btn": "Prestígio",
      "prestige.title": "Prestígio — recomeçar por uma estrela?",
      "prestige.body": "Reinicia o teu XP, nível, moedas e estatísticas em troca de uma estrela de prestígio permanente, um bónus de moedas e um boost de moedas x2. Os teus avatares, paletas e conquistas são mantidos. Não pode ser anulado.",
      "prestige.rank": "Prestígio {n}",
      "prestige.done": "Prestígio {n} alcançado! +{c} moedas e um boost de moedas x2.",
      "ach.title": "Conquistas",
      "ach.unlocked": "Conquista desbloqueada: {n}",
      "ach.avatar": "Novo avatar desbloqueado: {a}",
      "celebrate.levelup": "Nível {n} alcançado!",
      "w.wexam": "Faz {n} exames esta semana",
      "w.wq": "Responde a {n} perguntas esta semana",
      "w.wbattle": "Joga {n} batalhas esta semana",
      "w.wflash": "Domina {n} cartões de estudo",
      "pu.skip": "Passe de salto",
      "pu.skip.d": "Salta uma pergunta da batalha sem seres eliminado",
      "pu.dbl": "Moedas a dobrar",
      "pu.xp2": "XP a Dobrar",
      "pu.xp2.d": "Ganha 2x XP nas pr\u00f3ximas 40 a\u00e7\u00f5es",
      "pu.xp2.on": "XP a dobrar ativo por 40 a\u00e7\u00f5es! \ud83c\udf20",
      "pu.freeze": "Tempo Extra",
      "pu.freeze.d": "Acrescenta 60 segundos a um exame cronometrado",
      "pu.freeze.on": "+60 segundos adicionados \u23f1\ufe0f",
      "pu.dbl.d": "Ganha 2x moedas nas próximas 40 ações",
      "pu.dbl.on": "Moedas a dobrar ativas durante 40 ações! ✨",
      "pu.active": "ativo x{n}",
      "pu.use.skip": "Saltar",
      "m.q": "Responde a {n} perguntas hoje",
      "m.cards": "Revê os teus cartões pendentes",
      "m.exam": "Termina uma simulação de exame",
      "m.r80": "Faz 8+ numa ronda de prática de 10 perguntas",
      "m.battle": "Joga uma Batalha de quiz",
      "m.mist": "Responde a {n} perguntas do baralho de erros",
      "xp.lvl": "Nível {n}",
      "shop.title": "Loja de recompensas",
      "shop.sub": "Desbloqueia cores de destaque ao subires de nível. Toca para equipar.",
      "shop.themes": "Temas",
      "shop.avatars": "Avatares",
      "shop.powerups": "Power-ups",
      "shop.equipped": "Equipado",
      "battle.pickav": "Toca para mudar de avatar",
      "shop.tap": "Toca para equipar",
      "pu.hint": "Pista de prática",
      "pu.hint.d": "Remove 2 opções erradas numa pergunta de prática",
      "pu.fifty": "50/50 de batalha",
      "pu.fifty.d": "Remove 2 opções erradas numa Batalha de quiz",
      "pu.shield": "Escudo de sequência",
      "pu.shield.d": "Protege automaticamente a tua sequência num dia falhado",
      "pu.use.hint": "Pista",
      "pu.use.fifty": "50/50",
      "practice.guessed": "Adivinhei — rever mais tarde",
      "practice.guessedok": "Adicionada ao teu baralho de erros ✓",
      "report.q": "Reportar esta pergunta",
      "report.copied": "Pergunta copiada para a área de transferência",
      "err.oops": "Algo correu mal. Se a app falhar, recarrega a página.",
      "practice.scheduled": "{n} agendadas para mais tarde",
      "notes.print": "Imprimir folha de consulta",
      "print.title": "AZ-104 Azure Administrator — Folha de consulta",
      "print.sub": "50 perguntas · 100 minutos · 35/50 (70%) para passar · uma resposta certa por pergunta",
      "share.card": "Cartão de resultado",
      "share.saved": "Cartão de resultado guardado no teu dispositivo",
      "share.fail": "Não foi possível criar a imagem — tenta de novo",
      "notes.glossary": "9 · Glossário EN ↔ PT",
      "notes.sources": "10 · Fontes e método",
      "notes.sourcesbody": "<p><b>O que é esta app.</b> Uma ajuda de estudo independente e <b>não oficial</b> para o exame <b>AZ-104: Microsoft Azure Administrator</b>. Cada pergunta, cartão e nota foi escrito originalmente para esta app.</p><p><b>Como foi criada.</b> O material segue o programa público <i>Skills measured</i> do AZ-104 — identidades e governação, armazenamento, computação, redes virtuais e monitorização — e o comportamento documentado no Microsoft Learn. As perguntas são originais, e o banco foi auditado módulo a módulo face à estrutura do material oficial do AZ-104, sendo ampliado onde faltava cobertura.</p><p><b>O que não é.</b> Nada aqui é copiado de um exame real. O Azure muda constantemente: confirma limites, predefinições e caminhos do portal na documentação atual do Microsoft Learn antes do exame.</p>",
      "notes.glosssearch": "Pesquisar um termo…",
      "practice.focus": "Mistura focada — os teus tópicos mais fracos",
      "practice.missedbadge": "erraste {n}×",
      "plan.title": "Plano de estudo de 14 dias",
      "plan.intro": "Um percurso guiado do zero até estares pronto para o exame: primeiro os apontamentos, depois cartões e prática diários, e por fim exames de dificuldade crescente. As tarefas com progresso mensurável marcam-se sozinhas; toca nas restantes (como a leitura) para as dares por feitas.",
      "plan.start": "Começar o meu plano de 14 dias",
      "plan.restart": "Recomeçar plano",
      "plan.confirm": "Recomeçar o plano do dia 1? As tuas marcas vão ser limpas.",
      "plan.dayof": "Dia {n} de 14",
      "plan.done": "Plano concluído! Se a tua preparação está verde, marca o exame. 🎓",
      "plan.progress": "{x}/{y} tarefas concluídas",
      "task.read": "Lê os apontamentos, secções {s}",
      "task.due": "Revê os teus cartões pendentes",
      "task.q": "Responde a {n} perguntas de prática",
      "task.exam.easy": "Faz um exame de aquecimento",
      "task.exam.standard": "Faz um exame realista",
      "task.exam.hard": "Faz um exame em modo difícil",
      "task.review": "Faz uma ronda de 'Rever os meus erros'",
      "task.battle": "Joga uma Batalha de quiz com um colega",
      "task.book": "Preparação verde? Marca o exame verdadeiro! 🎉",
      "exam.fs": "Ecrã inteiro",
      "exam.fsexit": "Sair do ecrã inteiro",
      "exam.pace.on": "no ritmo",
      "exam.pace.behind": "~{m} min atrasado",
      "exam.pace.ahead": "adiantado",
      "exam.avgtime": "Tempo médio por pergunta: {s}s.",
      "exam.totaltime": "Concluído em {t}.",
      "exam.bystyle": "Nota por estilo de pergunta",
      "style.standard": "Memória",
      "style.scenario": "Cenário",
      "style.tooling": "Ferramentas",
      "style.negative": "Negativa",
      "keys.hint": "Dica: responde com A–D ou 1–4, Enter para seguinte, F para marcar.",
      "exam.diff": "Escolhe a tua dificuldade",
      "exam.de.l": "Aquecimento",
      "exam.de.d": "Apenas perguntas de definição · 120 minutos",
      "exam.ds.l": "Realista",
      "exam.ds.d": "A mistura do exame real · 100 minutos",
      "exam.dh.l": "Modo difícil",
      "exam.dh.d": "Perguntas de cenário e ratoeira, menos tempo · 80 minutos",
      "exam.df.l": "Foco — as minhas áreas fracas",
      "exam.df.d": "Perguntas que erraste e as tuas áreas mais fracas · 100 minutos",
      "exam.du.l": "Sem cronómetro",
      "exam.du.d": "A mistura do exame real, sem limite de tempo — prática descontraída · menor recompensa",
      "exam.sim.tag": "Prova de treino",
      "exam.sim.title": "Exame de simulação",
      "exam.sim.sub": "Provas de treino independentes com perguntas de cenário ao estilo do exame. Cada uma é cronometrada e com uma revisão completa no fim — e nenhuma afeta o teu XP, moedas nem histórico.",
      "exam.sim.qs": "perguntas",
      "exam.sim.papern": "Exame de treino {n}",
      "exam.sim.hard": "Difícil",
      "exam.sim.qn": "{n} perguntas",
      "exam.sim.start": "Iniciar",
      "exam.sim.l": "Simulação",
      "exam.simsummary": "{p}% — a nota de passagem é {m}/{b} (65%).",
      "exam.resume": "Tens um exame por terminar: {n} respondidas, {m} restantes no relógio. Retomar?",
      "exam.resumebtn": "▶ Retomar exame",
      "exam.discard": "Descartar",
      "notes.study": "Estudar este tópico",
      "flash.duecount": "{n} cartões para hoje",
      "flash.listen": "Ouvir",
      "footer": "Auxiliar de estudo não oficial para o exame AZ-104 da Microsoft. Microsoft e Azure são marcas da Microsoft Corporation. Boa sorte — tu consegues! 💪",
      "pass": "APROVADO",
      "fail": "REPROVADO"
    },
    br: {
      "nav.home": "Início",
      "nav.notes": "Anotações",
      "nav.flash": "Flashcards",
      "nav.practice": "Prática",
      "nav.exam": "Simulado",
      "home.title": "Bem-vindo!",
      "home.intro": "Seu objetivo: passar no <b>AZ-104: Microsoft Azure Administrator</b> — 40-60 questões, 100 minutos, <b>700/1000 para passar</b>. Estude as anotações, treine os flashcards, pratique por área e faça simulados completos até marcar 80%+ de forma consistente.",
      "stat.bank": "Questões no banco",
      "stat.answered": "Respondidas (prática)",
      "stat.accuracy": "Precisão na prática",
      "stat.best": "Melhor nota de simulado",
      "home.chart": "Notas dos simulados (últimas 10 tentativas)",
      "home.passline": "26 para passar",
      "home.recent": "Simulados recentes",
      "menu.notes.h": "Anotações",
      "menu.notes.p": "Todo o conteúdo condensado: identidades e governança, armazenamento, computação, redes virtuais e monitoramento.",
      "menu.flash.h": "Flashcards",
      "menu.flash.p": "Flashcards com os nomes de serviço, limites e padrões exatos que a prova adora cobrar.",
      "menu.practice.h": "Prática por tópico",
      "menu.practice.p": "Quizzes sem tempo, com feedback instantâneo e explicações para cada resposta.",
      "menu.exam.h": "Simulado",
      "menu.exam.p": "50 questões aleatórias, contagem regressiva de 100 minutos, nota de corte real e revisão completa no fim.",
      "notes.title": "Anotações",
      "notes.sub": "Tudo o que cai no AZ-104, organizado do jeito que a prova cobra. Toque numa seção para expandir.",
      "flash.title": "Flashcards",
      "flash.sub": "Repetição espaçada: toque no card para virá-lo e marque se você lembrou. Os cards voltam para revisão bem antes de você esquecer — confira o baralho 'Para hoje' todo dia.",
      "flash.mode.all": "Todos os cards",
      "flash.mode.learning": "Para hoje",
      "flash.known": "dominados",
      "flash.card": "Card {a} de {b}",
      "flash.tap": "toque para revelar",
      "flash.knew": "✓ Acertei",
      "flash.study": "✗ De novo",
      "flash.prev": "← Anterior",
      "flash.next": "Próximo →",
      "flash.shuffle": "Embaralhar",
      "flash.empty": "Nenhum card para revisar agora — volte amanhã! 🎉 Mude para 'Todos os cards' para continuar praticando.",
      "practice.title": "Prática por tópico",
      "practice.sub": "Sem tempo. Você recebe feedback instantâneo e uma explicação após cada resposta.",
      "practice.mixed": "Misto — todos os tópicos",
      "practice.mistakes": "Revisar meus erros",
      "practice.nomistakes": "nenhum erro pendente 🎉",
      "practice.bookmarks": "Minhas questões destacadas",
      "practice.nobookmarks": "destaque questões para praticá-las",
      "bm.add": "Destacar esta questão",
      "bm.remove": "Remover destaque",
      "bm.added": "Adicionada às destacadas",
      "bm.removed": "Removida das destacadas",
      "practice.qcount": "{n} questões",
      "practice.progress": "Questão {a} / {b} · {c} corretas",
      "prac.rail.session": "Esta sessão",
      "prac.rail.accuracy": "Precisão",
      "prac.rail.score": "Pontuação",
      "prac.rail.streak": "Sequência atual",
      "prac.rail.best": "Melhor sequência",
      "setup.exr.title": "Preparação",
      "setup.exr.best": "Melhor nota",
      "setup.exr.passed": "Aprovados",
      "setup.exr.none": "Sem simulados ainda",
      "setup.exr.recnew": "Novo por aqui? Faça um simulado <b>Realista</b> para ter uma referência real.",
      "setup.exr.reclow": "Abaixo da nota de aprovação (35/50): revise as anotações e tente <b>Aquecimento</b>.",
      "setup.exr.recpass": "Você está passando. Mire em 42/50+ antes da prova.",
      "setup.exr.recready": "Consistentemente forte: experimente o <b>Modo difícil</b> para ter certeza.",
      "setup.pcr.title": "Sua prática",
      "setup.pcr.answered": "Respondidas",
      "setup.pcr.recstart": "Aqueça com <b>Misto — todos os tópicos</b>.",
      "setup.pcr.recfocus": "Aprimore <b>{t}</b> com o <b>Mix focado</b>.",
      "setup.pcr.recmistakes": "Você tem <b>{n}</b> para revisar — resolva primeiro.",
      "practice.exit": "✕ Sair",
      "practice.next": "Próxima →",
      "practice.finish": "Concluir ✓",
      "practice.correct": "Correto!",
      "practice.wrong": "Não é bem isso — a resposta é {x}.",
      "practice.done": "Rodada concluída!",
      "practice.msg.high": "excelente, ritmo de exame! 🎉",
      "practice.msg.mid": "você passaria — continue lapidando. 👍",
      "practice.msg.low": "continue firme, revise as anotações deste tópico. 💪",
      "practice.choose": "Escolher tópico",
      "practice.again": "Praticar de novo",
      "exam.title": "Simulado",
      "exam.sub": "Prática no formato da prova: <b>50 questões aleatórias</b>, <b>100 minutos</b>, sem feedback até o fim. Você precisa de <b>35 corretas (70%)</b> para passar — o equivalente fixo mais próximo do 700/1000 escalado da Microsoft. Marque questões para revisitar e navegue pelo mapa. Revisão completa com explicações no fim.",
      "exam.start": "Começar simulado →",
      "exam.progress": "Questão {a} / {b} · {n} respondidas",
      "exam.flag": "Marcar para revisão",
      "exam.unflag": "Marcada — toque para remover",
      "exam.back": "← Voltar",
      "exam.next": "Próxima →",
      "exam.finishbtn": "Concluir simulado",
      "exam.map": "Mapa de questões",
      "exam.confirm": "Você ainda tem {n} questão(ões) sem resposta. Concluir mesmo assim?",
      "exam.timeup": "O tempo acabou!",
      "exam.pass": "APROVADO ✓",
      "exam.fail": "REPROVADO ✗",
      "exam.summary": "{p}% — a nota de corte é 35/50 (70%).",
      "exam.congrats": "Parabéns! Mantenha esse nível e você está pronto para o exame real. 🎉",
      "exam.keepgoing": "Revise as explicações abaixo e ataque os tópicos fracos nas anotações. Você chega lá. 💪",
      "exam.retry": "Fazer outro simulado",
      "exam.bytopic": "Nota por tópico",
      "exam.review": "Revisão completa",
      "exam.reviewsub": "As respostas erradas mostram a opção correta e a explicação.",
      "review.all": "Todas as questões",
      "review.wrong": "Só as erradas ({n})",
      "review.flagged": "Marcadas ({n})",
      "review.tap": "Toque para ver a questão completa",
      "review.qn": "Questão {n}",
      "review.youranswer": "sua resposta",
      "exam.flagged": "Marcada durante o simulado",
      "exam.noanswer": "(sem resposta)",
      "exam.abort": "Há um simulado em andamento. Sair e perder esta tentativa?",
      "nav.battle": "Batalha",
      "menu.battle.h": "Batalha de quiz",
      "menu.battle.p": "Jogue contra colegas: rodadas de passa-e-joga, timer de 20 segundos e links de desafio para compartilhar.",
      "battle.title": "Batalha de quiz",
      "battle.sub": "Jogue com seus colegas! <b>Passa e joga</b> em um só aparelho (2–4 jogadores), ou jogue sozinho e compartilhe um <b>link de desafio</b> — todo mundo que abrir recebe exatamente as mesmas questões. 20 segundos por questão; respostas corretas mais rápidas valem mais pontos.",
      "battle.players": "Jogadores",
      "battle.count": "Questões por jogador",
      "battle.playern": "Jogador {n}",
      "battle.start": "Começar jogo →",
      "battle.yourname": "Seu nome (opcional)",
      "battle.challengeinfo": "Você está jogando o desafio #{c}. Todo mundo com este link recebe as mesmas questões — supere a pontuação deles!",
      "battle.passto": "Passe o aparelho para",
      "battle.ready": "Estou pronto!",
      "battle.timeout": "Tempo esgotado!",
      "battle.correctfb": "Correto! +{p} pts",
      "battle.wrongfb": "A resposta correta era {x}.",
      "battle.next": "Próxima →",
      "battle.results": "Placar final",
      "battle.winner": "{n} venceu! 🎉",
      "battle.tie": "Empate!",
      "battle.solo.score": "Sua pontuação",
      "battle.correctcount": "{x} de {y} corretas",
      "battle.again": "Jogar de novo",
      "battle.retry": "Revanche",
      "battle.share": "Compartilhar link de desafio",
      "battle.copied": "Link copiado! Envie para seus colegas.",
      "battle.sharetext": "Fiz {p} pts no desafio #{c} da Batalha de quiz AZ-104 — consegue me superar? {u}",
      "battle.mode": "Modo de jogo",
      "battle.mode.classic.l": "Clássico",
      "battle.mode.classic.d": "20 s por questão · bônus de velocidade",
      "battle.mode.lightning.l": "Relâmpago",
      "battle.mode.lightning.d": "10 s por questão · bônus de velocidade em dobro",
      "battle.mode.sudden.l": "Morte súbita",
      "battle.mode.sudden.d": "Um erro elimina você · vence a maior sequência",
      "battle.eliminated": "{n} foi eliminado! 💀",
      "battle.streak": "{n} seguidas",
      "battle.exit": "✕ Sair",
      "battle.abort": "Há um jogo em andamento. Sair mesmo assim?",
      "battle.pts": "pts",
      "ready.none": "Faça um simulado para ver sua prontidão.",
      "ready.green": "Pronto! Suas notas recentes estão folgadamente acima da nota de corte — agende o exame.",
      "ready.yellow": "Quase lá. Você está no nível de aprovação, mas ganhe mais margem antes de agendar.",
      "ready.red": "Ainda não. Continue estudando e foque nos seus tópicos mais fracos.",
      "ready.weakest": "Tópico mais fraco: {t}",
      "ready.drill": "Treinar este tópico",
      "streak.today": "Hoje: {x}/{g} questões",
      "streak.days": "Sequência de {n} dias",
      "data.export": "Exportar progresso",
      "data.import": "Importar progresso",
      "data.imported": "Progresso importado!",
      "data.badfile": "Esse arquivo não parece um backup de progresso válido.",
      "data.confirm": "Importar substituirá seu progresso atual neste dispositivo. Continuar?",
      "data.exported": "Backup salvo no seu dispositivo",
      "update.toast": "App atualizado para {v} — novas questões e melhorias já disponíveis.",
      "data.confirmtitle": "Importar progresso?",
      "data.donetitle": "Concluído",
      "data.badtitle": "Falha na importação",
      "data.reset": "Redefinir todo o progresso",
      "data.resettitle": "Redefinir todo o progresso?",
      "data.resetbody": "Isso apaga permanentemente seu XP, sequências, estatísticas, moedas e histórico neste dispositivo. Não pode ser desfeito.",
      "common.ok": "OK",
      "common.cancel": "Cancelar",
      "common.close": "Fechar",
      "ask.fab": "Consultar",
      "ask.tip": "Dica de prova:",
      "ask.def": "Defini\u00e7\u00e3o",
      "ask.showall": "Ver resposta completa",
      "ask.showless": "Ver menos",
      "ask.title": "Consulta Azure",
      "ask.ph": "Digite um termo ou uma pergunta…",
      "ask.hint": "As respostas vêm do glossário, das suas anotações e flashcards — offline, nada é enviado para lugar nenhum.",
      "ask.none": "Nada correspondeu. Tente um único termo, como “NSG” ou “conta de armazenamento”.",
      "ask.note": "Anotação",
      "ask.card": "Flashcard",
      "ask.q": "Questão",
      "ask.open": "Abrir nas anotações",
      "ask.more": "mais {n} resultados",
      "common.confirmtitle": "Tem certeza?",
      "common.leave": "Sair",
      "explain.whynot": "Por que sua escolha não se encaixa —",
      "explain.why": "Por que a correta se encaixa —",
      "hc.missions": "Missões",
      "hc.plan": "Plano de estudo de 14 dias",
      "hc.shop": "Loja de recompensas",
      "hc.progress": "Progresso e insights",
      "flash.swipe": "Deslize para a direita se acertou, para a esquerda para estudar de novo",
      "hist.empty": "Nenhum simulado ainda — seus últimos cinco resultados aparecerão aqui.",
      "set.title": "Configurações",
      "set.appearance": "Aparência",
      "set.syllabus": "Programa",
      "set.syllabusdl.lbl": "Resumo do programa oficial",
      "set.syllabusdl": "Baixar / imprimir",
      "set.guide.lbl": "Guia do usuário",
      "set.guide": "Baixar / imprimir",
      "set.theme": "Tema",
      "set.font": "Tamanho do texto",
      "set.lang": "Idioma",
      "set.sound": "Som",
      "set.haptics": "Vibração",
      "set.on": "Ligado",
      "set.off": "Desligado",
      "set.dark": "Escuro",
      "set.light": "Claro",
      "set.data": "Seus dados",
      "set.privacy": "Todos os seus dados ficam neste dispositivo — nada é enviado a lugar nenhum.",
      "smart.btn": "Sessão inteligente — estude o que importa agora",
      "smart.cards": "{n} flashcards pendentes — vamos limpar esses primeiro.",
      "streak.risk": "Sua sequência de {n} dias está em risco — responda mais {m} questões hoje para mantê-la.",
      "cmd.placeholder": "Digite para ir a qualquer lugar…",
      "cmd.theme": "Alternar tema claro/escuro",
      "notes.search": "Buscar nas anotações…",
      "notes.noresults": "Nenhuma seção corresponde à sua busca.",
      "upd.msg": "Uma nova versão está pronta.",
      "upd.btn": "Atualizar",
      "ios.hint": "Instale este app: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.",
      "ios.gotit": "Entendi",
      "install.app": "Instalar app",
      "install.hint": "Adicione este app ao seu dispositivo para acesso rápido e offline.",
      "ins.title": "Domínio por tópico",
      "ins.none": "Responda mais questões para desbloquear seu domínio por tópico.",
      "ins.eta.ready": "Previsão: suas notas recentes estão no nível de aprovação — você está pronto para agendar.",
      "ins.eta.more": "Previsão: no ritmo atual, cerca de {n} simulados a mais devem levar você a uma média de aprovação.",
      "ins.eta.need": "Faça dois ou mais simulados para desbloquear sua previsão de prontidão.",
      "keys.title": "Atalhos de teclado",
      "keys.k1": "Responder uma questão",
      "keys.k2": "Próxima questão",
      "keys.k3": "Marcar para revisão (simulado)",
      "keys.k4": "Questão anterior / próxima (simulado)",
      "keys.k5": "Mostrar este painel",
      "ob.skip": "Pular",
      "ob.next": "Próximo",
      "ob.start": "Vamos lá!",
      "ob.t1": "Aprenda o conteúdo",
      "ob.p1": "Anotações curtas e flashcards cobrem todas as áreas do AZ-104 — offline e em qualquer dispositivo.",
      "ob.t2": "Pratique de forma inteligente",
      "ob.p2": "Quizzes por tópico e simulados completos de 50 questões em três níveis. As respostas erradas voltam até você dominá-las.",
      "ob.t3": "Mantenha a motivação",
      "ob.p3": "Missões diárias, sequências, XP e um medidor de prontidão dizem exatamente quando você está pronto para passar.",
      "missions.title": "Missões diárias",
      "nav.collapse": "Recolher menu",
      "missions.weekly": "Missões semanais",
      "combo.label": "combo",
      "cheat.fast": "Você respondeu rápido demais — reserve um momento para ler cada questão (sem XP nessa).",
      "break.msg": "Você já está estudando há um tempo — que tal uma pausa rápida?",
      "prestige.btn": "Prestígio",
      "prestige.title": "Prestígio — recomeçar por uma estrela?",
      "prestige.body": "Reinicie seu XP, nível, moedas e estatísticas em troca de uma estrela de prestígio permanente, um bônus de moedas e um boost de moedas 2x. Seus avatares, paletas e conquistas são mantidos. Não pode ser desfeito.",
      "prestige.rank": "Prestígio {n}",
      "prestige.done": "Prestígio {n} alcançado! +{c} moedas e um boost de moedas 2x.",
      "ach.title": "Conquistas",
      "ach.unlocked": "Conquista desbloqueada: {n}",
      "ach.avatar": "Novo avatar desbloqueado: {a}",
      "celebrate.levelup": "Nível {n} alcançado!",
      "w.wexam": "Faça {n} simulados esta semana",
      "w.wq": "Responda {n} questões esta semana",
      "w.wbattle": "Jogue {n} batalhas esta semana",
      "w.wflash": "Domine {n} flashcards",
      "pu.skip": "Passe de pulo",
      "pu.skip.d": "Pule uma questão da batalha sem ser eliminado",
      "pu.dbl": "Moedas em dobro",
      "pu.xp2": "XP em Dobro",
      "pu.xp2.d": "Ganhe 2x XP nas pr\u00f3ximas 40 a\u00e7\u00f5es",
      "pu.xp2.on": "XP em dobro ativo por 40 a\u00e7\u00f5es! \ud83c\udf20",
      "pu.freeze": "Tempo Extra",
      "pu.freeze.d": "Adiciona 60 segundos a uma prova cronometrada",
      "pu.freeze.on": "+60 segundos adicionados \u23f1\ufe0f",
      "pu.dbl.d": "Ganhe 2x moedas nas suas próximas 40 ações",
      "pu.dbl.on": "Moedas em dobro ativas por 40 ações! ✨",
      "pu.active": "ativo x{n}",
      "pu.use.skip": "Pular",
      "m.q": "Responda {n} questões hoje",
      "m.cards": "Revise seus flashcards pendentes",
      "m.exam": "Conclua um simulado",
      "m.r80": "Acerte 8+ numa rodada de prática de 10 questões",
      "m.battle": "Jogue uma Batalha de quiz",
      "m.mist": "Responda {n} questões do baralho de erros",
      "xp.lvl": "Nível {n}",
      "shop.title": "Loja de recompensas",
      "shop.sub": "Desbloqueie cores de destaque ao subir de nível. Toque para equipar.",
      "shop.themes": "Temas",
      "shop.avatars": "Avatares",
      "shop.powerups": "Power-ups",
      "shop.equipped": "Equipado",
      "battle.pickav": "Toque para trocar de avatar",
      "shop.tap": "Toque para equipar",
      "pu.hint": "Dica de prática",
      "pu.hint.d": "Remove 2 opções erradas numa questão de prática",
      "pu.fifty": "50/50 de batalha",
      "pu.fifty.d": "Remove 2 opções erradas numa Batalha de quiz",
      "pu.shield": "Escudo de sequência",
      "pu.shield.d": "Protege automaticamente sua sequência em um dia perdido",
      "pu.use.hint": "Dica",
      "pu.use.fifty": "50/50",
      "practice.guessed": "Chutei — revisar depois",
      "practice.guessedok": "Adicionada ao seu baralho de erros ✓",
      "report.q": "Reportar esta questão",
      "report.copied": "Questão copiada para a área de transferência",
      "err.oops": "Algo deu errado. Se o app travar, recarregue a página.",
      "practice.scheduled": "{n} agendadas para depois",
      "notes.print": "Imprimir resumão",
      "print.title": "AZ-104 Azure Administrator — Resumão",
      "print.sub": "50 questões · 100 minutos · 35/50 (70%) para passar · uma resposta correta por questão",
      "share.card": "Cartão de resultado",
      "share.saved": "Cartão de resultado salvo no seu dispositivo",
      "share.fail": "Não foi possível criar a imagem — tente de novo",
      "notes.glossary": "9 · Glossário EN ↔ PT",
      "notes.sources": "10 · Fontes e método",
      "notes.sourcesbody": "<p><b>O que é este app.</b> Um material de estudo independente e <b>não oficial</b> para a prova <b>AZ-104: Microsoft Azure Administrator</b>. Cada questão, flashcard e nota foi escrito originalmente para este app.</p><p><b>Como foi criado.</b> O material segue o conteúdo público <i>Skills measured</i> do AZ-104 — identidades e governança, armazenamento, computação, redes virtuais e monitoramento — e o comportamento documentado no Microsoft Learn. As questões são originais, e o banco foi auditado módulo a módulo em relação à estrutura do material oficial do AZ-104, sendo ampliado onde faltava cobertura.</p><p><b>O que não é.</b> Nada aqui é copiado de uma prova real. O Azure muda constantemente: confirme limites, padrões e caminhos do portal na documentação atual do Microsoft Learn antes da prova.</p>",
      "notes.glosssearch": "Buscar um termo…",
      "practice.focus": "Mix focado — seus tópicos mais fracos",
      "practice.missedbadge": "errou {n}×",
      "plan.title": "Plano de estudo de 14 dias",
      "plan.intro": "Um caminho guiado do zero até estar pronto: primeiro as anotações, depois flashcards e prática diários, e por fim simulados de dificuldade crescente. Tarefas com progresso mensurável se marcam sozinhas; toque nas demais (como leitura) para marcá-las como feitas.",
      "plan.start": "Começar meu plano de 14 dias",
      "plan.restart": "Reiniciar plano",
      "plan.confirm": "Reiniciar o plano do dia 1? Suas marcações serão apagadas.",
      "plan.dayof": "Dia {n} de 14",
      "plan.done": "Plano concluído! Se sua prontidão está verde, agende o exame. 🎓",
      "plan.progress": "{x}/{y} tarefas concluídas",
      "task.read": "Leia as anotações, seções {s}",
      "task.due": "Revise seus flashcards pendentes",
      "task.q": "Responda {n} questões de prática",
      "task.exam.easy": "Faça um simulado de aquecimento",
      "task.exam.standard": "Faça um simulado realista",
      "task.exam.hard": "Faça um simulado no modo difícil",
      "task.review": "Faça uma rodada de 'Revisar meus erros'",
      "task.battle": "Jogue uma Batalha de quiz com um colega",
      "task.book": "Prontidão verde? Agende o exame de verdade! 🎉",
      "exam.fs": "Tela cheia",
      "exam.fsexit": "Sair da tela cheia",
      "exam.pace.on": "no ritmo",
      "exam.pace.behind": "~{m} min atrasado",
      "exam.pace.ahead": "adiantado",
      "exam.avgtime": "Tempo médio por questão: {s}s.",
      "exam.totaltime": "Concluído em {t}.",
      "exam.bystyle": "Nota por estilo de questão",
      "style.standard": "Memória",
      "style.scenario": "Cenário",
      "style.tooling": "Ferramentas",
      "style.negative": "Negativa",
      "keys.hint": "Dica: responda com A–D ou 1–4, Enter para próxima, F para marcar.",
      "exam.diff": "Escolha sua dificuldade",
      "exam.de.l": "Aquecimento",
      "exam.de.d": "Somente questões de definição · 120 minutos",
      "exam.ds.l": "Realista",
      "exam.ds.d": "A mistura da prova real · 100 minutos",
      "exam.dh.l": "Modo difícil",
      "exam.dh.d": "Questões de cenário e pegadinha, menos tempo · 80 minutos",
      "exam.df.l": "Foco — minhas áreas fracas",
      "exam.df.d": "Questões que você errou e suas áreas mais fracas · 100 minutos",
      "exam.du.l": "Sem cronômetro",
      "exam.du.d": "O mix do exame real, sem limite de tempo — prática tranquila · menor recompensa",
      "exam.sim.tag": "Prova de treino",
      "exam.sim.title": "Simulado",
      "exam.sim.sub": "Provas de treino independentes com perguntas de cenário no estilo da prova. Cada uma é cronometrada e com revisão completa no fim — e nenhuma afeta seu XP, moedas nem histórico.",
      "exam.sim.qs": "questões",
      "exam.sim.papern": "Simulado {n}",
      "exam.sim.hard": "Difícil",
      "exam.sim.qn": "{n} questões",
      "exam.sim.start": "Iniciar",
      "exam.sim.l": "Simulado",
      "exam.simsummary": "{p}% — a nota de corte é {m}/{b} (65%).",
      "exam.resume": "Você tem um simulado inacabado: {n} respondidas, {m} restando no relógio. Retomar?",
      "exam.resumebtn": "▶ Retomar simulado",
      "exam.discard": "Descartar",
      "notes.study": "Estudar este tópico",
      "flash.duecount": "{n} flashcards para hoje",
      "flash.listen": "Ouvir",
      "footer": "Material de estudo não oficial para a prova AZ-104 da Microsoft. Microsoft e Azure são marcas da Microsoft Corporation. Boa sorte — você consegue! 💪",
      "pass": "APROVADO",
      "fail": "REPROVADO"
    }
  };

  const LANG_ORDER = ["en", "es", "pt", "br"];
  const LANG_NAMES = { en: "English", es: "Español", pt: "Português (PT)", br: "Português (BR)" };
  let lang = progress.lang;
  if (!LANG_ORDER.includes(lang)) {
    const nav = (navigator.language || "").toLowerCase();
    lang = nav.startsWith("pt-br") ? "br" : nav.startsWith("pt") ? "pt" : nav.startsWith("es") ? "es" : "en";
  }
  function t(key) {
    return UI[lang][key] ?? UI.en[key] ?? key;
  }
  function tf(key, vars) {
    let s = t(key);
    Object.keys(vars).forEach((k) => { s = s.replace("{" + k + "}", vars[k]); });
    return s;
  }

  // Data accessors: resolve the active language, falling back to English when a
  // translated set is missing or has drifted out of alignment. `typeof X` is safe
  // even for a global no data file declares.
  // These are checked live, not snapshotted at load. A data file can arrive after
  // boot (a language switch, or the self-heal at the end of boot), and a const
  // captured here would stay false for the rest of the session, leaving the app
  // rendering an empty bank next to a file that had already arrived.
  const hasAZQ = () => typeof QUESTIONS_AZ !== "undefined";
  const hasAZQes = () => typeof QUESTIONS_AZ_ES !== "undefined";
  const hasAZQpt = () => typeof QUESTIONS_AZ_PT !== "undefined";
  const hasAZF = () => typeof FLASHCARDS_AZ !== "undefined";
  const hasAZFes = () => typeof FLASHCARDS_AZ_ES !== "undefined";
  const hasAZFpt = () => typeof FLASHCARDS_AZ_PT !== "undefined";
  const hasAZN = () => typeof NOTES_AZ !== "undefined";
  const hasAZNes = () => typeof NOTES_AZ_ES !== "undefined";
  const hasAZNpt = () => typeof NOTES_AZ_PT !== "undefined";
  const hasAZT = () => typeof TOPICS_AZ !== "undefined";
  const hasAZTes = () => typeof TOPICS_AZ_ES !== "undefined";
  const hasAZTpt = () => typeof TOPICS_AZ_PT !== "undefined";
  const isPT = () => lang === "pt" || lang === "br";
  // Every accessor ends on a guarded fallback. A data file can fail to arrive
  // (a dropped connection on a cold, uncached first visit), and reaching for an
  // undeclared global here throws during the first render, killing the whole
  // boot and leaving the user staring at the splash screen. An empty set renders
  // as an empty state instead, and the self-heal at the end of boot refills it.
  function dQuestions() {
    if (!hasAZQ()) return [];
    if (lang === "es" && hasAZQes() && QUESTIONS_AZ_ES.length === QUESTIONS_AZ.length) return QUESTIONS_AZ_ES;
    if (isPT() && hasAZQpt() && QUESTIONS_AZ_PT.length === QUESTIONS_AZ.length) return QUESTIONS_AZ_PT;
    return QUESTIONS_AZ;
  }
  function dFlashcards() {
    if (!hasAZF()) return [];
    if (lang === "es" && hasAZFes()) return FLASHCARDS_AZ_ES;
    if (isPT() && hasAZFpt()) return FLASHCARDS_AZ_PT;
    return FLASHCARDS_AZ;
  }
  function dNotes() {
    if (!hasAZN()) return [];
    if (lang === "es" && hasAZNes()) return NOTES_AZ_ES;
    if (isPT() && hasAZNpt()) return NOTES_AZ_PT;
    return NOTES_AZ;
  }
  function dGlossary() {
    if (typeof GLOSSARY_AZ === "undefined") return [];
    if (lang === "es" && typeof GLOSSARY_AZ_ES !== "undefined") return GLOSSARY_AZ_ES;
    if (isPT() && typeof GLOSSARY_AZ_PT !== "undefined") return GLOSSARY_AZ_PT;
    return GLOSSARY_AZ;
  }
  function dTopics() {
    if (!hasAZT()) return {};
    if (lang === "es" && hasAZTes()) return TOPICS_AZ_ES;
    if (isPT() && hasAZTpt()) return TOPICS_AZ_PT;
    return TOPICS_AZ;
  }
  // Simulation exams: self-contained practice papers, separate from the
  // main bank. Each paper resolves to the active language, falling back to
  // English when a translation is missing or misaligned. `typeof X` stays safe
  // even for data files that never declare a given paper's array.
  function dSimExams() {
    const papers = [];
    // `hard` marks a paper pitched above the usual exam level, so the list can
    // warn the learner before they start it.
    const add = (id, num, en, es, pt, hard) => {
      if (!en || !en.length) return;
      let q = en;
      if (lang === "es" && es && es.length === en.length) q = es;
      else if (isPT() && pt && pt.length === en.length) q = pt;
      papers.push({ id, num, q, hard: !!hard });
    };
    // `typeof X !== "undefined"` is safe even for a name no data file declares.
    add("m1", 1,
      typeof SIM_EXAM_AZ !== "undefined" ? SIM_EXAM_AZ : null,
      typeof SIM_EXAM_AZ_ES !== "undefined" ? SIM_EXAM_AZ_ES : null,
      typeof SIM_EXAM_AZ_PT !== "undefined" ? SIM_EXAM_AZ_PT : null);
    add("m2", 2,
      typeof SIM_EXAM_2_AZ !== "undefined" ? SIM_EXAM_2_AZ : null,
      typeof SIM_EXAM_2_AZ_ES !== "undefined" ? SIM_EXAM_2_AZ_ES : null,
      typeof SIM_EXAM_2_AZ_PT !== "undefined" ? SIM_EXAM_2_AZ_PT : null);
    add("m3", 3,
      typeof SIM_EXAM_3_AZ !== "undefined" ? SIM_EXAM_3_AZ : null,
      typeof SIM_EXAM_3_AZ_ES !== "undefined" ? SIM_EXAM_3_AZ_ES : null,
      typeof SIM_EXAM_3_AZ_PT !== "undefined" ? SIM_EXAM_3_AZ_PT : null);
    add("m4", 4,
      typeof SIM_EXAM_4_AZ !== "undefined" ? SIM_EXAM_4_AZ : null,
      typeof SIM_EXAM_4_AZ_ES !== "undefined" ? SIM_EXAM_4_AZ_ES : null,
      typeof SIM_EXAM_4_AZ_PT !== "undefined" ? SIM_EXAM_4_AZ_PT : null);
    add("m5", 5,
      typeof SIM_EXAM_5_AZ !== "undefined" ? SIM_EXAM_5_AZ : null,
      typeof SIM_EXAM_5_AZ_ES !== "undefined" ? SIM_EXAM_5_AZ_ES : null,
      typeof SIM_EXAM_5_AZ_PT !== "undefined" ? SIM_EXAM_5_AZ_PT : null);
    add("m6", 6,
      typeof SIM_EXAM_6_AZ !== "undefined" ? SIM_EXAM_6_AZ : null,
      typeof SIM_EXAM_6_AZ_ES !== "undefined" ? SIM_EXAM_6_AZ_ES : null,
      typeof SIM_EXAM_6_AZ_PT !== "undefined" ? SIM_EXAM_6_AZ_PT : null);
    add("m7", 7,
      typeof SIM_EXAM_7_AZ !== "undefined" ? SIM_EXAM_7_AZ : null,
      typeof SIM_EXAM_7_AZ_ES !== "undefined" ? SIM_EXAM_7_AZ_ES : null,
      typeof SIM_EXAM_7_AZ_PT !== "undefined" ? SIM_EXAM_7_AZ_PT : null);
    add("m8", 8,
      typeof SIM_EXAM_8_AZ !== "undefined" ? SIM_EXAM_8_AZ : null,
      typeof SIM_EXAM_8_AZ_ES !== "undefined" ? SIM_EXAM_8_AZ_ES : null,
      typeof SIM_EXAM_8_AZ_PT !== "undefined" ? SIM_EXAM_8_AZ_PT : null, true);
    add("m9", 9,
      typeof SIM_EXAM_9_AZ !== "undefined" ? SIM_EXAM_9_AZ : null,
      typeof SIM_EXAM_9_AZ_ES !== "undefined" ? SIM_EXAM_9_AZ_ES : null,
      typeof SIM_EXAM_9_AZ_PT !== "undefined" ? SIM_EXAM_9_AZ_PT : null, true);
    add("m10", 10,
      typeof SIM_EXAM_10_AZ !== "undefined" ? SIM_EXAM_10_AZ : null,
      typeof SIM_EXAM_10_AZ_ES !== "undefined" ? SIM_EXAM_10_AZ_ES : null,
      typeof SIM_EXAM_10_AZ_PT !== "undefined" ? SIM_EXAM_10_AZ_PT : null, true);
    add("m11", 11,
      typeof SIM_EXAM_11_AZ !== "undefined" ? SIM_EXAM_11_AZ : null,
      typeof SIM_EXAM_11_AZ_ES !== "undefined" ? SIM_EXAM_11_AZ_ES : null,
      typeof SIM_EXAM_11_AZ_PT !== "undefined" ? SIM_EXAM_11_AZ_PT : null, true);
    add("m12", 12,
      typeof SIM_EXAM_12_AZ !== "undefined" ? SIM_EXAM_12_AZ : null,
      typeof SIM_EXAM_12_AZ_ES !== "undefined" ? SIM_EXAM_12_AZ_ES : null,
      typeof SIM_EXAM_12_AZ_PT !== "undefined" ? SIM_EXAM_12_AZ_PT : null, true);
    add("m13", 13,
      typeof SIM_EXAM_13_AZ !== "undefined" ? SIM_EXAM_13_AZ : null,
      typeof SIM_EXAM_13_AZ_ES !== "undefined" ? SIM_EXAM_13_AZ_ES : null,
      typeof SIM_EXAM_13_AZ_PT !== "undefined" ? SIM_EXAM_13_AZ_PT : null, true);
    add("m14", 14,
      typeof SIM_EXAM_14_AZ !== "undefined" ? SIM_EXAM_14_AZ : null,
      typeof SIM_EXAM_14_AZ_ES !== "undefined" ? SIM_EXAM_14_AZ_ES : null,
      typeof SIM_EXAM_14_AZ_PT !== "undefined" ? SIM_EXAM_14_AZ_PT : null, true);
    return papers;
  }

  function applyLang() {
    document.documentElement.lang = ({ en: "en", es: "es", pt: "pt-PT", br: "pt-BR" })[lang] || "en";
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
    // Localised accessible names for icon-only controls (also mirrored to title).
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const label = t(el.dataset.i18nAria);
      el.setAttribute("aria-label", label);
      el.setAttribute("title", label);
    });
    $("#lang-toggle").textContent = LANG_NAMES[lang] || "English";
    document.title = "AZ-104 Azure Administrator — Exam Prep";
    applyMute();
    updateThemeLabel();
    renderSettings();
    const ns = $("#notes-search");
    if (ns) ns.placeholder = t("notes.search");
    syncAskFab();
    const foot = document.querySelector("footer");
    if (foot && !foot.querySelector(".ver")) {
      const v = document.createElement("span");
      v.className = "ver";
      v.textContent = " · " + APP_VERSION;
      foot.appendChild(v);
    }
  }

  // Data files are no longer all loaded up front (see the bootstrap in
  // index.html), so a syllabus or language the user switches to may not be in
  // memory yet. Fetch it on demand; the service worker has it precached, so
  // this is instant and works offline. Failures fall back to the English base,
  // which is always present, rather than leaving the app half-rendered.
  const loadedData = new Set();
  document.querySelectorAll('script[src^="data"]').forEach((el) => loadedData.add(el.getAttribute("src")));
  function loadDataFile(src) {
    if (loadedData.has(src)) return Promise.resolve(true);
    return new Promise((resolve) => {
      const el = document.createElement("script");
      el.src = src;
      el.onload = () => { loadedData.add(src); resolve(true); };
      el.onerror = () => resolve(false);
      document.head.appendChild(el);
    });
  }
  // Everything the given language needs, English base included.
  function ensureData(lg) {
    // The bank is authored in English only, so every language wants the same
    // file. The per-language hooks stay in the accessors above, ready for a
    // translated bank to be dropped in without touching the engine.
    return Promise.all([loadDataFile("data-az104.js")]);
  }
  // A <script> tag that failed to load still sits in the DOM, so the memo above
  // will claim its file is present when nothing inside it ever ran. Re-running a
  // data file that DID load would throw (they declare top-level consts), so only
  // forget the ones whose globals are genuinely absent.
  function forgetFailedLoads() {
    if (!hasAZQ()) loadedData.delete("data-az104.js");
  }

  async function setLang(next, opts = {}) {
    if (exam) {
      if (!(await confirmModal({ title: t("common.confirmtitle"), body: t("exam.abort"), ok: t("common.leave"), danger: true }))) return;
      abandonExam();
    }
    if (battle) {
      if (!(await confirmModal({ title: t("common.confirmtitle"), body: t("battle.abort"), ok: t("common.leave"), danger: true }))) return;
      abandonBattle();
    }
    if (practice) exitPractice();
    await ensureData(next);
    lang = next;
    progress.lang = lang;
    saveProgress(progress);
    applyLang();
    // `quiet` skips rebuilding the views behind a modal. During onboarding they
    // are covered, and on a throttled phone these five renders were most of the
    // delay between tapping a language and the card updating.
    if (opts.quiet) return;
    renderViewsForLang();
  }

  // The five renders that depend on the active language.
  function renderViewsForLang() {
    renderNotes();
    renderTopicList();
    rebuildFlashDeck();
    renderBattleSetup();
    renderDashboard();
  }

  // ===== Shop (accent themes) =====
  // Each accent carries [main, dark-text, soft-bg, two-tone-secondary].
  const ACCENTS = {
    azure:   { name: { en: "Azure Blue", es: "Azul Azure", pt: "Azul Azure", br: "Azul Azure" }, lvl: 1, light: ["#0f6cbd", "#0a4c86", "#e6f1fb", "#4fa3e3"], dark: ["#4aa3e8", "#a9d3f5", "#132842", "#a9d3f5"] },
    rose:    { name: { en: "Rose", es: "Rosa", pt: "Rosa", br: "Rosa" }, lvl: 2, light: ["#d6336c", "#a61e4d", "#fdeef3", "#ef8fb3"], dark: ["#f06595", "#fcc2d7", "#33121f", "#fcc2d7"] },
    teal:    { name: { en: "Teal", es: "Verde Azulado", pt: "Verde-azulado", br: "Verde-azulado" }, lvl: 3, light: ["#0d8a8a", "#0a6060", "#e2f5f5", "#4db8b8"], dark: ["#4fd6d6", "#b3ecec", "#173030", "#8fe6e6"] },
    forest:  { name: { en: "Forest Green", es: "Verde Bosque", pt: "Verde-floresta", br: "Verde-floresta" }, lvl: 4, light: ["#2b8a3e", "#1d6329", "#e9f6ec", "#74c686"], dark: ["#51cf66", "#b2f2bb", "#14261a", "#b2f2bb"] },
    crimson: { name: { en: "Crimson", es: "Carmesí", pt: "Carmesim", br: "Carmesim" }, lvl: 5, light: ["#c0392b", "#8f2b20", "#fbecea", "#e08a7c"], dark: ["#f0736a", "#f6b8b3", "#301716", "#f6b8b3"] },
    indigo:  { name: { en: "Indigo", es: "Índigo", pt: "Índigo", br: "Índigo" }, lvl: 6, light: ["#3b5bdb", "#2841a8", "#ebeefb", "#8b9cf0"], dark: ["#748ffc", "#bac8ff", "#171d33", "#bac8ff"] },
    violet:  { name: { en: "Refined Violet", es: "Violeta Refinado", pt: "Violeta Refinado", br: "Violeta Refinado" }, lvl: 7, light: ["#6d4bd0", "#4a3590", "#efe9fb", "#a58aeb"], dark: ["#9a7bec", "#c9b8f8", "#271f3d", "#c9b8f8"] },
    sunset:  { name: { en: "Sunset Orange", es: "Naranja Atardecer", pt: "Laranja-pôr-do-sol", br: "Laranja-pôr-do-sol" }, lvl: 8, light: ["#e8590c", "#b34700", "#fef0e6", "#ffa361"], dark: ["#ff922b", "#ffd8a8", "#2e1c10", "#ffd8a8"] },
    graphite:{ name: { en: "Graphite", es: "Grafito", pt: "Grafite", br: "Grafite" }, lvl: 9, light: ["#495057", "#343a40", "#eef0f2", "#939ba3"], dark: ["#adb5bd", "#dee2e6", "#1c1f23", "#ced4da"] },
    gold:    { name: { en: "Amber Gold", es: "Oro Ámbar", pt: "Dourado-âmbar", br: "Dourado-âmbar" }, lvl: 10, light: ["#b7791f", "#8a5a12", "#fdf3e0", "#d9a84e"], dark: ["#e6b24d", "#f2dcae", "#2e2510", "#f2dcae"] },
    // Level tops out at 10, so these are bought with coins instead — a sink for
    // players who have already unlocked every level-gated palette.
    midnight:{ name: { en: "Midnight", es: "Medianoche", pt: "Meia-noite", br: "Meia-noite" }, price: 200, light: ["#1e3a5f", "#142942", "#e8eef5", "#6b8db5"], dark: ["#7aa8d8", "#c4dcf0", "#131c28", "#c4dcf0"] },
    sakura:  { name: { en: "Sakura", es: "Sakura", pt: "Sakura", br: "Sakura" }, price: 250, light: ["#c2548a", "#933f68", "#fbeef4", "#e29cbd"], dark: ["#f08cb8", "#f9cfe0", "#2e1a24", "#f9cfe0"] },
    copper:  { name: { en: "Copper", es: "Cobre", pt: "Cobre", br: "Cobre" }, price: 300, light: ["#a85a2a", "#7d411d", "#faefe7", "#d4996b"], dark: ["#d9925c", "#f0cbaa", "#2b1d14", "#f0cbaa"] },
    emerald: { name: { en: "Emerald", es: "Esmeralda", pt: "Esmeralda", br: "Esmeralda" }, price: 350, light: ["#0f7a5a", "#0a5741", "#e5f5ef", "#5cb99c"], dark: ["#3fc79b", "#a8e8d2", "#0f2620", "#a8e8d2"] },
    ultra:   { name: { en: "Ultraviolet", es: "Ultravioleta", pt: "Ultravioleta", br: "Ultravioleta" }, price: 450, light: ["#8b2fc9", "#662194", "#f5e9fc", "#c07ee8"], dark: ["#c77dff", "#e6c6ff", "#241033", "#e6c6ff"] },
    solar:   { name: { en: "Solar Flare", es: "Llamarada Solar", pt: "Erupção Solar", br: "Erupção Solar" }, price: 500, light: ["#c2410c", "#8f2f08", "#fdeee6", "#f08b5a"], dark: ["#fb8b4c", "#fdd0b0", "#2c1710", "#fdd0b0"] }
  };
  function currentLevel() {
    const xp = progress.xp || 0;
    let lvl = 1;
    while (xp >= 50 * lvl * (lvl + 1)) lvl++;
    return lvl;
  }
  const PRESTIGE_LEVEL = 10; // reach the top rank to prestige
  function prestigeBadge() {
    const p = progress.prestige || 0;
    return p > 0 ? ` <span class="prestige-badge" title="${tf("prestige.rank", { n: p })}">✦${p}</span>` : "";
  }
  // Reset the grind (XP, coins, stats, history) in exchange for a permanent
  // prestige star plus a coin bounty and a 2x-coin boost. Cosmetics you own and
  // your achievements are kept — prestige is a fresh climb, not a wipe of your
  // collection.
  function doPrestige() {
    progress.prestige = (progress.prestige || 0) + 1;
    const reward = 200 * progress.prestige;
    // Everything the player EARNED is kept; only the running stats reset. These
    // are captured and restored explicitly rather than just being left out of
    // the reset below, so adding a key to that list can never quietly wipe a
    // trophy or a purchase.
    const keep = {
      achievements: progress.achievements, ownedAvatars: progress.ownedAvatars,
      ownedThemes: progress.ownedThemes, avatar: progress.avatar, accent: progress.accent,
      prestige: progress.prestige, bookmarks: progress.bookmarks, inv: progress.inv,
      theme: progress.theme, lang: progress.lang, onboarded: progress.onboarded,
      battleCount: progress.battleCount, suddenWin: progress.suddenWin
    };
    Object.assign(progress, {
      xp: 0, lastLevel: 0, answered: 0, correct: 0, exams: [],
      daily: {}, dx: {}, srs: {}, missed: {}, topicStats: {}, topicHist: {}, qstats: {},
      recentExamQ: [], shielded: {}, coins: reward, boostLeft: 50
    }, keep);
    saveProgress(progress);
    applyAccent(); renderXP(); renderDashboard(); rebuildFlashDeck();
    celebrate(tf("prestige.done", { n: progress.prestige, c: reward }), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-cap"/></svg>', true);
  }
  function computeStreak() {
    let n = 0;
    const met = (dk) => (progress.daily[dk] || 0) >= DAILY_GOAL || progress.shielded[dk];
    const d = new Date();
    if (!met(dateKey(d))) d.setDate(d.getDate() - 1);
    while (met(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  const AVATAR_FOR = { flash_master: "🧙", hardpass: "💎", mist_clear: "🔱", legend: "🐉" };
  const ACHIEVEMENTS = [
    { id: "first", icon: "🐣", n: { en: "First Steps", es: "Primeros pasos", pt: "Primeiros passos", br: "Primeiros passos" }, d: { en: "Answer your first question", es: "Responde tu primera pregunta", pt: "Responda sua primeira questão", br: "Responda sua primeira questão" }, chk: () => progress.answered >= 1 },
    { id: "q100", icon: "💯", n: { en: "Century", es: "Centenar", pt: "Centena", br: "Centena" }, d: { en: "Answer 100 questions", es: "Responde 100 preguntas", pt: "Responda 100 questões", br: "Responda 100 questões" }, chk: () => progress.answered >= 100 },
    { id: "q500", icon: "📚", n: { en: "Bookworm", es: "Ratón de biblioteca", pt: "Rato de biblioteca", br: "Rato de biblioteca" }, d: { en: "Answer 500 questions", es: "Responde 500 preguntas", pt: "Responda 500 questões", br: "Responda 500 questões" }, chk: () => progress.answered >= 500 },
    { id: "pass1", icon: "✅", n: { en: "First Pass", es: "Primer aprobado", pt: "Primeira aprovação", br: "Primeira aprovação" }, d: { en: "Pass an exam simulation", es: "Aprueba un simulacro", pt: "Seja aprovado em um simulado", br: "Seja aprovado em um simulado" }, chk: () => progress.exams.some((x) => x.score >= PASS_MARK) },
    { id: "perfect", icon: "🎯", n: { en: "Flawless", es: "Impecable", pt: "Impecável", br: "Impecável" }, d: { en: "Score 40/40 on an exam", es: "Saca 40/40 en un examen", pt: "Tire 40/40 em um simulado", br: "Tire 40/40 em um simulado" }, chk: () => progress.exams.some((x) => x.score === 40) },
    { id: "hardpass", icon: "💎", n: { en: "Hardened", es: "Curtido", pt: "Calejado", br: "Calejado" }, d: { en: "Pass a Hard-mode exam", es: "Aprueba en Modo difícil", pt: "Passe em um simulado no modo difícil", br: "Passe em um simulado no modo difícil" }, chk: () => progress.exams.some((x) => x.diff === "hard" && x.score >= PASS_MARK) },
    { id: "streak7", icon: "🔥", n: { en: "On Fire", es: "En racha", pt: "Pegando fogo", br: "Pegando fogo" }, d: { en: "7-day study streak", es: "Racha de 7 días", pt: "Sequência de 7 dias de estudo", br: "Sequência de 7 dias de estudo" }, chk: () => computeStreak() >= 7 },
    { id: "streak30", icon: "🏅", n: { en: "Unstoppable", es: "Imparable", pt: "Imparável", br: "Imparável" }, d: { en: "30-day study streak", es: "Racha de 30 días", pt: "Sequência de 30 dias de estudo", br: "Sequência de 30 dias de estudo" }, chk: () => computeStreak() >= 30 },
    { id: "flash_master", icon: "🧙", n: { en: "Flash Master", es: "Maestro de tarjetas", pt: "Mestre dos flashcards", br: "Mestre dos flashcards" }, d: { en: "Master every flashcard", es: "Domina cada tarjeta", pt: "Domine todos os flashcards", br: "Domine todos os flashcards" }, chk: () => dFlashcards().every((_, i) => progress.srs[i] && progress.srs[i].box >= 3) },
    { id: "mist_clear", icon: "🔱", n: { en: "Clean Slate", es: "Borrón y cuenta nueva", pt: "Ficha limpa", br: "Ficha limpa" }, d: { en: "Clear your mistakes deck", es: "Vacía tu mazo de errores", pt: "Zere seu baralho de erros", br: "Zere seu baralho de erros" }, chk: () => progress.answered >= 20 && missedTotal() === 0 },
    { id: "battles5", icon: "🎮", n: { en: "Contender", es: "Contendiente", pt: "Competidor", br: "Competidor" }, d: { en: "Play 5 Quiz Battles", es: "Juega 5 Duelos", pt: "Jogue 5 Batalhas de quiz", br: "Jogue 5 Batalhas de quiz" }, chk: () => (progress.battleCount || 0) >= 5 },
    { id: "sudden", icon: "💀", n: { en: "Survivor", es: "Superviviente", pt: "Sobrevivente", br: "Sobrevivente" }, d: { en: "Win a Sudden-death battle", es: "Gana una Muerte súbita", pt: "Vença uma batalha de Morte súbita", br: "Vença uma batalha de Morte súbita" }, chk: () => !!progress.suddenWin },
    { id: "legend", icon: "🐉", n: { en: "Azure Legend", es: "Leyenda de Azure", pt: "Lenda do Azure", br: "Lenda do Azure" }, d: { en: "Reach Level 10", es: "Llega al Nivel 10", pt: "Alcance o Nível 10", br: "Alcance o Nível 10" }, chk: () => currentLevel() >= 10 }
  ];
  let achChecking = false;
  function checkAchievements() {
    if (achChecking) return;
    achChecking = true;
    let changed = false;
    ACHIEVEMENTS.forEach((a) => {
      if (!progress.achievements[a.id]) {
        let got = false;
        try { got = a.chk(); } catch { got = false; }
        if (got) {
          progress.achievements[a.id] = Date.now();
          changed = true;
          const nm = a.n[lang] || a.n.en;
          // Delay so the achievement fanfare rings out clearly after (not on
          // top of) the answer/level sound that triggered the unlock.
          setTimeout(() => celebrate(tf("ach.unlocked", { n: nm }), `<svg class="ic toast-svg" aria-hidden="true"><use href="#${ACH_BADGE[a.id] || "a-medal"}"/></svg>`, false), 450);
          if (AVATAR_FOR[a.id] && !progress.ownedAvatars[AVATAR_FOR[a.id]]) {
            progress.ownedAvatars[AVATAR_FOR[a.id]] = true;
            setTimeout(() => toast(tf("ach.avatar", { a: avatarHtml(AVATAR_FOR[a.id], "toast-svg") }), avatarHtml(AVATAR_FOR[a.id], "toast-svg")), 700);
          }
        }
      }
    });
    if (changed) { saveProgress(progress); renderXP(); }
    achChecking = false;
  }
  // Bespoke two-tone badge per achievement (emoji stay in unlock toasts).
  const ACH_BADGE = {
    first: "a-egg", q100: "a-century", q500: "a-bookworm", pass1: "a-medal",
    perfect: "a-bullseye", hardpass: "a-gem", streak7: "a-flame7", streak30: "a-comet",
    flash_master: "a-wizard", mist_clear: "a-broom", battles5: "a-duelist",
    sudden: "a-survivor", legend: "a-crown"
  };
  function openTrophies() {
    const host = $("#modal-host");
    const items = ACHIEVEMENTS.map((a) => {
      const got = !!progress.achievements[a.id];
      const sym = got ? (ACH_BADGE[a.id] || "a-medal") : "a-lock";
      return `<div class="trophy ${got ? "got" : "locked"}">
          <span class="trophy-ico"><svg class="ic" aria-hidden="true"><use href="#${sym}"/></svg></span>
          <div><div class="trophy-name">${a.n[lang] || a.n.en}</div><div class="trophy-desc">${a.d[lang] || a.d.en}</div></div>
        </div>`;
    }).join("");
    const n = Object.keys(progress.achievements).length;
    host.innerHTML = `<div class="modal-back" id="modal-back"><div class="modal">
        <div class="modal-head"><h3><svg class="ic h2-ic" aria-hidden="true"><use href="#i-trophy"/></svg>${t("ach.title")} — ${n}/${ACHIEVEMENTS.length}</h3><button class="modal-x" id="modal-x">✕</button></div>
        <div class="trophy-list">${items}</div>
      </div></div>`;
    const cleanup = trapModal(() => close());
    const close = () => { cleanup(); host.innerHTML = ""; };
    $("#modal-x").addEventListener("click", close);
    $("#modal-back").addEventListener("click", (e) => { if (e.target.id === "modal-back") close(); });
    $("#modal-x").focus();
  }

  // In-app replacements for native confirm()/alert(), styled like the rest of
  // the app. confirmModal resolves true/false; noticeModal resolves when
  // dismissed. Both trap Escape and backdrop clicks, and restore focus.
  function modalShell(inner) {
    const host = $("#modal-host");
    host.innerHTML = `<div class="modal-back" id="modal-back"><div class="modal" role="dialog" aria-modal="true">${inner}</div></div>`;
    return host;
  }
  // Keep Tab focus inside the open dialog and restore focus to whatever was
  // focused before it opened. Returns a cleanup fn to call when the modal closes.
  // Trap Tab focus inside whatever modal is currently in #modal-host and restore
  // focus to the previously-focused element when the returned cleanup runs.
  // Escape (optional) is delegated to the caller; Enter is left alone so the
  // focused control keeps its native behaviour (e.g. the command palette's
  // Enter-to-select). The modal is re-queried each keypress so it survives
  // in-place re-renders (e.g. onboarding slides).
  function trapModal(onEscape) {
    const prevFocus = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") { if (onEscape) onEscape(e); return; }
      if (e.key !== "Tab") return;
      const modal = $("#modal-host .modal, #modal-host .ob-card");
      if (!modal) return;
      const items = [...modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (prevFocus && typeof prevFocus.focus === "function") { try { prevFocus.focus(); } catch {} }
    };
  }
  function confirmModal({ title, body, ok, cancel, danger }) {
    return new Promise((resolve) => {
      const host = modalShell(`
        <div class="modal-head"><h3>${escapeHtml(title)}</h3><button class="modal-x" id="modal-x" aria-label="${t("common.close")}">✕</button></div>
        <p class="sub" style="margin-bottom:16px">${escapeHtml(body)}</p>
        <div class="q-actions" style="justify-content:flex-end">
          <button class="btn secondary" id="modal-cancel">${escapeHtml(cancel || t("common.cancel"))}</button>
          <button class="btn ${danger ? "danger" : ""}" id="modal-ok">${escapeHtml(ok || t("common.ok"))}</button>
        </div>`);
      const cleanup = trapModal(() => done(false));
      const done = (v) => { cleanup(); host.innerHTML = ""; resolve(v); };
      $("#modal-x").addEventListener("click", () => done(false));
      $("#modal-cancel").addEventListener("click", () => done(false));
      $("#modal-ok").addEventListener("click", () => done(true));
      $("#modal-back").addEventListener("click", (e) => { if (e.target.id === "modal-back") done(false); });
      $("#modal-ok").focus();
    });
  }
  function noticeModal({ title, body }) {
    return new Promise((resolve) => {
      const host = modalShell(`
        <div class="modal-head"><h3>${escapeHtml(title)}</h3><button class="modal-x" id="modal-x" aria-label="${t("common.close")}">✕</button></div>
        <p class="sub" style="margin-bottom:16px">${escapeHtml(body)}</p>
        <div class="q-actions" style="justify-content:flex-end">
          <button class="btn" id="modal-ok">${t("common.ok")}</button>
        </div>`);
      const cleanup = trapModal(() => done());
      const done = () => { cleanup(); host.innerHTML = ""; resolve(); };
      $("#modal-x").addEventListener("click", done);
      $("#modal-ok").addEventListener("click", done);
      $("#modal-back").addEventListener("click", (e) => { if (e.target.id === "modal-back") done(); });
      $("#modal-ok").focus();
    });
  }

  function applyAccent() {
    const a = ACCENTS[progress.accent] || ACCENTS.azure;
    const set = (progress.theme === "dark" || (!progress.theme && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches)) ? a.dark : a.light;
    document.documentElement.style.setProperty("--purple", set[0]);
    document.documentElement.style.setProperty("--purple-dark", set[1]);
    document.documentElement.style.setProperty("--purple-light", set[2]);
    document.documentElement.style.setProperty("--accent-2", set[3] || set[0]);
  }
  // Avatars: emoji flair shown by your level and next to your battle name.
  const AVATARS = [
    { e: "🎓", price: 0 }, { e: "🦉", price: 40 }, { e: "🚀", price: 60 }, { e: "🧠", price: 80 },
    { e: "🐱", price: 80 }, { e: "🔥", price: 120 }, { e: "🥷", price: 150 }, { e: "🦾", price: 180 },
    { e: "⭐", price: 90 }, { e: "🤖", price: 130 }, { e: "🦊", price: 200 }, { e: "🦁", price: 320 },
    { e: "🏆", price: 250 }, { e: "👑", price: 400 },
    { e: "🐝", price: 100 }, { e: "🐧", price: 110 }, { e: "🦋", price: 140 }, { e: "🐺", price: 160 },
    { e: "🎯", price: 170 }, { e: "🦅", price: 220 }, { e: "🪐", price: 240 }, { e: "🦄", price: 280 },
    { e: "☄️", price: 300 }, { e: "🧿", price: 360 },
    { e: "🧙", prestige: true, req: { en: "Master all flashcards", es: "Domina todas las tarjetas", pt: "Domine todos os flashcards", br: "Domine todos os flashcards" } },
    { e: "💎", prestige: true, req: { en: "Pass a Hard-mode exam", es: "Aprueba en Modo difícil", pt: "Passe em um simulado no modo difícil", br: "Passe em um simulado no modo difícil" } },
    { e: "🔱", prestige: true, req: { en: "Clear your mistakes deck", es: "Vacía tu mazo de errores", pt: "Zere seu baralho de erros", br: "Zere seu baralho de erros" } },
    { e: "🐉", prestige: true, req: { en: "Reach Level 10", es: "Llega al Nivel 10", pt: "Alcance o Nível 10", br: "Alcance o Nível 10" } }
  ];
  // Power-ups: consumable helpers used in practice/battle, plus the passive streak shield.
  const POWERUPS = {
    hint:   { sym: "pu-hint",   price: 30 },
    fifty:  { sym: "pu-fifty",  price: 40 },
    skip:   { sym: "pu-skip",   price: 50 },
    shield: { sym: "pu-shield", price: 70 },
    dbl:    { sym: "pu-dbl",    price: 60, instant: true },
    xp2:    { sym: "pu-xp2",    price: 80, instant: true },
    freeze: { sym: "pu-freeze", price: 90 }
  };
  // Power-ups draw from the same two-tone sprite sheet as everything else, so
  // they inherit the active accent instead of sitting there as flat emoji.
  const puIcon = (k, cls) => `<svg class="ic ${cls || "pu-ic"}" aria-hidden="true"><use href="#${POWERUPS[k].sym}"/></svg>`;
  let shopTab = "themes";

  function renderShop() {
    const box = $("#shop-box");
    if (!box) return;
    const lvl = currentLevel();
    const coins = progress.coins || 0;
    const tab = (n, label) => `<button class="shop-tab ${shopTab === n ? "active" : ""}" data-tab="${n}">${label}</button>`;
    let body = "";
    if (shopTab === "themes") {
      const cur = progress.accent || "azure";
      body = `<div class="shop-grid">` + Object.keys(ACCENTS).map((k) => {
        const a = ACCENTS[k];
        // Two kinds of palette: level-gated (free once you reach the level) and
        // coin-priced (bought once, then owned forever like an avatar).
        const bought = !!progress.ownedThemes[k];
        const unlocked = a.price ? bought : lvl >= a.lvl;
        const afford = coins >= (a.price || 0);
        const locked = !unlocked && !(a.price && afford);
        const active = cur === k;
        const swatch = a.light.slice(0, 2).map((c) => `<span class="sw" style="background:${c}"></span>`).join("");
        const tag = active ? "✓ " + t("shop.equipped")
          : unlocked ? t("shop.tap")
          : a.price ? `${COIN} ${a.price}`
          : "🔒 " + tf("xp.lvl", { n: a.lvl });
        return `<button class="shop-item ${active ? "active" : ""} ${locked ? "locked" : ""}" data-buy="theme" data-k="${k}" ${locked ? "disabled" : ""}>
            <span class="sw-row">${swatch}</span>
            <span class="shop-name">${a.name[lang] || a.name.en}</span>
            <span class="shop-tag">${tag}</span>
          </button>`;
      }).join("") + `</div>`;
    } else if (shopTab === "avatars") {
      body = `<div class="shop-grid avatar-grid">` + AVATARS.map((av) => {
        const owned = !!progress.ownedAvatars[av.e];
        const active = progress.avatar === av.e;
        let tag, locked, title = "";
        if (av.prestige) {
          locked = !owned;
          tag = active ? "✓ " + t("shop.equipped") : owned ? t("shop.tap") : "🏆";
          if (locked) title = av.req[lang] || av.req.en;
        } else {
          const afford = coins >= av.price;
          locked = !owned && !afford;
          tag = active ? "✓ " + t("shop.equipped") : owned ? t("shop.tap") : `${COIN} ${av.price}`;
        }
        return `<button class="shop-item avatar-item ${active ? "active" : ""} ${locked ? "locked" : ""}" data-buy="avatar" data-k="${av.e}" title="${title}" ${locked ? "disabled" : ""}>
            <span class="av-emoji">${avatarHtml(av.e, "av-svg")}</span>
            <span class="shop-tag">${tag}</span>
          </button>`;
      }).join("") + `</div>`;
    } else {
      body = `<div class="shop-grid">` + Object.keys(POWERUPS).map((k) => {
        const p = POWERUPS[k];
        const have = p.instant ? 0 : (progress.inv[k] || 0);
        const afford = coins >= p.price;
        const left = k === "xp2" ? (progress.xpBoostLeft || 0) : progress.boostLeft;
        const cnt = p.instant ? (left > 0 ? " · " + tf("pu.active", { n: left }) : "") : (have ? " · x" + have : "");
        return `<button class="shop-item pu-item ${!afford ? "locked" : ""}" data-buy="pu" data-k="${k}" ${!afford ? "disabled" : ""}>
            <span class="av-emoji">${puIcon(k, "av-svg")}</span>
            <span class="shop-name">${t("pu." + k)}</span>
            <span class="shop-desc">${t("pu." + k + ".d")}</span>
            <span class="shop-tag">${COIN} ${p.price}${cnt}</span>
          </button>`;
      }).join("") + `</div>`;
    }
    box.innerHTML = `<div class="missions-card">
        <div class="plan-head" style="justify-content:flex-end"><span class="coin-bal">${COIN} ${coins}</span></div>
        <div class="shop-tabs">${tab("themes", t("shop.themes"))}${tab("avatars", t("shop.avatars"))}${tab("powerups", t("shop.powerups"))}</div>
        ${body}
        <p class="sub shop-note" id="shop-note"></p>
      </div>`;
    box.querySelector(".shop-tabs").addEventListener("click", (e) => {
      const b = e.target.closest(".shop-tab");
      if (b) { shopTab = b.dataset.tab; renderShop(); }
    });
    box.querySelector(".shop-grid").addEventListener("click", (e) => {
      const b = e.target.closest(".shop-item");
      if (!b || b.disabled) return;
      const kind = b.dataset.buy, k = b.dataset.k;
      if (kind === "theme") {
        const a = ACCENTS[k];
        if (a.price && !progress.ownedThemes[k]) {
          if ((progress.coins || 0) < a.price) return;
          progress.coins -= a.price;
          progress.ownedThemes[k] = true;
        } else if (!a.price && currentLevel() < a.lvl) return;
        progress.accent = k;
        applyAccent();
      }
      else if (kind === "avatar") {
        const av = AVATARS.find((a) => a.e === k);
        if (!progress.ownedAvatars[k]) {
          if (av.prestige) return; // earn-only
          if ((progress.coins || 0) < av.price) return;
          progress.coins -= av.price;
          progress.ownedAvatars[k] = true;
        }
        progress.avatar = k;
      } else if (kind === "pu") {
        const p = POWERUPS[k];
        if ((progress.coins || 0) < p.price) return;
        progress.coins -= p.price;
        if (k === "xp2") { progress.xpBoostLeft = (progress.xpBoostLeft || 0) + 40; toast(t("pu.xp2.on"), puIcon("xp2", "toast-svg")); }
        else if (p.instant) { progress.boostLeft += 40; toast(t("pu.dbl.on"), puIcon("dbl", "toast-svg")); }
        else progress.inv[k] = (progress.inv[k] || 0) + 1;
      }
      saveProgress(progress);
      renderShop();
      renderXP();
    });
  }

  // ===== Theme =====
  function currentTheme() {
    if (progress.theme) return progress.theme;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme() {
    const th = currentTheme();
    document.documentElement.dataset.theme = th;
    applyAccent();
    updateThemeLabel();
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = th === "dark" ? "#141220" : "#6d4bd0";
  }
  function updateThemeLabel() {
    const b = $("#theme-toggle");
    if (b) b.textContent = currentTheme() === "dark" ? t("set.dark") : t("set.light");
  }
  // ===== Sound + haptics =====
  // iOS/Safari only allows an AudioContext to be created and resumed inside a
  // user gesture, so we create it lazily and "unlock" it on the first tap/keypress.
  // Without this, beeps fired from timers (after answering, celebrations) stay
  // silent because the context is left suspended.
  let audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch { return null; }
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  let userActivated = false;
  function unlockAudio() {
    userActivated = true;
    const ctx = ensureAudio();
    if (!ctx) return;
    // A one-sample silent buffer fully unlocks output on iOS.
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf; src.connect(ctx.destination); src.start(0);
    } catch {}
    if (ctx.state === "running") {
      ["pointerdown", "keydown", "touchstart", "click"].forEach((ev) =>
        window.removeEventListener(ev, unlockAudio));
    }
  }
  ["pointerdown", "keydown", "touchstart", "click"].forEach((ev) =>
    window.addEventListener(ev, unlockAudio, { passive: true }));
  function beep(freqs, dur, type) {
    if (progress.muted) return;
    try {
      const ctx = ensureAudio();
      if (!ctx) return;
      freqs.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type || "sine";
        o.frequency.value = f;
        const t0 = ctx.currentTime + i * dur * 0.9;
        // Gentle attack and a long release read as "designed" rather than raw tones.
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.085, t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 1.35);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + dur * 1.4);
      });
    } catch { /* audio unavailable */ }
  }
  function vibrate(ms) {
    if (!progress.haptics || !navigator.vibrate || !userActivated) return;
    try { navigator.vibrate(ms); } catch {}
  }
  const SFX = {
    correct: () => { beep([660, 880], 0.12, "sine"); vibrate(20); },
    wrong:   () => { beep([200, 150], 0.16, "square"); vibrate([30, 40, 30]); },
    levelup: () => { beep([523, 659, 784, 1047], 0.14, "triangle"); vibrate([20, 30, 20, 30]); },
    // Distinctive two-part achievement flourish: an ascending triad, then a
    // high "sparkle" — clearly different from the correct/win sounds.
    trophy:  () => { beep([784, 1047, 1319], 0.14, "triangle"); setTimeout(() => beep([1568, 1568], 0.12, "sine"), 240); vibrate([25, 45, 25]); },
    tick:    () => { beep([440], 0.06, "sine"); },
    win:     () => { beep([523, 659, 784, 1047, 1319], 0.13, "triangle"); vibrate([30, 30, 30]); }
  };
  function applyMute() {
    const b = $("#mute-toggle");
    if (b) b.textContent = progress.muted ? t("set.off") : t("set.on");
    const h = $("#haptics-toggle");
    if (h) h.textContent = progress.haptics ? t("set.on") : t("set.off");
    const row = $("#haptics-row");
    if (row) row.hidden = !navigator.vibrate;
  }
  $("#mute-toggle").addEventListener("click", () => {
    progress.muted = !progress.muted;
    saveProgress(progress);
    applyMute();
    if (!progress.muted) SFX.tick();
  });
  $("#haptics-toggle").addEventListener("click", () => {
    progress.haptics = !progress.haptics;
    saveProgress(progress);
    applyMute();
    if (progress.haptics && navigator.vibrate) { try { navigator.vibrate(20); } catch {} }
  });

  // ===== Toast + confetti =====
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".report-link");
    if (!b) return;
    const id = parseInt(b.dataset.rq, 10);
    const q = dQuestions()[id];
    if (!q) return;
    const txt = `[Q#${id} · ${lang}] ${q.q}\n${q.o.map((o, i) => "ABCD"[i] + ") " + o).join("\n")}`;
    const done = () => toast(t("report.copied"), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-flag"/></svg>');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(done);
    else done();
  });
  let errNotified = false;
  function notifyError() {
    if (errNotified) return;
    errNotified = true;
    try { toast(t("err.oops"), "⚠️"); } catch {}
  }
  window.addEventListener("error", notifyError);
  window.addEventListener("unhandledrejection", notifyError);
  // Notifications are capped to a tidy stack; extras queue and appear as the
  // visible ones dismiss, so a burst of unlocks never buries the header.
  const MAX_TOASTS = 3;
  const toastQueue = [];
  let toastActive = 0;
  function pumpToasts() {
    while (toastActive < MAX_TOASTS && toastQueue.length) {
      const { msg, icon } = toastQueue.shift();
      toastActive++;
      const el = document.createElement("div");
      el.className = "toast";
      el.innerHTML = `<span class="toast-ico">${icon || "✨"}</span><span>${msg}</span>`;
      $("#toast-host").appendChild(el);
      requestAnimationFrame(() => el.classList.add("show"));
      setTimeout(() => {
        el.classList.remove("show");
        setTimeout(() => { el.remove(); toastActive--; pumpToasts(); }, 400);
      }, 3000);
    }
  }
  function toast(msg, icon) {
    toastQueue.push({ msg, icon });
    pumpToasts();
  }

  // ===== "App updated" notice =====
  // Returning users who were last here on an older build get a one-time toast on
  // Home. Users already on the current version — and brand-new installs, who
  // never missed anything — are left alone. The seen-version is stored outside the
  // progress object.
  const VER_SEEN_KEY = "az104-last-version";
  // Versions come in two eras: the original sequential builds ("v113") and the
  // semantic scheme that replaced them ("1.1.4"). Sorting on [era, ...parts]
  // keeps every semantic release newer than every legacy build, so users
  // upgrading across the switch still get the notice exactly once.
  function verKey(v) {
    const s = String(v == null ? "" : v).trim();
    const sem = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(s);
    if (sem) return [1, +sem[1], +sem[2], +(sem[3] || 0)];
    const legacy = /^v(\d+)$/.exec(s);
    if (legacy) return [0, +legacy[1], 0, 0];
    return null; // unrecognised: treated as "can't prove they're behind"
  }
  function verIsOlder(a, b) {
    const A = verKey(a), B = verKey(b);
    if (!A || !B) return false;
    for (let i = 0; i < A.length; i++) { if (A[i] !== B[i]) return A[i] < B[i]; }
    return false;
  }
  let pendingUpdateToast = false;
  (function initUpdateNotice() {
    let seen = null;
    try { seen = localStorage.getItem(VER_SEEN_KEY); } catch { seen = null; }
    // Only announce when we can prove they were on an older version.
    if (seen && verIsOlder(seen, APP_VERSION)) pendingUpdateToast = true;
    try { localStorage.setItem(VER_SEEN_KEY, APP_VERSION); } catch { /* private mode */ }
  })();
  function maybeShowUpdateToast() {
    if (!pendingUpdateToast) return;
    pendingUpdateToast = false;
    // Let the view settle (and the boot splash clear) before it slides in.
    setTimeout(() => {
      toast(tf("update.toast", { v: APP_VERSION }), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-bolt"/></svg>');
    }, 1100);
  }
  function confetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const host = $("#toast-host");
    const cols = ["#f2c14e", "#6b3fa0", "#4cc38a", "#e5646e", "#4fd6d6"];
    for (let i = 0; i < 40; i++) {
      const c = document.createElement("div");
      c.className = "confetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = cols[i % cols.length];
      c.style.animationDelay = Math.random() * 0.3 + "s";
      c.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      host.appendChild(c);
      setTimeout(() => c.remove(), 2200);
    }
  }
  function celebrate(msg, icon, big) {
    toast(msg, icon);
    if (big) { confetti(); SFX.levelup(); } else SFX.trophy();
  }

  const FONT_SIZES = [100, 109, 118];
  function applyFontScale() {
    document.documentElement.style.fontSize = FONT_SIZES[progress.fontScale] + "%";
    const b = $("#font-toggle");
    if (b) b.textContent = FONT_SIZES[progress.fontScale] + "%";
  }
  $("#font-toggle").addEventListener("click", () => {
    progress.fontScale = (progress.fontScale + 1) % FONT_SIZES.length;
    saveProgress(progress);
    applyFontScale();
  });
  $("#theme-toggle").addEventListener("click", () => {
    progress.theme = currentTheme() === "dark" ? "light" : "dark";
    saveProgress(progress);
    applyTheme();
  });
  $("#lang-toggle").addEventListener("click", (e) => {
    e.stopPropagation();
    const host = $("#lang-toggle").parentNode;
    const wasOpen = !!host.querySelector(".lang-menu");
    document.querySelectorAll(".lang-menu").forEach((m) => m.remove());
    if (wasOpen) return;
    const menu = document.createElement("div");
    menu.className = "lang-menu";
    menu.innerHTML = LANG_ORDER.map((l) =>
      `<button class="lang-opt ${l === lang ? "on" : ""}" data-l="${l}">${LANG_NAMES[l]}</button>`).join("");
    menu.addEventListener("click", (ev) => {
      const b = ev.target.closest(".lang-opt");
      if (!b) return;
      menu.remove();
      if (b.dataset.l !== lang) setLang(b.dataset.l);
    });
    host.appendChild(menu);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".lang-menu"))
      document.querySelectorAll(".lang-menu").forEach((m) => m.remove());
  });

  // ===== Settings view =====
  function renderSettings() {
    const box = $("#set-profile");
    if (!box) return;
    const lvl = currentLevel();
    const ranks = RANKS[lang] || RANKS.en;
    const rank = ranks[Math.min(lvl - 1, ranks.length - 1)];
    box.innerHTML = `<span class="ava">${avatarHtml(progress.avatar)}</span>
      <div><div class="who">${tf("xp.lvl", { n: lvl })} · ${rank}</div>
      <div class="sub2">${progress.xp || 0} XP · ${COIN} ${progress.coins || 0}</div></div>`;
    const about = $("#set-about");
    if (about) {
      const note = lang === "pt" ? "Todo o conteúdo de estudo em português (terminologia PT-BR, a língua do exame). · " : "";
      about.textContent = note + "AZ-104 Azure Administrator Exam Prep · " + APP_VERSION;
    }
    updateThemeLabel();
    applyMute();
    applyFontScale();
  }

  // ===== Flashcard swipe gestures (mobile) =====
  // Right = "I knew it", left = "Study again". The drag transform must include
  // the flip rotation, otherwise dragging a flipped card visually un-flips it.
  (function initFlashSwipe() {
    const card = $("#flash-card");
    if (!card) return;
    let sx = 0, sy = 0, dx = 0, dragging = false;
    const composed = (extra) => (card.classList.contains("flipped") ? extra + " rotateY(180deg)" : extra);
    card.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      dx = 0; dragging = true;
      card.style.transition = "none";
    }, { passive: true });
    card.addEventListener("touchmove", (e) => {
      if (!dragging) return;
      dx = e.touches[0].clientX - sx;
      const dy = e.touches[0].clientY - sy;
      if (Math.abs(dy) > Math.abs(dx) * 1.5 && Math.abs(dx) < 24) {
        dragging = false;
        card.style.transform = ""; card.style.transition = "";
        return;
      }
      card.style.transform = composed(`translateX(${dx}px) rotate(${dx / 24}deg)`);
    }, { passive: true });
    card.addEventListener("touchend", () => {
      if (!dragging) return;
      dragging = false;
      const fly = (dir, btnId) => {
        vibrate(15);
        card.style.transition = "transform 0.22s ease";
        card.style.transform = composed(`translateX(${dir * 130}%) rotate(${dir * 9}deg)`);
        setTimeout(() => {
          card.style.transform = ""; card.style.transition = "";
          const b = $(btnId);
          if (b) b.click();
        }, 190);
      };
      if (dx > 70) fly(1, "#flash-knew");
      else if (dx < -70) fly(-1, "#flash-study");
      else { card.style.transition = "transform 0.2s ease"; card.style.transform = ""; setTimeout(() => { card.style.transition = ""; }, 220); }
    });
  })();

  // ===== First-run onboarding =====
  function showOnboarding() {
    const host = $("#modal-host");
    const slides = [
      { ic: "i-book", t: "ob.t1", p: "ob.p1" },
      { ic: "i-pencil", t: "ob.t2", p: "ob.p2" },
      { ic: "i-flame", t: "ob.t3", p: "ob.p3" }
    ];
    let i = 0;
    let langChanged = false;
    let switching = false;
    const cleanup = trapModal(() => done());
    const done = () => {
      cleanup();
      host.innerHTML = "";
      progress.onboarded = true;
      saveProgress(progress);
      // The views behind were left alone while the modal covered them.
      if (langChanged) renderViewsForLang();
    };
    const draw = () => {
      const s = slides[i];
      const last = i === slides.length - 1;
      const langRow = i === 0
        ? `<div class="ob-langs">${LANG_ORDER.map((l) =>
            `<button class="ob-lang ${l === lang ? "on" : ""}" data-l="${l}">${LANG_NAMES[l]}</button>`).join("")}</div>`
        : "";
      host.innerHTML = `<div class="ob-back"><div class="ob-card" role="dialog" aria-modal="true">
          <span class="ichip"><svg class="ic" aria-hidden="true"><use href="#${s.ic}"/></svg></span>
          <h3>${t(s.t)}</h3><p>${t(s.p)}</p>${langRow}
          <div class="ob-dots">${slides.map((_, d) => `<span class="${d === i ? "on" : ""}"></span>`).join("")}</div>
          <div class="ob-actions">
            <button class="btn secondary" id="ob-skip">${t("ob.skip")}</button>
            <button class="btn" id="ob-next">${last ? t("ob.start") : t("ob.next")}</button>
          </div>
        </div></div>`;
      // setLang is async — it fetches that language's data file. Redrawing
      // without awaiting it rebuilt the card while `lang` was still the old
      // value, so every tap showed the PREVIOUS selection and the first tap
      // appeared to do nothing at all.
      host.querySelectorAll(".ob-lang").forEach((b) => b.addEventListener("click", async () => {
        const next = b.dataset.l;
        if (next === lang || switching) return;
        switching = true;
        // Echo the tap straight away. Fetching a language pack takes a moment on
        // a phone, and without this the row sits there looking dead.
        host.querySelectorAll(".ob-lang").forEach((x) => {
          x.classList.toggle("on", x === b);
          x.disabled = true;
        });
        try {
          await setLang(next, { quiet: true });
          langChanged = true;
        } finally {
          switching = false;
        }
        draw();   // rebuilds from the now-current `lang`, re-enabling the row
      }));
      $("#ob-skip").addEventListener("click", done);
      $("#ob-next").addEventListener("click", () => { if (i >= slides.length - 1) done(); else { i++; draw(); } });
      $("#ob-next").focus();
    };
    draw();
  }

  // ===== Helpers =====
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Attach a stable id (index in the bank) and shuffle a question's options.
  function shuffledQuestion(q, id) {
    const order = shuffle([0, 1, 2, 3]);
    return { id, ord: order, t: q.t, q: q.q, o: order.map((i) => q.o[i]), a: order.indexOf(q.a), e: q.e };
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function markMissed(id) { progress.missed[id] = { box: 0, due: Date.now() }; }
  // A correct answer promotes the question; after two spaced correct answers it graduates out.
  function promoteMissed(id) {
    const m = progress.missed[id];
    if (!m) return;
    const box = (m.box || 0) + 1;
    if (box >= 2) delete progress.missed[id];
    else progress.missed[id] = { box, due: Date.now() + 3 * 86400000 };
  }
  function missedIds() {
    const now = Date.now();
    const n = dQuestions().length;
    return Object.keys(progress.missed).map(Number)
      .filter((i) => i >= 0 && i < n && progress.missed[i].due <= now);
  }
  function missedTotal() {
    const n = dQuestions().length;
    return Object.keys(progress.missed).map(Number).filter((i) => i >= 0 && i < n).length;
  }

  const DAILY_GOAL = 20;
  function dateKey(d) { return d.toLocaleDateString("sv"); }
  function todayKey() { return dateKey(new Date()); }

  // Single funnel for every answered question (practice, exam, battle).
  function dayx() {
    const k = todayKey();
    if (!progress.dx[k]) progress.dx[k] = {};
    return progress.dx[k];
  }

  function addCoins(n) {
    if (progress.boostLeft > 0 && n > 0) { n *= 2; progress.boostLeft--; }
    progress.coins += n;
  }
  // Single place XP is granted, so the 2x-XP power-up has one hook to apply to.
  function addXP(n) {
    if (progress.xpBoostLeft > 0 && n > 0) { n *= 2; progress.xpBoostLeft--; }
    progress.xp += n;
  }
  function comboMult(c) { return c >= 6 ? 3 : c >= 3 ? 2 : 1; }
  // Minimum time (ms) to plausibly read a question + options. Faster answers
  // are treated as rapid-fire guessing and earn no reward.
  const FAST_ANSWER_MS = 1200;
  let lastFastNudge = 0;
  function nudgeTooFast() {
    const now = Date.now();
    if (now - lastFastNudge < 4000) return; // throttle so it never spams
    lastFastNudge = now;
    toast(t("cheat.fast"), "🐢");
  }
  // reward=false withholds XP/coins (e.g. an answer given too fast to be
  // genuine) while still recording the answer for learning and stats.
  function recordAnswer(id, topic, ok, mult, reward) {
    mult = mult || 1;
    if (ok && reward !== false) { addXP(2 * mult); addCoins(1 * mult); }
    if (ok) promoteMissed(id); else markMissed(id);
    const qs = progress.qstats[id] || (progress.qstats[id] = { n: 0, wrong: 0 });
    qs.n++; if (!ok) qs.wrong++;
    const ts = progress.topicStats[topic] || (progress.topicStats[topic] = { n: 0, ok: 0 });
    ts.n++; if (ok) ts.ok++;
    // Keep a capped rolling log of recent outcomes per topic for the trend sparkline.
    const th = progress.topicHist[topic] || (progress.topicHist[topic] = []);
    th.push(ok ? 1 : 0);
    if (th.length > 60) th.splice(0, th.length - 60);
    const day = todayKey();
    progress.daily[day] = (progress.daily[day] || 0) + 1;
    saveProgress(progress);
  }

  function missBadge(id) {
    const st = progress.qstats[id];
    return st && st.wrong >= 2 ? `<span class="miss-badge">${tf("practice.missedbadge", { n: st.wrong })}</span>` : "";
  }

  // Which notes section each practice topic opens. All practices live in one
  // section, so "practices" maps to a single index.
  const TOPIC_NOTES = { concepts: 1, principles: 3, dimensions: 4, valuesystem: 5, lifecycle: 6, practices: 9 };
  // The 7 'detail' practices live in notes section index 5; the 8 'purpose-only'
  // practices in index 6. Longer names first so overlapping matches win correctly.
  const PRACTICE_KEYS = [
    ["service request management", 5], ["service level management", 5],
    ["service configuration management", 6], ["information security management", 6],
    ["monitoring and event management", 6], ["IT asset management", 6],
    ["relationship management", 6], ["supplier management", 6],
    ["release management", 6], ["deployment management", 6],
    ["incident management", 5], ["problem management", 5],
    ["change enablement", 5], ["service desk", 5], ["continual improvement", 5]
  ];
  function goToNotes(topic, qid) {
    showView("notes");
    document.querySelectorAll(".acc-item").forEach((el) => el.classList.remove("open"));
    const notesMap = TOPIC_NOTES;
    let idx = notesMap[topic] ?? 0;
    let practiceName = null;
    if (topic === "practices" && qid !== null && qid >= 0 && dQuestions()[qid]) {
      // Search question + correct answer (missing-word items carry the practice name in the answer).
      const bankQ = dQuestions()[qid];
      const ans = bankQ.o[bankQ.a].toLowerCase();
      const qtxt = bankQ.q.toLowerCase();
      const hit = PRACTICE_KEYS.find(([name]) => ans.includes(name.toLowerCase()))
        || PRACTICE_KEYS.find(([name]) => qtxt.includes(name.toLowerCase()));
      // Every practice lives in one notes section, so the name is only used to
      // highlight the right entry inside it.
      if (hit) { practiceName = hit[0]; idx = notesMap.practices; }
    }
    const el = $("#acc-" + idx);
    if (!el) return;
    el.classList.add("open");
    let target = el;
    document.querySelectorAll(".note-hit").forEach((n) => n.classList.remove("note-hit"));
    if (practiceName) {
      let local = practiceName;
      if (lang !== "en") {
        const g = GLOSSARY.find(([en]) => en.toLowerCase() === practiceName.toLowerCase());
        if (g) local = lang === "es" ? g[1] : g[2];
      }
      const cand = [...el.querySelectorAll(".acc-body h4, .acc-body li > b")]
        .find((n) => n.textContent.toLowerCase().includes(local.toLowerCase()));
      if (cand) {
        target = cand;
        cand.classList.add("note-hit");
        setTimeout(() => cand.classList.remove("note-hit"), 6000);
      }
    }
    // Manual window scroll, deferred past the view switch, with a late
    // correction pass — immune to smooth-scroll cancellation on any device.
    const dest = target;
    const scrollToDest = (smooth) => {
      const y = Math.max(0, dest.getBoundingClientRect().top + window.pageYOffset - Math.round(window.innerHeight * 0.3));
      window.scrollTo(smooth ? { top: y, behavior: "smooth" } : { top: y });
    };
    setTimeout(() => scrollToDest(true), 150);
    setTimeout(() => {
      const r = dest.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight * 0.85) scrollToDest(false);
    }, 900);
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".study-link");
    if (b) goToNotes(b.dataset.t, b.dataset.q !== undefined ? parseInt(b.dataset.q, 10) : null);
  });

  // ===== Bookmarks (starred questions -> personal drill deck) =====
  const isBookmarked = (id) => !!progress.bookmarks[id];
  function bookmarkedIds() {
    const bank = dQuestions();
    return Object.keys(progress.bookmarks)
      .map((k) => parseInt(k, 10))
      .filter((i) => i >= 0 && i < bank.length);
  }
  // A star control for a question; reflects state and carries the id for toggling.
  function starBtn(id) {
    const on = isBookmarked(id);
    return `<button class="bm-star ${on ? "on" : ""}" data-bm="${id}" aria-pressed="${on}" aria-label="${t(on ? "bm.remove" : "bm.add")}" title="${t(on ? "bm.remove" : "bm.add")}"><svg class="ic" aria-hidden="true"><use href="#i-star"/></svg></button>`;
  }
  function toggleBookmark(id) {
    if (progress.bookmarks[id]) delete progress.bookmarks[id];
    else progress.bookmarks[id] = true;
    saveProgress(progress);
    return !!progress.bookmarks[id];
  }
  document.addEventListener("click", (e) => {
    const s = e.target.closest(".bm-star");
    if (!s) return;
    const id = parseInt(s.dataset.bm, 10);
    const on = toggleBookmark(id);
    // Update every instance of this question's star that's currently on screen.
    document.querySelectorAll(`.bm-star[data-bm="${id}"]`).forEach((el) => {
      el.classList.toggle("on", on);
      el.setAttribute("aria-pressed", on ? "true" : "false");
      const lbl = t(on ? "bm.remove" : "bm.add");
      el.setAttribute("aria-label", lbl);
      el.setAttribute("title", lbl);
    });
    if (on) SFX.correct(); else SFX.wrong();
    toast(t(on ? "bm.added" : "bm.removed"), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-star"/></svg>');
    if (practice && practice.topic === "__bookmarks" && !on) { /* stays in deck this session */ }
    renderTopicList();
  });

  // ===== Navigation =====
  function showView(name) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll("nav button").forEach((b) => {
      const on = b.dataset.view === name;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    $("#view-" + name).classList.add("active");
    document.body.dataset.view = name;
    if (name === "home") renderDashboard();
    if (name === "practice" && !practice) renderTopicList();
    if (name === "exam" && !exam) renderExamRail();
    if (name === "settings") renderSettings();
    syncAskFab();
    window.scrollTo({ top: 0 });
  }
  $("#nav").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-view]");
    if (btn) showView(btn.dataset.view);
  });
  $("#settings-toggle").addEventListener("click", () => showView("settings"));
  function applyNavMin() {
    document.body.classList.toggle("nav-min", !!progress.navMin);
    const b = $("#nav-min");
    if (b) {
      const L = { en: ["Expand menu", "Collapse menu"], es: ["Expandir menú", "Contraer menú"], pt: ["Expandir menu", "Recolher menu"], br: ["Expandir menu", "Recolher menu"] };
      const lbl = (L[lang] || L.en)[progress.navMin ? 0 : 1];
      b.title = lbl;
      b.setAttribute("aria-label", lbl);
      b.setAttribute("aria-expanded", String(!progress.navMin));
    }
  }
  $("#nav-min").addEventListener("click", () => {
    progress.navMin = !progress.navMin;
    saveProgress(progress);
    applyNavMin();
  });
  applyNavMin();

  // ===== Smart session: one tap starts what matters most =====
  $("#smart-btn").addEventListener("click", () => {
    const due = dueIndices().length;
    if (due >= 5) {
      flashMode = "due";
      showView("flash");
      rebuildFlashDeck();
      toast(tf("smart.cards", { n: due }), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-cards"/></svg>');
    } else {
      showView("practice");
      startPractice("__focus");
    }
  });

  // ===== Command palette (Ctrl/Cmd+K) =====
  function openPalette() {
    const host = $("#modal-host");
    const views = [
      ["home", "i-home", t("nav.home")], ["notes", "i-book", t("nav.notes")],
      ["flash", "i-cards", t("nav.flash")], ["practice", "i-pencil", t("nav.practice")],
      ["exam", "i-timer", t("nav.exam")], ["battle", "i-battle", t("nav.battle")],
      ["settings", "i-gear", t("set.title")]
    ].map(([v, ic, label]) => ({ ic, label, run: () => showView(v) }));
    const noteItems = dNotes().map((n, i) => ({
      ic: "i-book",
      label: n.title.replace(/<[^>]*>/g, ""),
      run: () => {
        showView("notes");
        const item = $("#acc-" + i);
        if (item) { item.classList.add("open"); setTimeout(() => item.scrollIntoView({ block: "start" }), 60); }
      }
    }));
    const actions = [{ ic: "i-moon", label: t("cmd.theme"), run: () => { progress.theme = currentTheme() === "dark" ? "light" : "dark"; saveProgress(progress); applyTheme(); } }];
    const all = views.concat(actions, noteItems);
    let filtered = all, sel = 0;
    host.innerHTML = `<div class="modal-back cmd-back" id="modal-back"><div class="modal cmd">
        <input type="text" id="cmd-input" class="search-input" placeholder="${t("cmd.placeholder")}" autocomplete="off">
        <div id="cmd-list"></div>
      </div></div>`;
    const cleanup = trapModal(() => close());
    const close = () => { cleanup(); host.innerHTML = ""; };
    const draw = () => {
      $("#cmd-list").innerHTML = filtered.slice(0, 9).map((it, i) =>
        `<button class="cmd-item ${i === sel ? "on" : ""}" data-i="${i}"><svg class="ic" aria-hidden="true"><use href="#${it.ic}"/></svg><span>${it.label}</span></button>`).join("");
    };
    const input = $("#cmd-input");
    input.addEventListener("input", () => {
      const q = normTxt(input.value.trim());
      filtered = q ? all.filter((it) => normTxt(it.label).includes(q)) : all;
      sel = 0;
      draw();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { sel = Math.min(sel + 1, Math.min(filtered.length, 9) - 1); draw(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === "Enter") { const it = filtered[sel]; if (it) { close(); it.run(); } }
      else if (e.key === "Escape") close();
    });
    $("#cmd-list").addEventListener("click", (e) => {
      const b = e.target.closest(".cmd-item");
      if (b) { const it = filtered[parseInt(b.dataset.i, 10)]; close(); if (it) it.run(); }
    });
    $("#modal-back").addEventListener("click", (e) => { if (e.target.id === "modal-back") close(); });
    draw();
    input.focus();
  }
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
  });

  // ===== Take-a-break reminder =====
  // After ~30 min of continuous studying (but never during an exam) suggest a
  // short break. A gap of >5 min counts as a rest and restarts the timer.
  const BREAK_AFTER_MS = 30 * 60 * 1000;
  const IDLE_RESET_MS = 5 * 60 * 1000;
  let studyStart = Date.now();
  let lastActivity = Date.now();
  let lastBreakNudge = 0;
  function markActivity() {
    const now = Date.now();
    if (now - lastActivity > IDLE_RESET_MS) studyStart = now; // returned from a rest
    lastActivity = now;
  }
  document.addEventListener("click", markActivity, true);
  document.addEventListener("keydown", markActivity, true);
  setInterval(() => {
    if (exam) { studyStart = Date.now(); return; } // exams don't count and never nag
    const now = Date.now();
    if (now - lastActivity > IDLE_RESET_MS) return; // not actively studying
    if (now - studyStart >= BREAK_AFTER_MS && now - lastBreakNudge >= BREAK_AFTER_MS) {
      lastBreakNudge = now;
      studyStart = now;
      toast(t("break.msg"), "☕");
    }
  }, 60 * 1000);

  // ===== Home quick-action 3D coverflow carousel (web) =====
  // The centered card sits flat; neighbours rotate away in perspective.
  // Arrows (and clicking a side card) spin the ring with an animated
  // transition. Clicking the centered card opens its view.
  let carouselIntercept = () => false;
  (function initCarousel() {
    const track = document.querySelector(".home-carousel .menu-grid");
    const prev = $("#car-prev"), next = $("#car-next");
    if (!track || !prev || !next) return;
    const cards = Array.from(track.querySelectorAll(".menu-card"));
    const n = cards.length;
    if (!n) return;
    let active = 0;
    const layout = () => {
      // Slot spacing tuned so neighbours overlap the centered card like a
      // fanned deck, instead of floating apart with dead space between.
      const spread = Math.min(140, Math.max(100, Math.round(track.clientWidth / 6)));
      cards.forEach((c, i) => {
        let off = (i - active) % n;
        if (off > n / 2) off -= n;
        if (off < -n / 2) off += n;
        c.dataset.pos = String(off);
        c.style.zIndex = String(10 - Math.abs(off));
        const rot = off === 0 ? 0 : (off < 0 ? 40 : -40);
        const scale = off === 0 ? 1 : (Math.abs(off) === 1 ? 0.84 : 0.7);
        c.style.transform = `translate(-50%,-50%) translateX(${off * spread}px) perspective(950px) rotateY(${rot}deg) scale(${scale})`;
        c.style.opacity = Math.abs(off) > 2 ? "0" : String(1 - Math.abs(off) * 0.13);
        c.style.pointerEvents = Math.abs(off) > 2 ? "none" : "auto";
        c.classList.toggle("is-center", off === 0);
      });
    };
    const setActive = (idx) => { active = ((idx % n) + n) % n; layout(); };
    prev.addEventListener("click", () => setActive(active - 1));
    next.addEventListener("click", () => setActive(active + 1));
    carouselIntercept = (card) => {
      if (!window.matchMedia("(min-width: 601px)").matches) return false;
      if ((card.dataset.pos || "0") === "0") return false;
      setActive(cards.indexOf(card));
      return true;
    };
    window.addEventListener("resize", layout);
    layout();
  })();
  document.querySelectorAll(".menu-card").forEach((c) => {
    c.addEventListener("click", () => { if (carouselIntercept(c)) return; showView(c.dataset.goto); });
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showView(c.dataset.goto); }
    });
  });

  // ===== Dashboard =====
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let statsAnimated = false;
  let dashFirstFill = true;
  // Count the headline numbers up once per session; afterwards set them directly.
  function animateStat(el, target) {
    if (REDUCED_MOTION || statsAnimated || !target) { el.textContent = target; return; }
    const t0 = performance.now(), dur = 650;
    (function tick(now) {
      const k = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function renderDashboard() {
    // Once the first daily goal has been met, the goal explainer has done its
    // job — hide it on small screens to keep the home screen short.
    renderInstallHint();
    $("#view-home").classList.toggle("veteran", (progress.answered || 0) >= DAILY_GOAL || progress.exams.length > 0);
    const fillStats = () => {
      document.querySelectorAll("#view-home .stat .num.skeleton").forEach((el) => el.classList.remove("skeleton"));
      animateStat($("#stat-questions"), dQuestions().length);
      animateStat($("#stat-answered"), progress.answered);
      statsAnimated = true;
      $("#stat-accuracy").textContent = progress.answered ? Math.round((100 * progress.correct) / progress.answered) + "%" : "–";
      const best = progress.exams.length ? Math.max(...progress.exams.map((x) => x.score)) : null;
      $("#stat-best").textContent = best !== null ? best + "/" + EXAM_QUESTIONS : "–";
    };
    // First load: let the skeleton tiles shimmer briefly (after the splash
    // crossfades) before they resolve and count up. Later renders fill instantly.
    if (dashFirstFill && !REDUCED_MOTION) { dashFirstFill = false; setTimeout(fillStats, 280); }
    else { dashFirstFill = false; fillStats(); }
    renderStreak();
    renderXP();
    checkAchievements();
    renderMissions();
    renderShop();
    renderReady();
    renderPlan();
    renderInsights();
    renderChart();
    renderHistory();
    applyHomeCollapse();
    maybeShowUpdateToast();
  }

  function homeIsOpen(k) { return !!progress.homeOpen[k]; }
  function applyHomeCollapse() {
    ["plan", "shop", "progress"].forEach((k) => {
      const el = $("#hc-" + k);
      if (!el) return;
      el.classList.toggle("open", homeIsOpen(k));
      const head = el.querySelector(".hc-head");
      if (head) head.setAttribute("aria-expanded", String(homeIsOpen(k)));
    });
  }
  // Header missions dropdown
  function toggleMissions(force) {
    const dd = $("#missions-dropdown");
    const willOpen = force !== undefined ? force : dd.hasAttribute("hidden");
    if (willOpen) {
      renderMissions();
      const r = $("#missions-toggle").getBoundingClientRect();
      dd.style.top = (r.bottom + 6) + "px";
      dd.removeAttribute("hidden");
      // Prefer aligning the panel's right edge under the button, but clamp so it
      // never spills off the left edge (the 🎯 button sits left of the tool cluster).
      const panelW = dd.offsetWidth;
      let right = window.innerWidth - r.right;
      right = Math.min(right, window.innerWidth - panelW - 8);
      dd.style.right = Math.max(8, right) + "px";
    } else {
      dd.setAttribute("hidden", "");
    }
    $("#missions-toggle").setAttribute("aria-expanded", String(willOpen));
  }
  $("#missions-toggle").addEventListener("click", (e) => { e.stopPropagation(); toggleMissions(); });
  document.addEventListener("click", (e) => {
    const dd = $("#missions-dropdown");
    if (!dd.hasAttribute("hidden") && !dd.contains(e.target) && !e.target.closest("#missions-toggle")) toggleMissions(false);
  });
  document.querySelectorAll(".hc-head").forEach((h) => {
    h.addEventListener("click", () => {
      const k = h.dataset.hc;
      progress.homeOpen[k] = !homeIsOpen(k);
      saveProgress(progress);
      applyHomeCollapse();
    });
  });

  function renderReady() {
    const box = $("#ready-box");
    const exams = progress.exams.filter((x) => x.diff !== "easy");
    let status, msg;
    if (!exams.length) { status = "none"; msg = t("ready.none"); }
    else {
      const last = exams.slice(-3).map((x) => x.score);
      const avg = last.reduce((a, b) => a + b, 0) / last.length;
      const missedN = missedTotal();
      if (exams.length >= 2 && avg >= EXAM_QUESTIONS * 0.8 && missedN <= 15) { status = "green"; msg = t("ready.green"); }
      else if (avg >= PASS_MARK) { status = "yellow"; msg = t("ready.yellow"); }
      else { status = "red"; msg = t("ready.red"); }
    }
    let weakest = "";
    let worstAcc = 1;
    let worstTopic = null;
    Object.keys(progress.topicStats).forEach((tp) => {
      const st = progress.topicStats[tp];
      if (st.n >= 8 && st.ok / st.n < worstAcc) { worstAcc = st.ok / st.n; worstTopic = tp; }
    });
    // Surface the weakest area as an actionable drill: whenever a topic is
    // genuinely weak (<80%), not only when overall readiness is low.
    if (worstTopic && worstAcc < 0.8) {
      const pct = Math.round(worstAcc * 100);
      weakest = `<div class="ready-weak">
        <span class="rw-label">${tf("ready.weakest", { t: dTopics()[worstTopic] })} · ${pct}%</span>
        <button class="drill-btn" id="ready-drill" data-t="${escapeHtml(worstTopic)}"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-target"/></svg>${t("ready.drill")}</button>
      </div>`;
    }
    const dot = { green: "g", yellow: "y", red: "r" }[status];
    box.innerHTML = `<div class="ready-box ${status}">${dot ? `<span class="dlvl ${dot}"></span>` : ""}${msg}${weakest}</div>`;
    const drill = $("#ready-drill");
    if (drill) drill.addEventListener("click", () => { showView("practice"); startPractice(drill.dataset.t); });
  }

  // 14-day plan: task types are read(sections)/due/q(count)/exam(diff)/review/battle/book.
  // The read tasks walk the nine notes sections in order, then revisit the two
  // that carry the most exam weight (networking and monitoring).
  const PLAN = [
    [["read",[0,1]], ["q",20]],
    [["read",[2]], ["due"], ["q",20]],
    [["read",[3]], ["due"], ["q",20]],
    [["read",[4,5]], ["due"], ["q",20]],
    [["read",[6]], ["due"], ["q",20], ["exam","easy"]],
    [["read",[7,8]], ["due"], ["review"], ["q",20]],
    [["exam","standard"], ["review"]],
    [["due"], ["q",20], ["read",[6,7]]],
    [["due"], ["exam","standard"], ["review"]],
    [["due"], ["q",20], ["battle"]],
    [["due"], ["exam","hard"], ["review"]],
    [["due"], ["q",20], ["review"], ["read",[8]]],
    [["exam","standard"], ["review"]],
    [["due"], ["book"]]
  ];
  let planSel = null;

  function planDayDate(i) {
    const d = new Date(progress.planStart);
    d.setDate(d.getDate() + i);
    return d;
  }
  function planTaskDone(di, ti) {
    if (progress.planChecks[di] && progress.planChecks[di][ti]) return true;
    const dk = dateKey(planDayDate(di));
    const [type, arg] = PLAN[di][ti];
    if (type === "q") return (progress.daily[dk] || 0) >= arg;
    if (type === "exam") return progress.exams.some((x) => dateKey(new Date(x.date)) === dk && (x.diff || "standard") === arg);
    if (type === "due" && dk === todayKey()) return dueIndices().length === 0;
    return false;
  }
  function planTaskLabel(task) {
    const [type, arg] = task;
    if (type === "read") return tf("task.read", { s: arg.map((i) => i + 1).join(" & ") });
    if (type === "q") return tf("task.q", { n: arg });
    if (type === "exam") return t("task.exam." + arg);
    return t("task." + type);
  }
  function renderPlan() {
    const box = $("#plan-box");
    if (!progress.planStart) {
      box.innerHTML = `<div class="plan-card">
          <p class="sub">${t("plan.intro")}</p>
          <button class="btn" id="plan-start">${t("plan.start")}</button>
        </div>`;
      $("#plan-start").addEventListener("click", () => {
        progress.planStart = Date.now();
        progress.planChecks = {};
        saveProgress(progress);
        planSel = null;
        renderPlan();
      });
      return;
    }
    const elapsedDays = Math.floor((Date.now() - progress.planStart) / 86400000);
    const curDay = Math.min(13, Math.max(0, elapsedDays));
    const sel = planSel === null ? curDay : planSel;
    let total = 0, done = 0;
    const chips = PLAN.map((tasks, di) => {
      const allDone = tasks.every((_, ti) => planTaskDone(di, ti));
      tasks.forEach((_, ti) => { total++; if (planTaskDone(di, ti)) done++; });
      const cls = ["plan-chip"];
      if (allDone) cls.push("done");
      if (di === curDay) cls.push("today");
      if (di === sel) cls.push("sel");
      return `<button class="${cls.join(" ")}" data-d="${di}">${di + 1}</button>`;
    }).join("");
    const tasksHtml = PLAN[sel].map((task, ti) => {
      const ok = planTaskDone(sel, ti);
      return `<button class="plan-task ${ok ? "done" : ""}" data-t="${ti}"><span class="ckbox ${ok ? "on" : ""}">${ok ? "✓" : ""}</span><span>${planTaskLabel(task)}</span></button>`;
    }).join("");
    box.innerHTML = `<div class="plan-card">
        <div class="plan-head" style="justify-content:flex-end"><span class="plan-progress">${tf("plan.progress", { x: done, y: total })}</span></div>
        ${elapsedDays > 13 ? `<p class="sub">${t("plan.done")}</p>` : ""}
        <div class="plan-chips">${chips}</div>
        <div class="plan-day-title">${tf("plan.dayof", { n: sel + 1 })}</div>
        <div class="plan-tasks">${tasksHtml}</div>
        <button class="plan-restart" id="plan-restart">${t("plan.restart")}</button>
      </div>`;
    box.querySelector(".plan-chips").addEventListener("click", (e) => {
      const b = e.target.closest(".plan-chip");
      if (b) { planSel = parseInt(b.dataset.d, 10); renderPlan(); }
    });
    box.querySelector(".plan-tasks").addEventListener("click", (e) => {
      const b = e.target.closest(".plan-task");
      if (!b) return;
      const ti = parseInt(b.dataset.t, 10);
      progress.planChecks[sel] = progress.planChecks[sel] || {};
      progress.planChecks[sel][ti] = !progress.planChecks[sel][ti];
      saveProgress(progress);
      renderPlan();
    });
    $("#plan-restart").addEventListener("click", async () => {
      if (!(await confirmModal({ title: t("common.confirmtitle"), body: t("plan.confirm"), ok: t("common.ok"), danger: true }))) return;
      progress.planStart = Date.now();
      progress.planChecks = {};
      planSel = null;
      saveProgress(progress);
      renderPlan();
    });
  }

  const RANKS = {
    en: ["Trainee", "Portal Explorer", "Resource Wrangler", "Storage Steward", "VNet Navigator", "Identity Keeper", "Governance Guru", "Automation Architect", "Cloud Operations Pro", "Azure Legend"],
    es: ["Aprendiz", "Explorador del Portal", "Domador de Recursos", "Guardián del Almacenamiento", "Navegante de VNets", "Custodio de Identidades", "Gurú de la Gobernanza", "Arquitecto de Automatización", "Pro de Operaciones Cloud", "Leyenda de Azure"],
    pt: ["Estagiário", "Explorador do Portal", "Domador de Recursos", "Guardião do Armazenamento", "Navegador de VNets", "Guardião de Identidades", "Guru da Governação", "Arquiteto de Automação", "Profissional de Operações Cloud", "Lenda do Azure"],
    br: ["Estagiário", "Explorador do Portal", "Domador de Recursos", "Guardião do Armazenamento", "Navegador de VNets", "Guardião de Identidades", "Guru da Governança", "Arquiteto de Automação", "Profissional de Operações em Nuvem", "Lenda do Azure"]
  };
  function renderXP() {
    const box = $("#xp-box");
    const xp = progress.xp || 0;
    let lvl = 1;
    while (xp >= 50 * lvl * (lvl + 1)) lvl++;
    const base = 50 * (lvl - 1) * lvl;
    const next = 50 * lvl * (lvl + 1);
    const ranks = RANKS[lang] || RANKS.en;
    const rank = ranks[Math.min(lvl - 1, ranks.length - 1)];
    const pct = Math.min(100, (100 * (xp - base)) / (next - base));
    const boostTag = progress.boostLeft > 0 ? ` · <span class="boost-tag">✨2x ${progress.boostLeft}</span>` : "";
    const canPrestige = lvl >= PRESTIGE_LEVEL;
    box.innerHTML = `
      <div class="streak-row">
        <span class="streak-fire">${avatarHtml(progress.avatar)} ${tf("xp.lvl", { n: lvl })} · ${rank}${prestigeBadge()}</span>
        <span class="streak-today">${xp - base}/${next - base} XP · ${COIN} ${progress.coins || 0}${boostTag}</span>
      </div>
      <div class="progress-bar xp-bar" style="margin-top:8px"><div style="width:0%"></div></div>
      <button class="btn secondary trophy-btn" id="trophy-btn"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-trophy"/></svg>${t("ach.title")} (${Object.keys(progress.achievements).length}/${ACHIEVEMENTS.length})</button>
      ${canPrestige ? `<button class="btn prestige-btn" id="prestige-btn"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-cap"/></svg>${t("prestige.btn")}</button>` : ""}`;
    const xpFill = box.querySelector(".xp-bar > div");
    requestAnimationFrame(() => requestAnimationFrame(() => { xpFill.style.width = pct + "%"; }));
    const navFoot = $("#nav-foot");
    if (navFoot) {
      navFoot.hidden = false;
      navFoot.innerHTML = `<span class="ava">${avatarHtml(progress.avatar)}</span><span>${tf("xp.lvl", { n: lvl })} · ${rank}${prestigeBadge()}</span>`;
    }
    $("#trophy-btn").addEventListener("click", openTrophies);
    const pBtn = $("#prestige-btn");
    if (pBtn) pBtn.addEventListener("click", async () => {
      if (await confirmModal({ title: t("prestige.title"), body: t("prestige.body"), ok: t("prestige.btn"), danger: true })) doPrestige();
    });
    if (lvl > (progress.lastLevel || 0)) {
      const prev = progress.lastLevel || 0;
      progress.lastLevel = lvl;
      saveProgress(progress);
      if (prev > 0) setTimeout(() => celebrate(tf("celebrate.levelup", { n: lvl }) + " — " + rank, "⭐", true), 150);
    }
  }

  const MISSION_POOL = ["q", "cards", "exam", "r80", "battle", "mist"];
  function todaysMissions() {
    const rnd = mulberry32(seedFromString("m:" + todayKey()));
    const picks = seededShuffle(MISSION_POOL, rnd).slice(0, 3);
    return picks.map((id) => {
      if (id === "q") return { id, n: [15, 20, 30][Math.floor(rnd() * 3)] };
      if (id === "mist") return { id, n: [5, 8][Math.floor(rnd() * 2)] };
      return { id };
    });
  }
  function missionDone(m) {
    const d = progress.dx[todayKey()] || {};
    if (m.id === "q") return (progress.daily[todayKey()] || 0) >= m.n;
    if (m.id === "cards") return dueIndices().length === 0;
    if (m.id === "exam") return progress.exams.some((x) => dateKey(new Date(x.date)) === todayKey());
    if (m.id === "r80") return !!d.r80;
    if (m.id === "battle") return !!d.battle;
    if (m.id === "mist") return (d.mist || 0) >= m.n;
    return false;
  }
  function weekDates() {
    const out = [];
    const now = new Date();
    const dow = (now.getDay() + 6) % 7; // 0 = Monday
    for (let i = 0; i <= dow; i++) { const d = new Date(now); d.setDate(now.getDate() - dow + i); out.push(dateKey(d)); }
    return out;
  }
  function weekKey() {
    const x = new Date(); x.setHours(0, 0, 0, 0);
    x.setDate(x.getDate() + 3 - ((x.getDay() + 6) % 7));
    const w1 = new Date(x.getFullYear(), 0, 4);
    const wk = 1 + Math.round(((x - w1) / 86400000 - 3 + ((w1.getDay() + 6) % 7)) / 7);
    return x.getFullYear() + "-W" + wk;
  }
  const WEEKLY_POOL = ["wexam", "wq", "wbattle", "wflash"];
  function weeklyMissions() {
    const rnd = mulberry32(seedFromString("w:" + weekKey()));
    return seededShuffle(WEEKLY_POOL, rnd).slice(0, 2).map((id) => {
      if (id === "wexam") return { id, n: 3 };
      if (id === "wq") return { id, n: 150 };
      if (id === "wbattle") return { id, n: 3 };
      return { id, n: 20 };
    });
  }
  function weeklyDone(m) {
    const wd = weekDates();
    if (m.id === "wexam") return progress.exams.filter((x) => wd.includes(dateKey(new Date(x.date)))).length >= m.n;
    if (m.id === "wq") return wd.reduce((a, dk) => a + (progress.daily[dk] || 0), 0) >= m.n;
    if (m.id === "wbattle") return wd.filter((dk) => progress.dx[dk] && progress.dx[dk].battle).length >= m.n;
    if (m.id === "wflash") return dFlashcards().filter((_, i) => progress.srs[i] && progress.srs[i].box >= 2).length >= m.n;
    return false;
  }

  function renderMissions() {
    const box = $("#missions-box");
    const ms = todaysMissions();
    const dk = todayKey();
    progress.missionsDone[dk] = progress.missionsDone[dk] || {};
    let earned = false;
    const rows = ms.map((m, i) => {
      const done = missionDone(m);
      if (done && !progress.missionsDone[dk][i]) {
        progress.missionsDone[dk][i] = true;
        addXP(25);
        addCoins(10);
        earned = true;
      }
      const label = m.n !== undefined ? tf("m." + m.id, { n: m.n }) : t("m." + m.id);
      return `<div class="mission ${done ? "done" : ""}"><span class="ckbox ${done ? "on" : ""}">${done ? "✓" : ""}</span><span class="mlabel">${label}</span><span class="mxp">+25 XP</span></div>`;
    }).join("");
    const wk = weekKey();
    progress.weeklyDone[wk] = progress.weeklyDone[wk] || {};
    const wms = weeklyMissions();
    const wrows = wms.map((m, i) => {
      const done = weeklyDone(m);
      if (done && !progress.weeklyDone[wk][i]) { progress.weeklyDone[wk][i] = true; addXP(100); addCoins(40); earned = true; }
      return `<div class="mission ${done ? "done" : ""}"><span class="ckbox ${done ? "on" : ""}">${done ? "✓" : ""}</span><span class="mlabel">${tf("w." + m.id, { n: m.n })}</span><span class="mxp">+100 XP · ${COIN}40</span></div>`;
    }).join("");
    box.innerHTML = `<div class="missions-card"><div class="plan-day-title"><svg class="ic mhead-ic" aria-hidden="true"><use href="#i-target"/></svg>${t("missions.title")}</div>${rows}
      <div class="plan-day-title" style="margin-top:12px"><svg class="ic mhead-ic" aria-hidden="true"><use href="#i-calendar"/></svg>${t("missions.weekly")}</div>${wrows}</div>`;
    const total = ms.length + wms.length;
    const done = ms.filter(missionDone).length + wms.filter(weeklyDone).length;
    const badge = $("#missions-badge");
    if (badge) {
      const left = total - done;
      badge.textContent = left > 0 ? String(left) : "";
      badge.style.display = left > 0 ? "" : "none";
    }
    if (earned) { saveProgress(progress); renderXP(); }
  }

  function renderStreak() {
    const box = $("#streak-box");
    const todayCount = progress.daily[todayKey()] || 0;
    let streak = 0;
    let shieldUsed = false;
    const met = (dk) => (progress.daily[dk] || 0) >= DAILY_GOAL || progress.shielded[dk];
    const d = new Date();
    if (!met(dateKey(d))) d.setDate(d.getDate() - 1);
    while (true) {
      const dk = dateKey(d);
      if (met(dk)) { streak++; d.setDate(d.getDate() - 1); continue; }
      // Try to bridge a single missed day with a shield (once), only to protect an active streak.
      if (streak > 0 && (progress.inv.shield || 0) > 0 && !progress.shielded[dk]) {
        progress.inv.shield--;
        progress.shielded[dk] = true;
        shieldUsed = true;
        streak++;
        d.setDate(d.getDate() - 1);
        continue;
      }
      break;
    }
    if (shieldUsed) saveProgress(progress);
    const dots = [];
    for (let i = 6; i >= 0; i--) {
      const dd = new Date();
      dd.setDate(dd.getDate() - i);
      const c = progress.daily[dateKey(dd)] || 0;
      dots.push(`<span class="day-dot ${c >= DAILY_GOAL ? "full" : c > 0 ? "some" : ""}"></span>`);
    }
    box.innerHTML = `
      <div class="streak-row">
        <span class="streak-fire"><svg class="ic flame-ic" aria-hidden="true"><use href="#i-flame"/></svg>${tf("streak.days", { n: streak })}</span>
        <span class="streak-today">${tf("streak.today", { x: todayCount, g: DAILY_GOAL })}</span>
        <span class="day-dots">${dots.join("")}</span>
      </div>
      <div class="progress-bar" style="margin-top:8px"><div style="width:${Math.min(100, (100 * todayCount) / DAILY_GOAL)}%"></div></div>`;
    if (streak >= 1 && todayCount < DAILY_GOAL && new Date().getHours() >= 18) {
      box.insertAdjacentHTML("beforeend",
        `<div class="streak-risk"><svg class="ic" aria-hidden="true"><use href="#i-flame"/></svg><span>${tf("streak.risk", { n: streak, m: DAILY_GOAL - todayCount })}</span></div>`);
    }
  }

  // Tiny inline trend sparkline: a trailing moving-accuracy line over a topic's
  // recent answers. Returns "" until there's enough history to be meaningful.
  function trendSparkline(hist) {
    if (!Array.isArray(hist) || hist.length < 8) return "";
    const n = hist.length;
    const w = Math.max(4, Math.min(12, Math.round(n / 3))); // moving window
    const pts = Math.min(14, n - w + 1);                    // sample count
    const acc = [];
    for (let s = 0; s < pts; s++) {
      const end = w + Math.round((s * (n - w)) / (pts - 1));
      let sum = 0;
      for (let j = end - w; j < end; j++) sum += hist[j];
      acc.push(sum / w);
    }
    const W = 60, H = 16, pad = 1.5;
    const coords = acc.map((a, i) => {
      const x = pad + (i * (W - 2 * pad)) / (acc.length - 1);
      const y = pad + (1 - a) * (H - 2 * pad);
      return [x, y];
    });
    const path = coords.map(([x, y], i) => (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1)).join(" ");
    const last = acc[acc.length - 1];
    const col = last >= 0.8 ? "var(--green)" : last >= 0.65 ? "var(--amber)" : "var(--red)";
    const [lx, ly] = coords[coords.length - 1];
    return `<svg class="spark" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      <path d="${path}" fill="none" stroke="${col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="1.8" fill="${col}"/></svg>`;
  }

  // Single-series bar chart: score per attempt, dashed reference line at the pass mark.
  function renderInsights() {
    const box = $("#insights-box");
    if (!box) return;
    const stats = progress.topicStats || {};
    const topics = dTopics();
    const rows = Object.keys(stats)
      .filter((k) => stats[k].n >= 5 && topics[k])
      .sort((a, b) => (stats[a].ok / stats[a].n) - (stats[b].ok / stats[b].n))
      .map((k) => {
        const pct = Math.round((100 * stats[k].ok) / stats[k].n);
        const col = pct >= 80 ? "var(--green)" : pct >= 65 ? "var(--amber)" : "var(--red)";
        const spark = trendSparkline((progress.topicHist || {})[k]);
        return `<div class="tb-row"><div class="tb-name"><span>${topics[k]}</span>${spark}</div>
          <div class="tb-bar"><div style="width:${pct}%; background:${col}"></div></div>
          <div class="tb-pct">${pct}%</div></div>`;
      }).join("");
    const exams = progress.exams.filter((x) => x.diff !== "easy");
    let eta;
    if (exams.length < 2) eta = t("ins.eta.need");
    else {
      const last = exams.slice(-3).map((x) => x.score);
      const avg = last.reduce((a, b) => a + b, 0) / last.length;
      if (avg >= PASS_MARK) eta = t("ins.eta.ready");
      else {
        const first = exams[0].score;
        const gain = (exams[exams.length - 1].score - first) / Math.max(1, exams.length - 1);
        const need = gain > 0.2 ? Math.ceil((26 - avg) / gain) : null;
        eta = need && need <= 30 ? tf("ins.eta.more", { n: need }) : t("ins.eta.need");
      }
    }
    box.innerHTML = `<h3>${t("ins.title")}</h3>
      ${rows || `<p class="sub">${t("ins.none")}</p>`}
      <p class="sub ins-eta">${eta}</p>`;
  }
  function renderChart() {
    const box = $("#exam-chart");
    const data = progress.exams.slice(-10);
    if (data.length < 2) { box.innerHTML = ""; return; }
    const W = 320, H = 110, pad = 4;
    const plotH = H - pad;
    const gap = 4;
    const barW = Math.min(26, (W - gap * (data.length - 1)) / data.length);
    const totalW = data.length * barW + (data.length - 1) * gap;
    const x0 = (W - totalW) / 2;
    const passY = pad + plotH * (1 - PASS_MARK / EXAM_QUESTIONS);
    const bars = data
      .map((x, i) => {
        const h = Math.max(3, plotH * (x.score / EXAM_QUESTIONS));
        const bx = x0 + i * (barW + gap);
        const by = pad + plotH - h;
        const label = new Date(x.date).toLocaleDateString() + " — " + x.score + "/" + EXAM_QUESTIONS;
        return `<rect x="${bx}" y="${by}" width="${barW}" height="${h}" rx="4" fill="var(--purple)"><title>${label}</title></rect>`;
      })
      .join("");
    box.innerHTML = `
      <div class="chart-head">
        <h3>${t("home.chart")}</h3>
        <span class="chart-legend"><span class="legend-dash" aria-hidden="true"></span>${t("home.passline")}</span>
      </div>
      <div class="chart-wrap">
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("home.chart")}">
          ${bars}
          <line x1="0" y1="${passY}" x2="${W}" y2="${passY}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="5 4" />
        </svg>
      </div>`;
  }

  function renderHistory() {
    const hist = $("#exam-history");
    if (!progress.exams.length) {
      hist.innerHTML = `<div class="empty-state"><svg class="ic" aria-hidden="true"><use href="#i-timer"/></svg><span>${t("hist.empty")}</span></div>`;
      return;
    }
    const rows = progress.exams
      .slice(-5)
      .reverse()
      .map((x) => {
        const pass = x.score >= PASS_MARK;
        return `<div class="tb-row">
          <div class="tb-name">${DIFF_ICON[x.diff] || DIFF_ICON.standard} ${new Date(x.date).toLocaleDateString()} — ${x.score}/${EXAM_QUESTIONS}</div>
          <div class="tb-bar"><div style="width:${(100 * x.score) / EXAM_QUESTIONS}%; background:${pass ? "var(--green)" : "var(--red)"}"></div></div>
          <div class="tb-pct" style="color:${pass ? "var(--green)" : "var(--red)"}">${pass ? t("pass") : t("fail")}</div>
        </div>`;
      })
      .join("");
    hist.innerHTML = `<h3 style="margin-top:14px">${t("home.recent")}</h3><div class="topic-breakdown">${rows}</div>`;
  }

  // ===== Study notes =====
  const GLOSSARY = [
    // Azure service names are proper nouns and stay in English worldwide; the
    // translated column gives the concept, which is how the portal reads once
    // its language is switched.
    ["subscription","suscripción","subscrição"],["resource group","grupo de recursos","grupo de recursos"],
    ["management group","grupo de administración","grupo de gestão"],["tenant","inquilino / tenant","inquilino / tenant"],
    ["resource lock","bloqueo de recurso","bloqueio de recurso"],["tag","etiqueta","etiqueta"],
    ["policy","directiva / política","política"],["initiative","iniciativa","iniciativa"],
    ["role assignment","asignación de rol","atribuição de função"],["role definition","definición de rol","definição de função"],
    ["scope","ámbito","âmbito / escopo"],["inheritance","herencia","herança"],
    ["owner","propietario","proprietário"],["contributor","colaborador","colaborador"],
    ["reader","lector","leitor"],["user access administrator","administrador de acceso de usuario","administrador de acesso de utilizador"],
    ["conditional access","acceso condicional","acesso condicional"],["multi-factor authentication (MFA)","autenticación multifactor","autenticação multifator"],
    ["self-service password reset (SSPR)","restablecimiento de contraseña de autoservicio","reposição de palavra-passe self-service"],
    ["guest user","usuario invitado","utilizador convidado"],["service principal","entidad de servicio","principal de serviço"],
    ["managed identity","identidad administrada","identidade gerida"],["directory","directorio","diretório"],
    ["storage account","cuenta de almacenamiento","conta de armazenamento"],["blob container","contenedor de blobs","contentor de blobs"],
    ["file share","recurso compartido de archivos","partilha de ficheiros"],["queue","cola","fila"],["table","tabla","tabela"],
    ["access tier","nivel de acceso","camada de acesso"],["lifecycle management","administración del ciclo de vida","gestão do ciclo de vida"],
    ["redundancy","redundancia","redundância"],["failover","conmutación por error","ativação pós-falha"],
    ["shared access signature (SAS)","firma de acceso compartido","assinatura de acesso partilhado"],
    ["access key","clave de acceso","chave de acesso"],["soft delete","eliminación temporal","eliminação recuperável"],
    ["snapshot","instantánea","instantâneo"],["virtual machine","máquina virtual","máquina virtual"],
    ["availability set","conjunto de disponibilidad","conjunto de disponibilidade"],["availability zone","zona de disponibilidad","zona de disponibilidade"],
    ["scale set","conjunto de escalado","conjunto de dimensionamento"],["autoscale","escalado automático","dimensionamento automático"],
    ["managed disk","disco administrado","disco gerido"],["image","imagen","imagem"],
    ["container instance","instancia de contenedor","instância de contentor"],["container app","aplicación de contenedor","aplicação de contentor"],
    ["app service plan","plan de App Service","plano de App Service"],["deployment slot","ranura de implementación","slot de implementação"],
    ["ARM template","plantilla ARM","modelo ARM"],["virtual network","red virtual","rede virtual"],
    ["subnet","subred","sub-rede"],["network security group (NSG)","grupo de seguridad de red","grupo de segurança de rede"],
    ["application security group (ASG)","grupo de seguridad de aplicaciones","grupo de segurança de aplicação"],
    ["network interface","interfaz de red","interface de rede"],["public IP address","dirección IP pública","endereço IP público"],
    ["peering","emparejamiento","emparelhamento"],["route table","tabla de rutas","tabela de rotas"],
    ["user-defined route (UDR)","ruta definida por el usuario","rota definida pelo utilizador"],
    ["service endpoint","punto de conexión de servicio","ponto final de serviço"],["private endpoint","punto de conexión privado","ponto final privado"],
    ["load balancer","equilibrador de carga","balanceador de carga"],["backend pool","grupo de back-end","conjunto de back-end"],
    ["health probe","sondeo de estado","sonda de estado"],["application gateway","puerta de enlace de aplicaciones","gateway de aplicação"],
    ["VPN gateway","puerta de enlace de VPN","gateway de VPN"],["ExpressRoute","ExpressRoute","ExpressRoute"],
    ["DNS zone","zona DNS","zona DNS"],["record set","conjunto de registros","conjunto de registos"],
    ["metric","métrica","métrica"],["log","registro","registo"],["alert rule","regla de alerta","regra de alerta"],
    ["action group","grupo de acciones","grupo de ações"],["log analytics workspace","área de trabajo de Log Analytics","área de trabalho do Log Analytics"],
    ["diagnostic setting","configuración de diagnóstico","definição de diagnóstico"],
    ["recovery services vault","almacén de Recovery Services","cofre dos Recovery Services"],
    ["backup policy","directiva de copia de seguridad","política de cópia de segurança"],
    ["restore point","punto de restauración","ponto de restauro"],["network watcher","observador de redes","observador de rede"],
    ["quota","cuota","quota"],["region","región","região"],["region pair","par de regiones","par de regiões"]
  ];
  function glossRows(filter) {
    const f = filter.trim().toLowerCase();
    const gi = lang === "pt" || lang === "br" ? 2 : 1;
    return GLOSSARY
      .filter((g) => !f || g[0].toLowerCase().includes(f) || g[gi].toLowerCase().includes(f))
      .map((g) => `<tr><td>${g[0]}</td><td>${g[gi]}</td></tr>`)
      .join("") || `<tr><td colspan="2">—</td></tr>`;
  }
  function renderNotes() {
    // The glossary and sources appendices follow whatever the bank's last
    // numbered section is (v4 ends at 9, v5 at 12), so renumber dynamically.
    const nSections = dNotes().length;
    const glossTitle = t("notes.glossary").replace(/^\d+\s*·\s*/, (nSections + 1) + " · ");
    const sourcesTitle = t("notes.sources").replace(/^\d+\s*·\s*/, (nSections + 2) + " · ");
    $("#notes-acc").innerHTML = dNotes()
      .map(
        (n, i) => `
      <div class="acc-item" id="acc-${i}">
        <button class="acc-head" data-acc="${i}"><span class="acc-title">${n.title}</span><span class="chev">›</span></button>
        <div class="acc-body">${n.body}</div>
      </div>`
      )
      .join("") + `
      <div class="acc-item" id="acc-gloss">
        <button class="acc-head" data-acc="gloss"><span class="acc-title">${glossTitle}</span><span class="chev">›</span></button>
        <div class="acc-body">
          <input type="text" id="gloss-search" class="battle-name" placeholder="${t("notes.glosssearch")}">
          <div class="tbl-wrap"><table class="gloss-table"><thead><tr><th>English</th><th>${lang === "pt" || lang === "br" ? "Português" : "Español"}</th></tr></thead><tbody id="gloss-body">${glossRows("")}</tbody></table></div>
        </div>
      </div>
      <div class="acc-item" id="acc-sources">
        <button class="acc-head" data-acc="sources"><span class="acc-title">${sourcesTitle}</span><span class="chev">›</span></button>
        <div class="acc-body note-sources">${t("notes.sourcesbody")}</div>
      </div>`;
    applyNotesSearch();
  }
  $("#notes-acc").addEventListener("click", (e) => {
    const head = e.target.closest(".acc-head");
    if (head) $("#acc-" + head.dataset.acc).classList.toggle("open");
  });
  $("#notes-acc").addEventListener("input", (e) => {
    if (e.target.id === "gloss-search") $("#gloss-body").innerHTML = glossRows(e.target.value);
  });
  // ===== Notes search =====
  const normTxt = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // ----- Notes search highlighting -----
  const HL_VARIANTS = { a: "a\u00e1\u00e0\u00e2\u00e3\u00e4", e: "e\u00e9\u00e8\u00ea\u00eb", i: "i\u00ed\u00ec\u00ee\u00ef", o: "o\u00f3\u00f2\u00f4\u00f5\u00f6", u: "u\u00fa\u00f9\u00fb\u00fc", c: "c\u00e7", n: "n\u00f1" };
  // Build an accent-insensitive, case-insensitive regex from the (normalised) query.
  function noteHlRegex(q) {
    if (!q || q.length < 2) return null;
    const pat = q.split("").map((ch) => {
      if (HL_VARIANTS[ch]) return "[" + HL_VARIANTS[ch] + "]";
      return ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("");
    try { return new RegExp(pat, "gi"); } catch { return null; }
  }
  function clearNoteHighlights() {
    document.querySelectorAll("#notes-acc mark.search-hl").forEach((m) => {
      const parent = m.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(m.textContent), m);
      parent.normalize();
    });
  }
  // Wrap every match inside an element's text nodes in <mark class="search-hl">.
  function highlightInElement(el, rx) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const p = node.parentNode;
        if (p && p.nodeName === "MARK") return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const targets = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) { rx.lastIndex = 0; if (rx.test(n.nodeValue)) targets.push(n); }
    targets.forEach((node) => {
      const text = node.nodeValue;
      const frag = document.createDocumentFragment();
      let last = 0, m; rx.lastIndex = 0;
      while ((m = rx.exec(text))) {
        if (m[0].length === 0) { rx.lastIndex++; continue; }
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const mark = document.createElement("mark");
        mark.className = "search-hl";
        mark.textContent = m[0];
        frag.appendChild(mark);
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      if (last > 0) node.parentNode.replaceChild(frag, node);
    });
  }
  function applyNotesSearch() {
    clearNoteHighlights();
    const q = normTxt(($("#notes-search") || {}).value || "").trim();
    const items = document.querySelectorAll("#notes-acc .acc-item");
    let hits = 0;
    items.forEach((it) => {
      const match = !q || normTxt(it.textContent).includes(q);
      it.style.display = match ? "" : "none";
      if (match) hits++;
      if (q && match) it.classList.add("open");
      if (!q) it.classList.remove("open");
    });
    const rx = noteHlRegex(q);
    if (rx) items.forEach((it) => {
      if (it.style.display === "none") return;
      it.querySelectorAll(".acc-head, .acc-body").forEach((part) => highlightInElement(part, rx));
    });
    let empty = $("#notes-noresults");
    if (!empty) {
      empty = document.createElement("div");
      empty.id = "notes-noresults";
      empty.className = "empty-state";
      $("#notes-acc").parentNode.appendChild(empty);
    }
    empty.innerHTML = `<svg class="ic" aria-hidden="true"><use href="#i-book"/></svg><span>${t("notes.noresults")}</span>`;
    empty.style.display = q && hits === 0 ? "flex" : "none";
  }
  if ($("#notes-search")) $("#notes-search").addEventListener("input", applyNotesSearch);
  $("#notes-print").addEventListener("click", () => {
    const cards = dFlashcards();
    const notes = dNotes();
    const items = cards.map((c) => `<div class="ps-item"><b>${c.f}:</b> ${c.b}</div>`).join("");
    // The glossary section index differs per bank (and may not exist in v5).
    const glossary = notes.find((n) => /Glossary|Glosario|Glossário/i.test(n.title || ""));
    $("#print-sheet").innerHTML = `
      <h1>${t("print.title")}</h1>
      <p class="ps-sub">${t("print.sub")}</p>
      <div class="ps-grid">${items}</div>
      ${glossary ? `<h2>${glossary.title}</h2>${glossary.body}` : ""}`;
    document.body.classList.add("printing");
    window.print();
  });

  // ===== Downloadable syllabus overview (print-to-PDF, works offline) =====
  // Original wording; the exam facts and skill weightings come from Microsoft's
  // published AZ-104 "Skills measured" outline. Authored in English only, like
  // the bank itself — every language falls back to it.
  const SYL = {
    en: {
      doc: "Syllabus overview",
      exam: "The exam",
      cover: "What the exam covers",
      models: "Services you must know cold",
      facts5: [
        "40-60 questions · 100 minutes (allow ~120 including intro and survey)",
        "Pass mark: 700 out of 1000 — a scaled score, not a raw percentage",
        "Question styles: multiple choice, multiple response, drag-and-drop ordering, hot area, build-list, and one or more case studies",
        "No prerequisites · Certification renews yearly through a free online assessment"
      ],
      cov5: [
        "Manage Azure identities and governance — 20-25%",
        "Implement and manage storage — 15-20%",
        "Deploy and manage Azure compute resources — 20-25%",
        "Implement and manage virtual networking — 15-20%",
        "Monitor and maintain Azure resources — 10-15%"
      ],
      mod5: [
        "Microsoft Entra ID (users, groups, administrative units, guest accounts, SSPR)",
        "Azure RBAC and the four core built-in roles",
        "Azure Policy, resource locks, tags, management groups and subscriptions",
        "Storage accounts, blob containers, Azure Files, access tiers and lifecycle rules",
        "Virtual machines, availability sets and zones, Virtual Machine Scale Sets",
        "Azure App Service, Azure Container Instances, Azure Container Apps",
        "Virtual networks, subnets, NSGs, ASGs, peering, user-defined routes",
        "Azure Load Balancer, Application Gateway, Azure DNS, VPN Gateway",
        "Azure Monitor, Log Analytics, alert rules and action groups, Network Watcher",
        "Azure Backup, Recovery Services vaults, Azure Site Recovery"
      ]
    }
  };

  // Extra revision sections for the printable syllabus overview. Kept in its own
  // object so the sheet stays a revision aid rather than a bare outline.
  const SYL_MORE = {
    en: {
      gpT: "Built-in roles worth memorising",
      gp: [
        "<b>Owner</b> — full access <i>including</i> the right to grant access to others",
        "<b>Contributor</b> — full management of resources, but <i>cannot</i> assign roles",
        "<b>Reader</b> — view only",
        "<b>User Access Administrator</b> — manages access only, not the resources themselves",
        "Roles are <b>additive</b> across scopes; a <b>deny assignment</b> beats any allow",
        "Azure RBAC controls the control plane; Microsoft Entra roles control the directory — they are separate"
      ],
      lcT: "Storage redundancy at a glance",
      lc: [
        "<b>LRS</b> — 3 copies in one datacentre. Cheapest, no zone or region protection",
        "<b>ZRS</b> — 3 copies across 3 availability zones in one region",
        "<b>GRS</b> — LRS in the primary plus 3 async copies in the paired region (no read access)",
        "<b>RA-GRS</b> — GRS with read access to the secondary region",
        "<b>GZRS</b> — ZRS in the primary plus async copies in the paired region",
        "<b>RA-GZRS</b> — GZRS with read access to the secondary. The most durable option"
      ],
      dimT: "Networking building blocks",
      dim: [
        "<b>NSG</b> — allow/deny rules on a subnet or NIC, evaluated lowest priority number first, with a default deny at the end",
        "<b>ASG</b> — a named group of NICs you can use as a source or destination inside NSG rules",
        "<b>Peering</b> — connects two VNets; it is <i>not</i> transitive without a hub NVA, Azure Firewall or gateway transit",
        "<b>UDR</b> — a route table entry that overrides Azure's default system routes",
        "<b>Service endpoint</b> — keeps traffic to a PaaS service on the Azure backbone (public IP kept) · <b>Private endpoint</b> — gives the PaaS service a private IP inside your VNet",
        "<b>Load Balancer</b> — layer 4 · <b>Application Gateway</b> — layer 7 with WAF, path- and host-based routing"
      ],
      vsT: "The governance stack, top down",
      vs: [
        "<b>Management group</b> → <b>subscription</b> → <b>resource group</b> → <b>resource</b>. Assignments flow downward",
        "<b>Azure Policy</b> — enforces rules on resource properties (deny, audit, append, deployIfNotExists, modify)",
        "<b>Initiative</b> — a bundle of policies assigned and reported as one",
        "<b>Locks</b> — <b>CanNotDelete</b> or <b>ReadOnly</b>; they apply to everyone, Owner included, and inherit downward",
        "<b>Tags</b> — name/value pairs for cost and ownership; they do <i>not</i> inherit to child resources by default",
        "<b>Microsoft Cost Management</b> — budgets and alerts; <b>quotas</b> are per-subscription, per-region limits you raise by support request"
      ],
      numT: "Numbers worth memorising",
      num: [
        "Pass mark: <b>700/1000</b> · 40-60 questions · 100 minutes",
        "<b>99.99%</b> VM SLA across availability zones · <b>99.95%</b> in an availability set · <b>99.9%</b> single VM with premium SSD",
        "Availability set: up to <b>3 fault domains</b> and <b>20 update domains</b>",
        "A resource group belongs to exactly <b>1</b> subscription; a resource lives in exactly <b>1</b> resource group",
        "Storage account name: <b>3-24</b> characters, lowercase letters and numbers only, globally unique",
        "Blob access tiers: <b>Hot, Cool, Cold, Archive</b> — archive rehydration takes hours",
        "Soft delete retention: <b>1-365</b> days · NSG rule priority: <b>100-4096</b>, lowest wins",
        "Azure reserves <b>5</b> IP addresses in every subnet, so a /24 gives you 251 usable"
      ],
      cmpT: "Confusable pairs — the deciding detail",
      cmp: [
        "<b>Availability set</b> = fault/update domains inside one datacentre · <b>Availability zone</b> = physically separate datacentres in a region",
        "<b>Azure Backup</b> = restore data and VMs · <b>Azure Site Recovery</b> = fail an entire workload over to another region",
        "<b>NSG</b> = allow/deny traffic · <b>Azure Firewall</b> = managed, stateful firewall with FQDN and threat filtering",
        "<b>Service endpoint</b> = public IP, backbone routing · <b>Private endpoint</b> = private IP in your VNet",
        "<b>Azure Policy</b> = what a resource may look like · <b>RBAC</b> = who may act on it",
        "<b>Move</b> a resource = change its resource group or subscription · <b>Redeploy</b> = recreate it elsewhere; region cannot be changed by moving",
        "<b>Vertical scaling</b> = resize the VM (needs a restart) · <b>Horizontal scaling</b> = add instances via a scale set",
        "<b>Blob soft delete</b> = recover deleted blobs · <b>Snapshot</b> = a point-in-time read-only copy you create yourself"
      ]
    }
  };

  $("#syllabus-dl") && $("#syllabus-dl").addEventListener("click", () => {
    const L = SYL[lang] || SYL.en;
    const facts = L.facts5;
    const cov = L.cov5;
    const li = (a) => a.map((x) => `<li>${x}</li>`).join("");
    const M = SYL_MORE[lang] || SYL_MORE.en;
    // A full revision sheet rather than a bare outline: the syllabus, then the
    // lists worth memorising, then the pairs that decide most wrong answers.
    $("#print-sheet").innerHTML = `
      <h1>AZ-104 Microsoft Azure Administrator — ${L.doc}</h1>
      <h2>${L.exam}</h2><ul>${li(facts)}</ul>
      <h2>${L.cover}</h2><ul>${li(cov)}</ul>
      <h2>${L.models}</h2><ul>${li(L.mod5)}</ul>
      <h2>${M.gpT}</h2><ul>${li(M.gp)}</ul>
      <h2>${M.lcT}</h2><ul>${li(M.lc)}</ul>
      <h2>${M.dimT}</h2><ul>${li(M.dim)}</ul>
      <h2>${M.vsT}</h2><ul>${li(M.vs)}</ul>
      <h2>${M.numT}</h2><ul>${li(M.num)}</ul>
      <h2>${M.cmpT}</h2><ul>${li(M.cmp)}</ul>`;
    document.body.classList.add("printing");
    window.print();
  });
  window.addEventListener("afterprint", () => document.body.classList.remove("printing"));

  // ===== Downloadable user guide =====
  // guide.js is fetched only when this is tapped, so the four translations cost
  // nothing at boot. Once fetched the service worker caches it like any other
  // file, so it opens offline from then on.
  $("#guide-dl") && $("#guide-dl").addEventListener("click", async () => {
    const btn = $("#guide-dl");
    btn.disabled = true;
    if (typeof APP_GUIDE === "undefined") await loadDataFile("guide.js");
    btn.disabled = false;
    if (typeof APP_GUIDE === "undefined") { toast(t("ask.none")); return; }
    const G = APP_GUIDE[lang] || APP_GUIDE.en;
    const li = (a) => a.map((x) => `<li>${escapeHtml(x)}</li>`).join("");
    const par = (a) => a.map((x) => `<p>${escapeHtml(x)}</p>`).join("");
    $("#print-sheet").innerHTML =
      `<h1>${escapeHtml(G.title)}</h1>
       <p class="ps-sub">${escapeHtml(G.sub)} · ${APP_VERSION}</p>` +
      G.sections.map((s) =>
        `<h2>${escapeHtml(s.h)}</h2>` +
        (s.p ? par(s.p) : "") +
        (s.ul ? `<ul>${li(s.ul)}</ul>` : "") +
        (s.p2 ? par(s.p2) : "")
      ).join("");
    document.body.classList.add("printing");
    window.print();
  });

  // ===== Flashcards (spaced repetition) =====
  // Leitner boxes: a correct recall moves the card up a box; each box waits longer.
  const SRS_DAYS = [0, 1, 3, 7, 14, 30];
  let flashMode = "due"; // "due" | "all"
  let flashDeck = [];    // array of card indices
  let flashIdx = 0;

  function dueIndices() {
    const now = Date.now();
    return dFlashcards().map((_, i) => i).filter((i) => !progress.srs[i] || progress.srs[i].due <= now);
  }

  function rebuildFlashDeck() {
    flashDeck = shuffle(flashMode === "due" ? dueIndices() : dFlashcards().map((_, i) => i));
    flashIdx = 0;
    renderFlash();
  }

  function renderFlash() {
    const cards = dFlashcards();
    $("#flash-mode-all").classList.toggle("active", flashMode === "all");
    $("#flash-mode-learning").classList.toggle("active", flashMode === "due");
    $("#flash-known-count").textContent = tf("flash.duecount", { n: dueIndices().length });

    const empty = flashDeck.length === 0;
    $("#flash-empty").style.display = empty ? "block" : "none";
    $("#flash-empty").textContent = t("flash.empty");
    $("#flash-stage").style.display = empty ? "none" : "block";
    if (empty) return;
    if (flashIdx >= flashDeck.length) flashIdx = 0;

    const c = cards[flashDeck[flashIdx]];
    $("#flash-card").classList.remove("flipped");
    // Small delay so the back face content changes after the flip-back starts.
    setTimeout(() => {
      $("#flash-term").textContent = c.f;
      $("#flash-def").textContent = c.b;
    }, 120);
    $("#flash-count").textContent = tf("flash.card", { a: flashIdx + 1, b: flashDeck.length });
  }

  function srsAnswer(good) {
    if (!flashDeck.length) return;
    if (good) SFX.tick();
    const i = flashDeck[flashIdx];
    const cur = progress.srs[i] || { box: 0, due: 0 };
    if (good) {
      const box = Math.min(cur.box + 1, SRS_DAYS.length - 1);
      progress.srs[i] = { box, due: Date.now() + SRS_DAYS[box] * 86400000 };
    } else {
      progress.srs[i] = { box: 0, due: Date.now() };
    }
    saveProgress(progress);
    checkAchievements();
    if (flashMode === "due") {
      const [card] = flashDeck.splice(flashIdx, 1);
      if (!good) flashDeck.push(card); // retry later this session
      if (!flashDeck.length) { renderFlash(); return; }
      flashIdx = flashIdx % flashDeck.length;
    } else {
      flashIdx = (flashIdx + 1) % flashDeck.length;
    }
    renderFlash();
  }

  function speakCard() {
    if (!("speechSynthesis" in window) || !flashDeck.length) return;
    const c = dFlashcards()[flashDeck[flashIdx]];
    const u = new SpeechSynthesisUtterance(c.f + ". " + c.b);
    u.lang = lang === "es" ? "es-ES" : lang === "pt" || lang === "br" ? "pt-BR" : "en-US";
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  }

  $("#flash-card").addEventListener("click", () => $("#flash-card").classList.toggle("flipped"));
  $("#flash-next").addEventListener("click", () => { if (flashDeck.length) { flashIdx = (flashIdx + 1) % flashDeck.length; renderFlash(); } });
  $("#flash-prev").addEventListener("click", () => { if (flashDeck.length) { flashIdx = (flashIdx - 1 + flashDeck.length) % flashDeck.length; renderFlash(); } });
  $("#flash-shuffle").addEventListener("click", rebuildFlashDeck);
  $("#flash-knew").addEventListener("click", () => srsAnswer(true));
  $("#flash-study").addEventListener("click", () => srsAnswer(false));
  $("#flash-listen").addEventListener("click", speakCard);
  if (!("speechSynthesis" in window)) $("#flash-listen").style.display = "none";
  $("#flash-mode-all").addEventListener("click", () => { flashMode = "all"; rebuildFlashDeck(); });
  $("#flash-mode-learning").addEventListener("click", () => { flashMode = "due"; rebuildFlashDeck(); });

  // ===== Practice mode =====
  function renderTopicList() {
    const topics = dTopics();
    const bank = dQuestions();
    const counts = {};
    bank.forEach((q) => { counts[q.t] = (counts[q.t] || 0) + 1; });
    const nDue = missedIds().length;
    const nAll = missedTotal();
    const mistakesLabel = nDue
      ? tf("practice.qcount", { n: nDue })
      : nAll
        ? tf("practice.scheduled", { n: nAll })
        : t("practice.nomistakes");
    const mistakesBtn = `<button class="topic-btn mistakes" data-topic="__mistakes" ${nDue ? "" : "disabled"}>
        <span><b>${t("practice.mistakes")}</b></span>
        <span class="cnt">${mistakesLabel}</span>
      </button>`;
    const buttons = Object.keys(topics)
      .map((k) => `<button class="topic-btn" data-topic="${k}"><span>${topics[k]}</span><span class="cnt">${tf("practice.qcount", { n: counts[k] || 0 })}</span></button>`)
      .join("");
    const focusBtn = `<button class="topic-btn focus" data-topic="__focus"><span><b>${t("practice.focus")}</b></span><span class="cnt">${tf("practice.qcount", { n: 10 })}</span></button>`;
    const nBm = bookmarkedIds().length;
    const bookmarksBtn = `<button class="topic-btn bookmarks" data-topic="__bookmarks" ${nBm ? "" : "disabled"}>
        <span><svg class="ic btn-ic" aria-hidden="true"><use href="#i-star"/></svg><b>${t("practice.bookmarks")}</b></span>
        <span class="cnt">${nBm ? tf("practice.qcount", { n: nBm }) : t("practice.nobookmarks")}</span>
      </button>`;
    $("#topic-list").innerHTML =
      mistakesBtn + bookmarksBtn + focusBtn +
      `<button class="topic-btn" data-topic="all"><span><b>${t("practice.mixed")}</b></span><span class="cnt">${tf("practice.qcount", { n: bank.length })}</span></button>` +
      buttons;
    renderPracticeRail();
  }
  $("#topic-list").addEventListener("click", (e) => {
    const btn = e.target.closest(".topic-btn");
    if (btn && !btn.disabled) startPractice(btn.dataset.topic);
  });

  // The topic (key) the user is weakest on, among topics with enough attempts
  // to be meaningful (>=3). Drives the practice rail's recommendation.
  function weakestTopicKey() {
    const stats = progress.topicStats || {};
    let worst = null, worstRate = 2;
    Object.keys(stats).forEach((tp) => {
      const st = stats[tp];
      if (!st || st.n < 3) return;
      const rate = st.ok / st.n;
      if (rate < worstRate) { worstRate = rate; worst = tp; }
    });
    return worst;
  }

  // Readiness rail beside the Practice setup card (desktop). Turns otherwise
  // empty space into a live snapshot + a concrete next-step recommendation.
  function renderPracticeRail() {
    const rail = $("#practice-rail");
    if (!rail) return;
    const answered = progress.answered || 0;
    const acc = answered ? Math.round((100 * progress.correct) / answered) + "%" : "—";
    const pending = missedIds().length;
    const weak = weakestTopicKey();
    let rec;
    if (pending) rec = tf("setup.pcr.recmistakes", { n: pending });
    else if (weak) rec = tf("setup.pcr.recfocus", { t: dTopics()[weak] || weak });
    else rec = t("setup.pcr.recstart");
    rail.innerHTML = `
      <div class="sr-title"><svg class="ic" aria-hidden="true"><use href="#i-pencil"/></svg>${t("setup.pcr.title")}</div>
      <div class="sr-stat"><span class="sr-lbl">${t("prac.rail.accuracy")}</span><span class="sr-val${answered ? "" : " muted"}">${acc}</span></div>
      <div class="sr-stat"><span class="sr-lbl">${t("setup.pcr.answered")}</span><span class="sr-val">${answered}</span></div>
      <div class="sr-rec"><svg class="ic" aria-hidden="true"><use href="#i-bolt"/></svg><span>${rec}</span></div>`;
  }

  // Readiness rail beside the Exam setup card (desktop): best score, pass
  // record, and a difficulty recommendation matched to the user's history.
  function renderExamRail() {
    const rail = $("#exam-rail");
    if (!rail) return;
    const exams = progress.exams || [];
    const taken = exams.length;
    const best = taken ? Math.max(...exams.map((x) => x.score)) : null;
    const passed = exams.filter((x) => x.score >= PASS_MARK).length;
    let rec;
    if (!taken) rec = t("setup.exr.recnew");
    else if (best < PASS_MARK) rec = t("setup.exr.reclow");
    else if (best >= 34) rec = t("setup.exr.recready");
    else rec = t("setup.exr.recpass");
    const bestVal = taken ? best + "/" + EXAM_QUESTIONS : t("setup.exr.none");
    const passedVal = taken ? passed + "/" + taken : "—";
    rail.innerHTML = `
      <div class="sr-title"><svg class="ic" aria-hidden="true"><use href="#i-target"/></svg>${t("setup.exr.title")}</div>
      <div class="sr-stat"><span class="sr-lbl">${t("setup.exr.best")}</span><span class="sr-val${taken ? "" : " muted"}">${bestVal}</span></div>
      <div class="sr-stat"><span class="sr-lbl">${t("setup.exr.passed")}</span><span class="sr-val${taken ? "" : " muted"}">${passedVal}</span></div>
      <div class="sr-rec"><svg class="ic" aria-hidden="true"><use href="#i-bolt"/></svg><span>${rec}</span></div>`;
    // The Simulation Exams are V5-only practice papers; list each available
    // paper (with its question count) only when at least one exists.
    const simCard = $("#sim-card");
    if (simCard) {
      const papers = dSimExams();
      simCard.style.display = papers.length ? "" : "none";
      const list = $("#sim-list");
      if (list) {
        list.innerHTML = papers.map((p) => `
          <button class="sim-row sim-start${p.hard ? " is-hard" : ""}" data-sim-id="${p.id}" title="${t("exam.sim.start")}">
            <b>${tf("exam.sim.papern", { n: p.num })}</b>
            <span class="sim-row-meta">
              <span class="sim-row-count">${tf("exam.sim.qn", { n: p.q.length })}</span>
              ${p.hard ? `<span class="sim-hard">${t("exam.sim.hard")}</span>` : ""}
            </span>
          </button>`).join("");
      }
    }
  }

  let practice = null;

  // Weighted sample: topics where the user's error rate is higher get more questions.
  function focusIds(bank) {
    const topics = Object.keys(dTopics());
    const weights = topics.map((tp) => {
      const st = progress.topicStats[tp];
      return st && st.n > 0 ? (st.n - st.ok + 1) / (st.n + 2) : 0.5;
    });
    const totalW = weights.reduce((a, b) => a + b, 0);
    const byTopic = {};
    topics.forEach((tp) => { byTopic[tp] = []; });
    bank.forEach((q, i) => byTopic[q.t].push(i));
    const picked = new Set();
    let guard = 0;
    while (picked.size < Math.min(10, bank.length) && guard++ < 500) {
      let r = Math.random() * totalW;
      let tp = topics[topics.length - 1];
      for (let i = 0; i < topics.length; i++) { r -= weights[i]; if (r <= 0) { tp = topics[i]; break; } }
      const pool = byTopic[tp].filter((i) => !picked.has(i));
      if (pool.length) picked.add(pool[Math.floor(Math.random() * pool.length)]);
    }
    return [...picked];
  }

  function startPractice(topic) {
    const bank = dQuestions();
    let ids;
    if (topic === "__mistakes") ids = missedIds();
    else if (topic === "__bookmarks") ids = bookmarkedIds();
    else if (topic === "__focus") ids = focusIds(bank);
    else if (topic === "all") ids = bank.map((_, i) => i);
    else ids = bank.map((q, i) => (q.t === topic ? i : -1)).filter((i) => i >= 0);
    if (!ids.length) { exitPractice(); return; }
    const picked = shuffle(ids).slice(0, Math.min(10, ids.length));
    practice = {
      topic,
      questions: picked.map((id) => shuffledQuestion(bank[id], id)),
      idx: 0,
      correct: 0,
      answered: false
    };
    $("#practice-setup").style.display = "none";
    $("#practice-quiz").style.display = "block";
    renderPracticeQuestion();
  }

  function renderPracticeQuestion() {
    const p = practice;
    const q = p.questions[p.idx];
    p.answered = false;
    p.qShownAt = Date.now();
    $("#practice-quiz").innerHTML = `
      <div class="card practice-card">
        <div class="practice-main">
          <div class="q-header">
            <span class="q-progress">${tf("practice.progress", { a: p.idx + 1, b: p.questions.length, c: p.correct })}</span>
            <button class="btn secondary" id="practice-exit">${t("practice.exit")}</button>
          </div>
          <div class="progress-bar"><div style="width:${(100 * p.idx) / p.questions.length}%"></div></div>
          <span class="q-topic">${dTopics()[q.t]}</span>${missBadge(q.id)}${starBtn(q.id)}
          <div class="q-text">${escapeHtml(q.q)}</div>
          <div class="opts" id="practice-opts">
            ${q.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="letter">${"ABCD"[i]}</span><span>${escapeHtml(o)}</span></button>`).join("")}
          </div>
          <div id="practice-hint-row"></div>
          <div id="practice-explain" aria-live="polite"></div>
          <div class="q-actions">
            <span></span>
            <button class="btn" id="practice-next" disabled>${p.idx + 1 === p.questions.length ? t("practice.finish") : t("practice.next")}</button>
          </div>
        </div>
        <aside class="practice-rail">
          <div class="rail-head"><span>${t("prac.rail.session")}</span></div>
          <div class="prac-acc-hero"><div class="pah-num" id="prac-acc">—</div><div class="pah-lbl">${t("prac.rail.accuracy")}</div></div>
          <div class="prac-stats">
            <div class="prac-stat"><span class="ps-lbl">${t("prac.rail.score")}</span><span class="ps-val" id="prac-score">0/0</span></div>
            <div class="prac-stat"><span class="ps-lbl">${t("prac.rail.streak")}</span><span class="ps-val" id="prac-streak">0</span></div>
            <div class="prac-stat"><span class="ps-lbl">${t("prac.rail.best")}</span><span class="ps-val" id="prac-best">0</span></div>
          </div>
        </aside>
      </div>`;

    updatePracticeRail();
    $("#practice-exit").addEventListener("click", exitPractice);
    $("#practice-next").addEventListener("click", nextPractice);
    if ((progress.inv.hint || 0) > 0) {
      $("#practice-hint-row").innerHTML = `<button class="pu-use" id="practice-hint">${puIcon("hint")} ${t("pu.use.hint")} (x${progress.inv.hint})</button>`;
      $("#practice-hint").addEventListener("click", () => {
        if (practice.answered || (progress.inv.hint || 0) <= 0) return;
        progress.inv.hint--;
        saveProgress(progress);
        const wrong = q.o.map((_, i) => i).filter((i) => i !== q.a);
        shuffle(wrong).slice(0, 2).forEach((i) => {
          const b = document.querySelector(`#practice-opts .opt[data-i="${i}"]`);
          if (b) { b.classList.add("eliminated"); b.disabled = true; }
        });
        $("#practice-hint-row").innerHTML = "";
      });
    }
    $("#practice-opts").addEventListener("click", (e) => {
      const btn = e.target.closest(".opt");
      if (!btn || btn.disabled || practice.answered) return;
      answerPractice(parseInt(btn.dataset.i, 10));
    });
  }

  function answerPractice(choice) {
    const p = practice;
    const q = p.questions[p.idx];
    p.answered = true;
    const ok = choice === q.a;
    // Anti-farm: an answer given too fast to have read the question earns no
    // XP/coins and breaks the combo, so random rapid-fire tapping can't farm
    // rewards. Genuine fast answers (>1.2s) are unaffected.
    const tooFast = (Date.now() - (p.qShownAt || 0)) < FAST_ANSWER_MS;
    if (ok) p.correct++;
    progress.answered++;
    if (ok) progress.correct++;
    if (p.topic === "__mistakes") { const dx = dayx(); dx.mist = (dx.mist || 0) + 1; }
    p.combo = (ok && !tooFast) ? (p.combo || 0) + 1 : 0;
    p.bestCombo = Math.max(p.bestCombo || 0, p.combo);
    const mult = comboMult(p.combo);
    recordAnswer(q.id, q.t, ok, mult, !tooFast);
    if (tooFast) nudgeTooFast();
    if (ok) SFX.correct(); else SFX.wrong();
    checkAchievements();

    document.querySelectorAll("#practice-opts .opt").forEach((btn) => {
      const i = parseInt(btn.dataset.i, 10);
      btn.disabled = true;
      if (i === q.a) btn.classList.add("correct");
      else if (i === choice) btn.classList.add("wrong");
    });
    const contrast = ok ? "" : `
        <div class="contrast">
          <div class="ra bad">✘ ${"ABCD"[choice]}: ${escapeHtml(q.o[choice])}</div>
          <div class="ra good">✔ ${"ABCD"[q.a]}: ${escapeHtml(q.o[q.a])}</div>
        </div>`;
    const comboTag = (ok && mult > 1) ? ` <span class="combo-tag">🔥 x${mult} ${t("combo.label")}</span>` : "";
    $("#practice-explain").innerHTML = `
      <div class="explain ${ok ? "ok" : ""}">
        <b>${ok ? t("practice.correct") + comboTag : tf("practice.wrong", { x: "ABCD"[q.a] })}</b>
        ${contrast}
        ${escapeHtml(q.e)}
      </div>` + (ok
        ? `<div class="review-actions"><button class="guess-link" id="practice-guess">${t("practice.guessed")}</button><button class="report-link" data-rq="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-flag"/></svg>${t("report.q")}</button></div>`
        : `<div class="review-actions"><button class="study-link" data-t="${q.t}" data-q="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-book"/></svg>${t("notes.study")}</button><button class="report-link" data-rq="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-flag"/></svg>${t("report.q")}</button></div>`);
    if (ok) {
      $("#practice-guess").addEventListener("click", (ev) => {
        markMissed(q.id);
        saveProgress(progress);
        ev.target.textContent = t("practice.guessedok");
        ev.target.disabled = true;
      });
    }
    $("#practice-next").disabled = false;
    updatePracticeRail();
  }

  // Live "this session" stats for the desktop practice rail. Called on every
  // new question (shows the running total) and again after each answer.
  function updatePracticeRail() {
    const p = practice;
    if (!p) return;
    const attempted = p.idx + (p.answered ? 1 : 0);
    const acc = attempted ? Math.round((100 * p.correct) / attempted) : null;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    set("prac-acc", acc === null ? "—" : acc + "%");
    set("prac-score", p.correct + "/" + attempted);
    const combo = p.combo || 0;
    set("prac-streak", combo >= 2 ? "🔥 " + combo : String(combo));
    set("prac-best", p.bestCombo || 0);
  }

  function nextPractice() {
    const p = practice;
    if (p.idx + 1 === p.questions.length) {
      const pct = Math.round((100 * p.correct) / p.questions.length);
      if (p.questions.length >= 10 && p.correct >= 8) { dayx().r80 = true; saveProgress(progress); }
      const msg = pct >= 80 ? t("practice.msg.high") : pct >= 65 ? t("practice.msg.mid") : t("practice.msg.low");
      $("#practice-quiz").innerHTML = `
        <div class="card result-hero">
          <h2>${t("practice.done")}</h2>
          <div class="big ${pct >= 65 ? "pass" : "fail"}">${p.correct}/${p.questions.length}</div>
          <p class="sub">${pct}% — ${msg}</p>
          <div class="q-actions" style="justify-content:center">
            <button class="btn secondary" id="practice-back">${t("practice.choose")}</button>
            <button class="btn" id="practice-again">${t("practice.again")}</button>
          </div>
        </div>`;
      $("#practice-back").addEventListener("click", exitPractice);
      $("#practice-again").addEventListener("click", () => startPractice(p.topic));
    } else {
      p.idx++;
      renderPracticeQuestion();
    }
  }

  function exitPractice() {
    practice = null;
    $("#practice-quiz").style.display = "none";
    $("#practice-setup").style.display = "block";
    renderTopicList();
  }

  // ===== Exam simulator =====
  let exam = null;
  let lastReview = null; // snapshot of the finished exam for the review popup
  const EXAM_KEY = "az104-exam";
  const EXAM_TIME = { easy: 120 * 60, standard: 100 * 60, hard: 80 * 60, focus: 100 * 60 };
  const DIFF_ICON = { easy: '<span class="dlvl g"></span>', standard: '<span class="dlvl y"></span>', hard: '<span class="dlvl r"></span>', focus: '<span class="dlvl p"></span>', untimed: '<span class="dlvl b"></span>' };
  let examDiff = "standard";

  // Heuristic difficulty per question.
  // 1 = definition / straight recall ("what does this service do")
  // 2 = identification ("which resource do you create for X")
  // 3 = scenario, ordering or trap wording ("you must minimise cost ...")
  function qDiffOf(q) {
    const text = q.q;
    if (/You (must|need|have|are|want)|Your company|An? (company|organization|team|administrator)|After |Before /.test(text)) return 3;
    if (/MINIMIZE|MINIMISE|LEAST|BEST|MOST|NOT|FIRST|Which two|What should you do/i.test(text)) return 3;
    if (/\. .+\?$/.test(text)) return 3; // narrative sentence before the question
    if (/^(What is|What does|Which of the following is|How many|What type)/.test(text) && text.length < 90) return 1;
    if (text.length < 75) return 1;
    return 2;
  }
  // Ratings are memoized on first use: the bank is a few hundred items and
  // every difficulty-filtered exam would otherwise re-run the regexes.
  let QDIFF = null;

  function examPool(diff) {
    const bank = dQuestions();
    if (!QDIFF || QDIFF.length !== bank.length) QDIFF = bank.map(qDiffOf);
    const diffAt = (i) => QDIFF[i];
    const all = bank.map((_, i) => i);
    // easy = recall + identification · hard = identification + scenario (never
    // pure recall) · standard = the whole bank.
    let pool;
    if (diff === "easy") pool = all.filter((i) => diffAt(i) <= 2);
    else if (diff === "hard") pool = all.filter((i) => diffAt(i) >= 2);
    else if (diff === "focus") {
      // Weak-area exam: rank the whole bank by personal evidence — questions
      // answered wrong before come first, then questions from the user's
      // weakest topics, with jitter so consecutive focus exams still vary.
      const stats = progress.topicStats || {};
      const errRate = {};
      Object.keys(stats).forEach((tp) => {
        const st = stats[tp];
        if (st && st.n >= 3) errRate[tp] = (st.n - st.ok) / st.n;
      });
      const score = (i) => {
        const qs = (progress.qstats || {})[i];
        const wrong = qs ? qs.wrong || 0 : 0;
        return wrong * 10 + (errRate[bank[i].t] || 0.3) * 5 + Math.random() * 2;
      };
      return all.map((i) => [score(i), i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
    }
    else pool = all;
    // A narrow band may not hold enough items to fill a 50-question paper —
    // fall back to the whole bank so a session can always start.
    if (pool.length < EXAM_QUESTIONS) pool = all;
    // Put questions NOT seen in the last couple of exams first, so consecutive
    // exams feel fresh instead of recycling the same items.
    const recent = new Set(progress.recentExamQ || []);
    const fresh = shuffle(pool.filter((i) => !recent.has(i)));
    const seen = shuffle(pool.filter((i) => recent.has(i)));
    return fresh.concat(seen);
  }

  // Simulated exams mirror the published AZ-104 skills-measured weightings,
  // scaled to the app's fixed 50-question paper:
  //   Manage Azure identities and governance ... 12  (20-25%)
  //   Implement and manage storage .............. 9  (15-20%)
  //   Deploy and manage compute resources ...... 12  (20-25%)
  //   Implement and manage virtual networking .. 10  (15-20%)
  //   Monitor and maintain Azure resources ...... 7  (10-15%)   = 50
  // Every quota sits inside its published band, so a paper always feels like
  // the real one rather than whichever topic happens to have the most items.
  const AZ_EXAM_QUOTA = { identity: 12, storage: 9, compute: 12, network: 10, monitor: 7 };

  // Portal-vs-CLI-vs-PowerShell wording is spread deliberately: an exam that
  // drew only portal questions would train the wrong reflex. This is a soft
  // ceiling — the fill loop below tops the paper up regardless.
  const TOOL_CAP = Math.ceil(EXAM_QUESTIONS * 0.35);
  const isToolQ = (q) => /\baz \w+|Azure CLI|PowerShell|New-Az|Set-Az|Get-Az|ARM template|Bicep|az deployment/i.test(q.q + " " + q.o.join(" "));

  function blueprintPick(ids, bank) {
    const left = { ...AZ_EXAM_QUOTA };
    const picked = [];
    const rest = [];
    let tools = 0;
    for (const id of ids) {
      const tp = bank[id].t;
      if (!(left[tp] > 0)) { rest.push(id); continue; }
      if (isToolQ(bank[id])) {
        if (tools >= TOOL_CAP) { rest.push(id); continue; }
        tools++;
      }
      left[tp]--;
      picked.push(id);
    }
    // Fill any shortfall (a topic ran dry) from the remaining pool.
    while (picked.length < EXAM_QUESTIONS && rest.length) picked.push(rest.shift());
    return shuffle(picked.slice(0, EXAM_QUESTIONS));
  }

  function saveExamState() {
    if (!exam || exam.src === "sim") return; // the simulation exam is not resumable
    localStorage.setItem(EXAM_KEY, JSON.stringify({
      diff: exam.diff || "standard",
      qs: exam.questions.map((q) => ({ id: q.id, ord: q.ord })),
      answers: exam.answers,
      qTimes: exam.qTimes,
      flags: [...exam.flags],
      idx: exam.idx,
      secondsLeft: exam.secondsLeft
    }));
  }

  function questionFromOrd(bankQ, id, ord) {
    return { id, ord, t: bankQ.t, q: bankQ.q, o: ord.map((i) => bankQ.o[i]), a: ord.indexOf(bankQ.a), e: bankQ.e };
  }

  function renderExamResume() {
    renderExamRail();
    const box = $("#exam-resume");
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(EXAM_KEY)); } catch { saved = null; }
    if (!saved || !Array.isArray(saved.qs) || !saved.qs.length) {
      box.style.display = "none";
      box.innerHTML = "";
      return;
    }
    const n = saved.answers.filter((a) => a !== null).length;
    box.style.display = "block";
    box.innerHTML = `
      <div class="challenge-banner resume-banner"><svg class="ic" aria-hidden="true"><use href="#i-timer"/></svg><div>${tf("exam.resume", { n, m: formatTime(saved.secondsLeft) })}
        <div class="q-actions" style="margin-top:10px; justify-content:flex-start">
          <button class="btn" id="exam-resume-btn">${t("exam.resumebtn")}</button>
          <button class="btn secondary" id="exam-discard-btn">${t("exam.discard")}</button>
        </div>
      </div></div>`;
    $("#exam-resume-btn").addEventListener("click", () => resumeExam(saved));
    $("#exam-discard-btn").addEventListener("click", () => { localStorage.removeItem(EXAM_KEY); renderExamResume(); });
  }

  function resumeExam(saved) {
    const bank = dQuestions();
    exam = {
      diff: saved.diff || "standard",
      untimed: saved.diff === "untimed",
      questions: saved.qs.map(({ id, ord }) => questionFromOrd(bank[id], id, ord)),
      answers: saved.answers,
      qTimes: saved.qTimes || new Array(saved.qs.length).fill(0),
      flags: new Set(saved.flags || []),
      idx: Math.min(saved.idx || 0, saved.qs.length - 1),
      secondsLeft: saved.diff === "untimed" ? (saved.secondsLeft || 0) : Math.max(1, saved.secondsLeft),
      budget: EXAM_TIME[saved.diff] || EXAM_SECONDS,
      timer: null
    };
    $("#exam-setup").style.display = "none";
    $("#exam-result").style.display = "none";
    $("#exam-quiz").style.display = "block";
    exam.timer = setInterval(tickExam, 1000);
    renderExamQuestion();
  }

  function startExam() {
    const bank = dQuestions();
    const ids = examDiff !== "focus"
      ? blueprintPick(examPool(examDiff), bank)
      : examPool(examDiff).slice(0, EXAM_QUESTIONS);
    // Remember what this exam served so the next one avoids repeating it
    // (rolling window of ~2 exams' worth of questions).
    progress.recentExamQ = ids.concat((progress.recentExamQ || []).filter((i) => !ids.includes(i))).slice(0, 80);
    saveProgress(progress);
    const untimed = examDiff === "untimed";
    exam = {
      diff: examDiff,
      untimed,
      questions: ids.map((id) => shuffledQuestion(bank[id], id)),
      answers: new Array(ids.length).fill(null),
      qTimes: new Array(ids.length).fill(0),
      flags: new Set(),
      idx: 0,
      // Untimed exams count elapsed seconds UP from 0; timed exams count down.
      secondsLeft: untimed ? 0 : (EXAM_TIME[examDiff] || EXAM_SECONDS),
      budget: EXAM_TIME[examDiff] || EXAM_SECONDS,
      timer: null
    };
    $("#exam-setup").style.display = "none";
    $("#exam-result").style.display = "none";
    $("#exam-quiz").style.display = "block";
    exam.timer = setInterval(tickExam, 1000);
    renderExamQuestion();
  }

  // The Simulation Exam is a distinct, self-contained practice paper (V5 only):
  // it runs the full quiz UI but does NOT touch XP, coins, history, achievements
  // or bookmarks — it is purely a timed rehearsal with a full review at the end.
  function startSimExam(paperId) {
    const papers = dSimExams();
    const paper = papers.find((p) => p.id === paperId) || papers[0];
    const bank = paper && paper.q;
    if (!bank || !bank.length) return;
    const order = shuffle(bank.map((_, i) => i));
    const budget = order.length * 90; // ~90s per question, mirroring exam pacing
    exam = {
      diff: "sim",
      src: "sim",
      untimed: false,
      questions: order.map((id) => shuffledQuestion(bank[id], id)),
      answers: new Array(order.length).fill(null),
      qTimes: new Array(order.length).fill(0),
      flags: new Set(),
      idx: 0,
      budget,
      secondsLeft: budget,
      timer: null
    };
    $("#exam-setup").style.display = "none";
    $("#exam-result").style.display = "none";
    $("#exam-quiz").style.display = "block";
    exam.timer = setInterval(tickExam, 1000);
    renderExamQuestion();
  }

  function abandonExam() {
    if (!exam) return;
    clearInterval(exam.timer);
    exam = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    localStorage.removeItem(EXAM_KEY);
    renderExamResume();
    $("#exam-quiz").style.display = "none";
    $("#exam-result").style.display = "none";
    $("#exam-setup").style.display = "block";
  }

  function tickExam() {
    if (!exam) return;
    // Untimed exams count elapsed time up and never run out; timed ones count down.
    if (exam.untimed) {
      exam.secondsLeft++;
      if (exam.qTimes) exam.qTimes[exam.idx]++;
      if (exam.secondsLeft % 5 === 0) saveExamState();
      const el = $("#exam-timer");
      if (el) el.textContent = "⏱ " + formatTime(exam.secondsLeft);
      return;
    }
    exam.secondsLeft--;
    if (exam.qTimes) exam.qTimes[exam.idx]++;
    if (exam.secondsLeft % 5 === 0) saveExamState();
    const el = $("#exam-timer");
    if (el) {
      el.textContent = formatTime(exam.secondsLeft);
      el.classList.toggle("low", exam.secondsLeft <= 300);
    }
    if (exam.secondsLeft <= 0) finishExam(true);
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const ss = s % 60;
    return m + ":" + String(ss).padStart(2, "0");
  }

  const FS_SUPPORTED = !!document.documentElement.requestFullscreen;
  function fsBtnHtml() {
    if (!FS_SUPPORTED) return "";
    const on = !!document.fullscreenElement;
    return `<button class="fs-btn" id="exam-fs" title="${on ? t("exam.fsexit") : t("exam.fs")}" aria-label="${on ? t("exam.fsexit") : t("exam.fs")}">${on ? "🗗" : "⛶"}</button>`;
  }
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }
  document.addEventListener("fullscreenchange", () => {
    if (exam && $("#exam-fs")) renderExamQuestion();
  });

  function paceHtml() {
    if (exam.untimed) return ""; // no time budget, so no pace guidance
    const totalT = exam.budget || EXAM_TIME[exam.diff] || EXAM_SECONDS;
    const perQ = totalT / exam.questions.length;
    const expected = (totalT - exam.secondsLeft) / perQ;
    const answered = exam.answers.filter((a) => a !== null).length;
    if (answered - expected >= 2) return `<div class="pace ahead">${t("exam.pace.ahead")}</div>`;
    if (expected - answered >= 2) return `<div class="pace behind">${tf("exam.pace.behind", { m: Math.max(1, Math.round(((expected - answered) * perQ) / 60)) })}</div>`;
    return `<div class="pace on">${t("exam.pace.on")}</div>`;
  }

  // Selecting an option schedules an advance 250ms later. If the learner taps
  // Back, Next, Finish or a question in the map inside that window, the pending
  // timer would fire on top of the navigation they just made and skip a
  // question, so every explicit move cancels it first.
  function cancelAutoAdvance() {
    if (exam) clearTimeout(exam.advTimer);
  }

  function renderExamQuestion() {
    if (!exam) return; // guard against stray handlers firing after the exam ends
    saveExamState();
    const total = exam.questions.length; // usually 40; the simulation exam varies
    const q = exam.questions[exam.idx];
    const chosen = exam.answers[exam.idx];
    const answeredCount = exam.answers.filter((a) => a !== null).length;
    const flagged = exam.flags.has(exam.idx);
    const navCells = exam.questions
      .map((_, i) => {
        const cls = ["qn-cell"];
        if (exam.answers[i] !== null) cls.push("answered");
        if (exam.flags.has(i)) cls.push("flagged");
        if (i === exam.idx) cls.push("current");
        return `<button class="${cls.join(" ")}" data-n="${i}">${i + 1}</button>`;
      })
      .join("");
    const progressLabel = t("exam.progress")
      .replace("{a}", exam.idx + 1)
      .replace("{b}", total)
      .replace("{n}", answeredCount);
    $("#exam-quiz").innerHTML = `
      <div class="card exam-card">
        <div class="exam-main">
          <div class="q-header">
            <span class="q-progress">${progressLabel}</span>
            <span class="exam-header-tools">${fsBtnHtml()}${(!exam.untimed && (progress.inv.freeze || 0) > 0) ? `<button class="pu-use pu-freeze" id="exam-freeze" title="${escapeHtml(t("pu.freeze.d"))}">${puIcon("freeze")} +60s (x${progress.inv.freeze})</button>` : ""}<span class="timer ${!exam.untimed && exam.secondsLeft <= 300 ? "low" : ""}" id="exam-timer">${exam.untimed ? "⏱ " + formatTime(exam.secondsLeft) : formatTime(exam.secondsLeft)}</span></span>
          </div>
          <div class="progress-bar"><div style="width:${(100 * answeredCount) / total}%"></div></div>
          ${paceHtml()}
          <div class="q-text">${escapeHtml(q.q)}</div>
          <div class="opts" id="exam-opts">
            ${q.o.map((o, i) => `<button class="opt ${chosen === i ? "selected" : ""}" data-i="${i}"><span class="letter">${"ABCD"[i]}</span><span>${escapeHtml(o)}</span></button>`).join("")}
          </div>
          <div class="exam-sticky">
            <button class="flag-btn ${flagged ? "on" : ""}" id="exam-flag"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-flag"/></svg>${flagged ? t("exam.unflag") : t("exam.flag")}</button>
            <div class="q-actions">
              <button class="btn secondary" id="exam-prev" ${exam.idx === 0 ? "disabled" : ""}>${t("exam.back")}</button>
              <div style="display:flex; gap:10px">
                <button class="btn danger" id="exam-finish">${t("exam.finishbtn")}</button>
                <button class="btn" id="exam-next" ${exam.idx + 1 === total ? "disabled" : ""}>${t("exam.next")}</button>
              </div>
            </div>
          </div>
        </div>
        <aside class="exam-rail">
          <div class="rail-head"><span>${t("exam.map")}</span><span class="map-count">${answeredCount}/${total}</span></div>
          <button class="map-toggle" id="exam-map-toggle" aria-expanded="${exam.mapOpen ? "true" : "false"}"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-chart"/></svg><span>${t("exam.map")}</span><span class="map-count">${answeredCount}/${total}</span></button>
          <div class="qn-grid" id="exam-nav"${exam.mapOpen ? "" : " hidden"}>${navCells}</div>
        </aside>
      </div>`;

    $("#exam-opts").addEventListener("click", (e) => {
      const btn = e.target.closest(".opt");
      if (!btn || !exam) return;
      exam.answers[exam.idx] = parseInt(btn.dataset.i, 10);
      document.querySelectorAll("#exam-opts .opt").forEach((b) => b.classList.toggle("selected", b === btn));
      // Auto-advance shortly after selecting, unless on the last question.
      // Re-check bounds inside the callback and dedupe pending advances so a
      // rapid double-tap can never step past the last question.
      if (exam.idx + 1 < total) {
        clearTimeout(exam.advTimer);
        exam.advTimer = setTimeout(() => {
          if (exam && exam.idx + 1 < total) { exam.idx++; renderExamQuestion(); }
        }, 250);
      } else {
        // Last question: only record the selection. No full re-render (which
        // looked like advancing) and no finish — the user may still have
        // flagged or unanswered questions to revisit first.
        updateExamProgressUI();
        saveExamState();
      }
    });
    const fsBtn = $("#exam-fs");
    if (fsBtn) fsBtn.addEventListener("click", toggleFullscreen);
    const freezeBtn = $("#exam-freeze");
    if (freezeBtn) freezeBtn.addEventListener("click", () => {
      if (!exam || exam.untimed || (progress.inv.freeze || 0) <= 0) return;
      progress.inv.freeze--;
      exam.secondsLeft += 60;
      saveProgress(progress);
      saveExamState();
      toast(t("pu.freeze.on"), puIcon("freeze", "toast-svg"));
      renderExamQuestion();
    });
    $("#exam-flag").addEventListener("click", () => {
      if (!exam) return;
      if (exam.flags.has(exam.idx)) exam.flags.delete(exam.idx);
      else exam.flags.add(exam.idx);
      renderExamQuestion();
    });
    $("#exam-nav").addEventListener("click", (e) => {
      if (!exam) return;
      const cell = e.target.closest(".qn-cell");
      if (cell) { cancelAutoAdvance(); exam.idx = parseInt(cell.dataset.n, 10); renderExamQuestion(); }
    });
    $("#exam-map-toggle").addEventListener("click", () => {
      if (!exam) return;
      exam.mapOpen = !exam.mapOpen;
      const grid = $("#exam-nav");
      grid.hidden = !exam.mapOpen;
      $("#exam-map-toggle").setAttribute("aria-expanded", String(exam.mapOpen));
      if (exam.mapOpen) grid.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
    $("#exam-prev").addEventListener("click", () => { if (!exam) return; cancelAutoAdvance(); exam.idx--; renderExamQuestion(); });
    $("#exam-next").addEventListener("click", () => { if (!exam) return; cancelAutoAdvance(); exam.idx++; renderExamQuestion(); });
    $("#exam-finish").addEventListener("click", async () => {
      if (!exam) return;
      cancelAutoAdvance();
      const unanswered = exam.answers.filter((a) => a === null).length;
      if (unanswered && !(await confirmModal({ title: t("common.confirmtitle"), body: tf("exam.confirm", { n: unanswered }), ok: t("exam.finishbtn"), danger: true }))) return;
      finishExam(false);
    });
  }

  // Lightweight in-place refresh used when answering the last question, so the
  // progress readouts and the map stay in sync without a jarring re-render.
  function updateExamProgressUI() {
    if (!exam) return;
    const total = exam.questions.length;
    const answeredCount = exam.answers.filter((a) => a !== null).length;
    const label = $("#exam-quiz .q-progress");
    if (label) label.textContent = t("exam.progress")
      .replace("{a}", exam.idx + 1).replace("{b}", total).replace("{n}", answeredCount);
    const bar = $("#exam-quiz .progress-bar > div");
    if (bar) bar.style.width = (100 * answeredCount / total) + "%";
    document.querySelectorAll("#exam-quiz .map-count").forEach((cnt) => {
      cnt.textContent = answeredCount + "/" + total;
    });
    const cell = $(`#exam-nav .qn-cell[data-n="${exam.idx}"]`);
    if (cell) cell.classList.add("answered");
  }

  // Question styles, used for the per-style score breakdown. These mirror how
  // AZ-104 items feel rather than the on-screen widget: a scenario you have to
  // reason about, a tooling question, a negative-phrased item, or straight
  // recall. Judged on the question text, so it costs nothing to author.
  function styleOf(q) {
    const text = (typeof q === "object" ? q.q : dQuestions()[q].q) || "";
    if (/\bNOT\b|\bexcept\b/i.test(text)) return "negative";
    if (/\baz \w+|Azure CLI|PowerShell|New-Az|Set-Az|Get-Az|ARM template|Bicep|cmdlet|command/i.test(text)) return "tooling";
    if (/[a-z0-9)]\. [A-Z]/.test(text)) return "scenario"; // a situation is described before the question is asked
    return "standard";
  }

  function finishExam(timedOut) {
    clearInterval(exam.timer);
    // The simulation exam is a self-contained rehearsal: it shows a score and a
    // full review, but never writes to XP, coins, history, achievements, spaced
    // repetition or bookmarks (its questions live outside the tracked bank).
    const isSim = exam.src === "sim";
    const questions = exam.questions;
    const answers = exam.answers;
    const flags = exam.flags;
    const total = questions.length; // EXAM_QUESTIONS for regular exams; varies for the sim
    const passMark = total === EXAM_QUESTIONS ? PASS_MARK : Math.ceil(total * 0.7);
    const score = questions.reduce((n, q, i) => n + (answers[i] === q.a ? 1 : 0), 0);
    const pass = score >= passMark;

    // Anti-farm: if the whole exam was blitzed faster than anyone could read
    // the questions, record it in history/stats but award no XP or coins.
    const answeredCount = answers.filter((a) => a !== null).length;
    const elapsedMs = (exam.untimed ? exam.secondsLeft : (exam.budget || EXAM_TIME[exam.diff] || EXAM_SECONDS) - exam.secondsLeft) * 1000;
    const legit = elapsedMs >= answeredCount * FAST_ANSWER_MS;
    if (!isSim) {
      questions.forEach((q, i) => {
        recordAnswer(q.id, q.t, answers[i] === q.a, 1, legit);
      });
      progress.exams.push({ date: Date.now(), score, diff: exam.diff || "standard" });
      if (legit) {
        // Untimed is the easiest condition, so it rewards the least (below easy).
        const xpBy = { easy: 40, standard: 60, hard: 90, focus: 60, untimed: 20 };
        const coinBy = { easy: 15, standard: 25, hard: 40, focus: 25, untimed: 8 };
        addXP((xpBy[exam.diff] ?? 60) + 3 * score);
        addCoins(coinBy[exam.diff] ?? 25);
      } else {
        nudgeTooFast();
      }
      saveProgress(progress);
      localStorage.removeItem(EXAM_KEY);
      renderExamResume();
      checkAchievements();
    }
    if (pass) { confetti(); SFX.win(); } else SFX.wrong();

    const topics = dTopics();
    const byTopic = {};
    questions.forEach((q, i) => {
      byTopic[q.t] = byTopic[q.t] || { total: 0, ok: 0 };
      byTopic[q.t].total++;
      if (answers[i] === q.a) byTopic[q.t].ok++;
    });
    const byStyle = {};
    questions.forEach((q, i) => {
      const st = styleOf(q);
      byStyle[st] = byStyle[st] || { total: 0, ok: 0 };
      byStyle[st].total++;
      if (answers[i] === q.a) byStyle[st].ok++;
    });
    const styleRows = Object.keys(byStyle)
      .map((k) => {
        const b = byStyle[k];
        const pct = Math.round((100 * b.ok) / b.total);
        return `<div class="tb-row">
          <div class="tb-name">${t("style." + k)}</div>
          <div class="tb-bar"><div style="width:${pct}%; background:${pct >= 65 ? "var(--green)" : "var(--red)"}"></div></div>
          <div class="tb-pct">${b.ok}/${b.total}</div>
        </div>`;
      })
      .join("");
    const qTimes = exam.qTimes || [];
    const avgS = Math.round(qTimes.reduce((a, b) => a + b, 0) / total);

    const breakdown = Object.keys(byTopic)
      .map((k) => {
        const b = byTopic[k];
        const pct = Math.round((100 * b.ok) / b.total);
        return `<div class="tb-row">
          <div class="tb-name">${topics[k]}</div>
          <div class="tb-bar"><div style="width:${pct}%; background:${pct >= 65 ? "var(--green)" : "var(--red)"}"></div></div>
          <div class="tb-pct">${b.ok}/${b.total}</div>
        </div>`;
      })
      .join("");

    // Keep the finished exam's data so the review popup can show any question
    // (and its options) after `exam` is cleared below. `sim` marks the
    // simulation exam, whose questions sit outside the bank — so the review omits
    // the bank-linked study/star/report actions to avoid corrupting bookmarks.
    lastReview = { questions, answers, flags: [...flags], qTimes, sim: isSim };
    const anyFlagged = flags.size > 0;
    const review = questions
      .map((q, i) => {
        const ok = answers[i] === q.a;
        const isFlagged = flags.has(i);
        const yourAnswer = answers[i] === null ? "<i>" + t("exam.noanswer") + "</i>" : escapeHtml(q.o[answers[i]]);
        const secs = qTimes[i] || 0;
        const tBadge = `<span class="q-time ${secs > 90 ? "slow" : ""}">⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</span>`;
        const flagBadge = isFlagged ? `<span class="flag-badge" title="${t("exam.flagged")}"><svg class="ic" aria-hidden="true"><use href="#i-flag"/></svg></span>` : "";
        const okActions = isSim ? "" : `<div class="review-actions"><button class="study-link" data-t="${q.t}" data-q="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-book"/></svg>${t("notes.study")}</button>${starBtn(q.id)}</div>`;
        const koActions = isSim ? "" : `<div class="review-actions">${missBadge(q.id)}<button class="study-link" data-t="${q.t}" data-q="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-book"/></svg>${t("notes.study")}</button><button class="report-link" data-rq="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-flag"/></svg>${t("report.q")}</button>${starBtn(q.id)}</div>`;
        return `<div class="review-item ${ok ? "ok" : "ko"}${isFlagged ? " flagged" : ""}" data-ri="${i}" role="button" tabindex="0" title="${t("review.tap")}">
          <div class="rq">${i + 1}. ${escapeHtml(q.q)} ${flagBadge}${tBadge}</div>
          ${ok
            ? `<div class="ra good">✔ ${escapeHtml(q.o[q.a])}</div>${okActions}`
            : `<div class="ra bad">✘ ${yourAnswer}</div><div class="ra good">✔ ${escapeHtml(q.o[q.a])}</div><div class="rex">${escapeHtml(q.e)}</div>${koActions}`}
        </div>`;
      })
      .join("");

    // Regular exams state the fixed 35/50 pass mark; the simulation exam states
    // its own scaled pass mark instead, so the figure always matches the paper.
    const summaryLine = isSim
      ? tf("exam.simsummary", { p: Math.round((100 * score) / total), m: passMark, b: total })
      : tf("exam.summary", { p: Math.round((100 * score) / total) });
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $("#exam-quiz").style.display = "none";
    $("#exam-result").style.display = "block";
    $("#exam-result").innerHTML = `
      <div class="card result-hero">
        ${timedOut ? '<p class="sub">' + t("exam.timeup") + "</p>" : ""}
        <div class="result-av">${avatarHtml(progress.avatar)}</div>
        <div class="big ${pass ? "pass" : "fail"}">${score}/${total}</div>
        <span class="badge ${pass ? "pass" : "fail"}">${pass ? t("exam.pass") : t("exam.fail")}</span>
        <p class="sub">${summaryLine} ${tf("exam.totaltime", { t: formatTime(Math.round(elapsedMs / 1000)) })} ${tf("exam.avgtime", { s: avgS })} ${pass ? t("exam.congrats") : t("exam.keepgoing")}</p>
        <div class="q-actions" style="justify-content:center">
          <button class="btn secondary" id="exam-card"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-chart"/></svg>${t("share.card")}</button>
          <button class="btn" id="exam-retry"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-redo"/></svg>${t("exam.retry")}</button>
        </div>
      </div>
      <div class="card">
        <h3>${t("exam.bytopic")}</h3>
        <div class="topic-breakdown">${breakdown}</div>
      </div>
      <div class="card">
        <h3>${t("exam.bystyle")}</h3>
        <div class="topic-breakdown">${styleRows}</div>
      </div>
      <div class="card">
        <h3>${t("exam.review")}</h3>
        <p class="sub">${t("exam.reviewsub")}</p>
        ${(score < total || anyFlagged) ? `<div class="seg review-filter" id="review-filter">
          <button class="active" data-f="all">${t("review.all")}</button>
          ${score < total ? `<button data-f="wrong">${tf("review.wrong", { n: total - score })}</button>` : ""}
          ${anyFlagged ? `<button data-f="flagged">${tf("review.flagged", { n: flags.size })}</button>` : ""}
        </div>` : ""}
        <div id="review-list">${review}</div>
      </div>`;
    const diffSuffix = { easy: "e", standard: "s", hard: "h", focus: "f", untimed: "u" }[exam.diff] || "s";
    const cardDiff = isSim ? t("exam.sim.l") : t("exam.d" + diffSuffix + ".l");
    $("#exam-card").addEventListener("click", () => {
      const canvas = drawScoreCard({
        title: "AZ-104 Azure Administrator — Simulator",
        avatar: progress.avatar || "🎓",
        big: score + "/" + total,
        badge: pass ? t("exam.pass") : t("exam.fail"),
        badgeColor: pass ? "#7ee2b0" : "#ff9aa2",
        sub: Math.round((100 * score) / total) + "% · " + cardDiff + " · " + new Date().toLocaleDateString(),
        footer: "AZ-104 Azure Administrator study app"
      });
      shareCanvas(canvas, "az104-exam-score.png", score + "/" + total + " — AZ-104 exam simulator");
    });
    $("#exam-retry").addEventListener("click", () => {
      $("#exam-result").style.display = "none";
      $("#exam-setup").style.display = "block";
      renderExamResume();
    });
    const rf = $("#review-filter");
    if (rf) rf.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-f]");
      if (!b) return;
      rf.querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
      const list = $("#review-list");
      list.classList.toggle("only-wrong", b.dataset.f === "wrong");
      list.classList.toggle("only-flagged", b.dataset.f === "flagged");
    });
    // Tap/click (or Enter/Space) a review item to pop up the whole question with
    // every option; ignore taps that land on the item's own action buttons/links.
    const rl = $("#review-list");
    if (rl) {
      rl.addEventListener("click", (e) => {
        if (e.target.closest("button, a")) return;
        const item = e.target.closest(".review-item[data-ri]");
        if (item) openReviewModal(parseInt(item.dataset.ri, 10));
      });
      rl.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const item = e.target.closest(".review-item[data-ri]");
        if (item) { e.preventDefault(); openReviewModal(parseInt(item.dataset.ri, 10)); }
      });
    }
    exam = null;
    window.scrollTo({ top: 0 });
  }

  // Popup showing a reviewed question in full: the prompt, all four options
  // (correct highlighted, the user's wrong pick marked), the explanation, plus
  // the study/star/report actions — works for right and wrong answers alike.
  function openReviewModal(i) {
    if (!lastReview || !lastReview.questions[i]) return;
    const q = lastReview.questions[i];
    const chosen = lastReview.answers[i];
    const flagged = (lastReview.flags || []).includes(i);
    const secs = (lastReview.qTimes || [])[i] || 0;
    const opts = q.o.map((o, j) => {
      const correct = j === q.a;
      const picked = j === chosen;
      const cls = correct ? "correct" : (picked ? "wrong" : "");
      const mark = correct ? "✔" : (picked ? "✘" : "");
      const tag = picked && !correct ? ` <span class="ro-tag">${t("review.youranswer")}</span>` : "";
      return `<div class="review-opt ${cls}"><span class="ro-letter">${"ABCD"[j]}</span><span class="ro-text">${escapeHtml(o)}${tag}</span><span class="ro-mark">${mark}</span></div>`;
    }).join("");
    const notAnswered = chosen === null ? `<p class="sub">${t("exam.noanswer")}</p>` : "";
    const flagLine = flagged ? `<span class="flag-badge"><svg class="ic" aria-hidden="true"><use href="#i-flag"/></svg> ${t("exam.flagged")}</span>` : "";
    const timeLine = `<span class="q-time ${secs > 90 ? "slow" : ""}">⏱ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</span>`;
    // The simulation exam's questions sit outside the bank, so its review popup
    // drops the study/star/report actions (they key off bank ids).
    const actions = lastReview.sim ? "" : `<div class="review-actions rm-actions">
          <button class="study-link" data-t="${q.t}" data-q="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-book"/></svg>${t("notes.study")}</button>
          <button class="report-link" data-rq="${q.id}"><svg class="ic link-ic" aria-hidden="true"><use href="#i-flag"/></svg>${t("report.q")}</button>
          ${starBtn(q.id)}
        </div>`;
    const host = modalShell(`
      <div class="modal-head"><h3>${tf("review.qn", { n: i + 1 })}</h3><button class="modal-x" id="modal-x" aria-label="${t("common.close")}">✕</button></div>
      <div class="review-modal-body">
        <div class="rm-meta">${flagLine}${timeLine}</div>
        <div class="q-text rm-q">${escapeHtml(q.q)}</div>
        <div class="review-opts">${opts}</div>
        ${notAnswered}
        <div class="rex rm-exp">${escapeHtml(q.e)}</div>
        ${actions}
      </div>`);
    const cleanup = trapModal(() => done());
    const done = () => { cleanup(); host.innerHTML = ""; };
    $("#modal-x").addEventListener("click", done);
    $("#modal-back").addEventListener("click", (e) => { if (e.target.id === "modal-back") done(); });
    // Tapping "study in notes" leaves the results view, so close the popup first.
    const studyLink = host.querySelector(".study-link");
    if (studyLink) studyLink.addEventListener("click", done);
    $("#modal-x").focus();
  }

  $("#exam-diff").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-d]");
    if (!b) return;
    examDiff = b.dataset.d;
    document.querySelectorAll("#exam-diff button").forEach((x) => x.classList.toggle("active", x === b));
  });
  $("#exam-start").addEventListener("click", startExam);
  const simCardEl = $("#sim-card");
  if (simCardEl) simCardEl.addEventListener("click", (e) => {
    const b = e.target.closest(".sim-start[data-sim-id]");
    if (b) startSimExam(b.dataset.simId);
  });

  // ===== Quiz Battle =====
  // Game modes: seconds per question, speed-bonus multiplier, elimination on miss
  const BATTLE_MODES = {
    classic: { s: 20, b: 5, ko: false },
    lightning: { s: 10, b: 10, ko: false },
    sudden: { s: 15, b: 0, ko: true }
  };
  let battle = null;
  let battlePlayers = 2;
  let battleK = 5;
  let battleMode = "classic";
  let battleAvatars = [];   // per-player emoji chosen at setup
  let challengeCode = null; // set when opened via a #c=... link
  let challengeK = null;
  let challengeMode = null;

  // Deterministic RNG so a challenge code yields the same questions everywhere.
  function seedFromString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function randCode() {
    return Math.random().toString(36).slice(2, 7);
  }

  function parseChallengeHash() {
    const c = location.hash.match(/c=([a-z0-9]+)/i);
    const k = location.hash.match(/k=(\d+)/);
    const m = location.hash.match(/m=(\w+)/);
    if (c) {
      challengeCode = c[1].toLowerCase();
      challengeK = k ? Math.min(20, Math.max(1, parseInt(k[1], 10))) : 5;
      challengeMode = m && BATTLE_MODES[m[1]] ? m[1] : "classic";
      return true;
    }
    return false;
  }

  function renderBattleSetup() {
    const seg = $("#battle-players-seg");
    seg.querySelectorAll("button").forEach((b) => b.classList.toggle("active", parseInt(b.dataset.p, 10) === battlePlayers));
    $("#battle-count-seg").querySelectorAll("button").forEach((b) => b.classList.toggle("active", parseInt(b.dataset.n, 10) === battleK));
    const names = $("#battle-names");
    $("#battle-mode-seg").querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.m === battleMode));
    $("#battle-count-wrap").style.display = battleMode === "sudden" ? "none" : "block";
    if (challengeCode) {
      $("#battle-banner").style.display = "block";
      $("#battle-banner").textContent = tf("battle.challengeinfo", { c: challengeCode }) + " · " + t("battle.mode." + (challengeMode || "classic") + ".l");
      $("#battle-config").style.display = "none";
      $("#battle-challenge-name").style.display = "block";
      $("#battle-challenge-name").innerHTML = `<input type="text" class="battle-name" id="challenge-name" maxlength="20" placeholder="${t("battle.yourname")}">`;
    } else {
      $("#battle-banner").style.display = "none";
      // clearing the inline display lets the desktop two-column grid apply
      $("#battle-config").style.display = "";
      $("#battle-challenge-name").style.display = "none";
      const owned = Object.keys(progress.ownedAvatars);
      names.innerHTML = Array.from({ length: battlePlayers }, (_, i) => {
        if (battleAvatars[i] === undefined) battleAvatars[i] = owned[i % owned.length];
        return `<div class="player-row">
            <button class="av-pick" data-i="${i}" title="${t("battle.pickav")}">${avatarHtml(battleAvatars[i], "av-svg")}</button>
            <input type="text" class="battle-name" maxlength="20" data-i="${i}" placeholder="${tf("battle.playern", { n: i + 1 })}">
          </div>`;
      }).join("");
    }
  }

  $("#battle-players-seg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]");
    if (b) { battlePlayers = parseInt(b.dataset.p, 10); renderBattleSetup(); }
  });
  $("#battle-names").addEventListener("click", (e) => {
    // choosing from the quick menu
    const opt = e.target.closest(".av-opt");
    if (opt) {
      const i = parseInt(opt.dataset.i, 10);
      battleAvatars[i] = opt.dataset.av;
      const pick = $("#battle-names").querySelector(`.av-pick[data-i="${i}"]`);
      if (pick) pick.innerHTML = avatarHtml(battleAvatars[i], "av-svg");
      document.querySelectorAll(".av-menu").forEach((m) => m.remove());
      return;
    }
    // tapping the avatar opens a quick menu of owned avatars
    const b = e.target.closest(".av-pick");
    if (!b) return;
    const i = parseInt(b.dataset.i, 10);
    const wasOpen = !!b.parentNode.querySelector(".av-menu");
    document.querySelectorAll(".av-menu").forEach((m) => m.remove());
    if (wasOpen) return;
    const owned = Object.keys(progress.ownedAvatars);
    const menu = document.createElement("div");
    menu.className = "av-menu";
    menu.innerHTML = owned.map((a) =>
      `<button class="av-opt ${a === battleAvatars[i] ? "on" : ""}" data-i="${i}" data-av="${a}">${avatarHtml(a, "av-svg")}</button>`).join("");
    b.parentNode.appendChild(menu);
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".av-pick") && !e.target.closest(".av-menu"))
      document.querySelectorAll(".av-menu").forEach((m) => m.remove());
  });
  $("#battle-count-seg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-n]");
    if (b) { battleK = parseInt(b.dataset.n, 10); renderBattleSetup(); }
  });
  $("#battle-mode-seg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-m]");
    if (b) { battleMode = b.dataset.m; renderBattleSetup(); }
  });

  function startBattle() {
    const bank = dQuestions();
    let players, k, code, mode;
    if (challengeCode) {
      code = challengeCode;
      k = challengeK;
      mode = challengeMode || "classic";
      const name = ($("#challenge-name") && $("#challenge-name").value.trim()) || tf("battle.playern", { n: 1 });
      players = [{ name, av: progress.avatar || "🎓", score: 0, ok: 0, att: 0, alive: true }];
    } else {
      code = randCode();
      k = battleK;
      mode = battleMode;
      players = Array.from(document.querySelectorAll("#battle-names .battle-name")).map((inp, i) => ({
        name: inp.value.trim() || tf("battle.playern", { n: i + 1 }),
        av: battleAvatars[i] || "🎓",
        score: 0,
        ok: 0,
        att: 0,
        alive: true
      }));
    }
    startBattleCore(players, k, mode, code);
  }

  function startBattleCore(players, k, mode, code) {
    const bank = dQuestions();
    const conf = BATTLE_MODES[mode];
    const total = conf.ko ? Math.min(bank.length, 120) : k * players.length;
    const rnd = mulberry32(seedFromString(code + ":" + (conf.ko ? "ko" : total)));
    const ids = seededShuffle(bank.map((_, i) => i), rnd).slice(0, total);
    battle = {
      players, k, code, mode, conf,
      questions: ids.map((id) => shuffledQuestion(bank[id], id)),
      idx: 0,
      turn: 0,
      timer: null,
      secondsLeft: conf.s,
      phase: "pass" // pass -> question -> feedback
    };
    syncAskFab();
    $("#battle-setup").style.display = "none";
    $("#battle-result").style.display = "none";
    $("#battle-game").style.display = "block";
    renderBattleStep();
  }

  function abandonBattle() {
    if (!battle) return;
    clearInterval(battle.timer);
    battle = null;
    syncAskFab();
    $("#battle-game").style.display = "none";
    $("#battle-result").style.display = "none";
    $("#battle-setup").style.display = "block";
    renderBattleSetup();
  }

  function currentBattlePlayer() {
    return battle.players[battle.turn];
  }
  function advanceBattleTurn() {
    const P = battle.players.length;
    for (let step = 1; step <= P; step++) {
      const next = (battle.turn + step) % P;
      if (battle.players[next].alive) { battle.turn = next; return; }
    }
  }
  function battleAliveCount() {
    return battle.players.filter((p) => p.alive).length;
  }

  function renderBattleStep() {
    if (battle.players.length > 1 && battle.phase === "pass") {
      const p = currentBattlePlayer();
      $("#battle-game").innerHTML = `
        <div class="card pass-screen">
          <p class="sub">${t("battle.passto")}</p>
          <div class="pass-av">${avatarHtml(p.av)}</div>
          <div class="pass-name">${escapeHtml(p.name)}</div>
          <div class="pass-score">${p.score} ${t("battle.pts")}</div>
          <button class="btn" id="battle-ready">${t("battle.ready")}</button>
          <button class="btn secondary" id="battle-exit">${t("battle.exit")}</button>
        </div>`;
      // Guard against a double-tap starting two question timers: once the first
      // click flips the phase to "question", further clicks are ignored.
      $("#battle-ready").addEventListener("click", () => { if (battle.phase !== "pass") return; battle.phase = "question"; renderBattleStep(); });
      $("#battle-exit").addEventListener("click", async () => { if (await confirmModal({ title: t("common.confirmtitle"), body: t("battle.abort"), ok: t("common.leave"), danger: true })) abandonBattle(); });
      return;
    }
    battle.phase = "question";
    battle.secondsLeft = battle.conf.s;
    renderBattleQuestion();
    // Always clear any prior interval before starting a new one — a leaked
    // second timer would decrement secondsLeft twice per tick and time the
    // player out early (wrongly eliminating them in sudden death).
    clearInterval(battle.timer);
    battle.timer = setInterval(() => {
      // Stop if the round is no longer live (answered, skipped, abandoned) so a
      // stray tick can never fire answerBattle() against the wrong phase.
      if (!battle || battle.phase !== "question") { clearInterval(battle.timer); return; }
      battle.secondsLeft--;
      const el = $("#battle-timer");
      if (el) {
        el.textContent = battle.secondsLeft;
        el.classList.toggle("low", battle.secondsLeft <= 5);
        const bar = $("#battle-timebar");
        if (bar) bar.style.width = (100 * battle.secondsLeft / battle.conf.s) + "%";
      }
      if (battle.secondsLeft <= 0) answerBattle(null);
    }, 1000);
  }

  function renderBattleQuestion() {
    const q = battle.questions[battle.idx];
    const p = currentBattlePlayer();
    $("#battle-game").innerHTML = `
      <div class="card">
        <div class="q-header">
          <span class="q-progress">${avatarHtml(p.av)} ${escapeHtml(p.name)} · ${p.score} ${t("battle.pts")} · ${battle.conf.ko ? "🔥 " + tf("battle.streak", { n: p.ok }) : (battle.idx + 1) + "/" + battle.questions.length}</span>
          <span class="timer" id="battle-timer">${battle.secondsLeft}</span>
        </div>
        <div class="battle-timebar-track"><div class="battle-timebar" id="battle-timebar" style="width:100%"></div></div>
        <div class="q-text">${escapeHtml(q.q)}</div>
        <div class="opts" id="battle-opts">
          ${q.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="letter">${"ABCD"[i]}</span><span>${escapeHtml(o)}</span></button>`).join("")}
        </div>
        <div id="battle-feedback" aria-live="polite"></div>
        <div class="q-actions">
          <button class="btn secondary" id="battle-exit">${t("battle.exit")}</button>
          <button class="pu-use" id="battle-fifty" style="${(progress.inv.fifty || 0) > 0 ? "" : "display:none"}">${puIcon("fifty")} ${t("pu.use.fifty")} (x${progress.inv.fifty || 0})</button>
          <button class="pu-use" id="battle-skip" style="${(progress.inv.skip || 0) > 0 ? "" : "display:none"}">${puIcon("skip")} ${t("pu.use.skip")} (x${progress.inv.skip || 0})</button>
          <button class="btn" id="battle-next" style="display:none">${t("battle.next")}</button>
        </div>
      </div>`;
    $("#battle-opts").addEventListener("click", (e) => {
      const btn = e.target.closest(".opt");
      if (btn && !btn.disabled && battle && battle.phase === "question") answerBattle(parseInt(btn.dataset.i, 10));
    });
    $("#battle-exit").addEventListener("click", async () => { if (await confirmModal({ title: t("common.confirmtitle"), body: t("battle.abort"), ok: t("common.leave"), danger: true })) abandonBattle(); });
    $("#battle-next").addEventListener("click", nextBattle);
    const skip = $("#battle-skip");
    if (skip) skip.addEventListener("click", () => {
      if (battle.phase !== "question" || (progress.inv.skip || 0) <= 0) return;
      progress.inv.skip--;
      saveProgress(progress);
      clearInterval(battle.timer);
      nextBattle();
    });
    const fifty = $("#battle-fifty");
    if (fifty) fifty.addEventListener("click", () => {
      if (battle.phase !== "question" || (progress.inv.fifty || 0) <= 0) return;
      progress.inv.fifty--;
      saveProgress(progress);
      const wrong = q.o.map((_, i) => i).filter((i) => i !== q.a);
      shuffle(wrong).slice(0, 2).forEach((i) => {
        const b = document.querySelector(`#battle-opts .opt[data-i="${i}"]`);
        if (b) { b.classList.add("eliminated"); b.disabled = true; }
      });
      fifty.style.display = "none";
    });
  }

  function answerBattle(choice) {
    clearInterval(battle.timer);
    battle.phase = "feedback";
    const q = battle.questions[battle.idx];
    const p = currentBattlePlayer();
    const ok = choice === q.a;
    p.att++;
    let pts = 0;
    if (ok) {
      pts = 100 + battle.conf.b * battle.secondsLeft;
      p.score += pts;
      p.ok++;
    } else if (battle.conf.ko) {
      p.alive = false;
    }
    recordAnswer(q.id, q.t, ok);
    if (ok) SFX.correct(); else SFX.wrong();

    document.querySelectorAll("#battle-opts .opt").forEach((btn) => {
      const i = parseInt(btn.dataset.i, 10);
      btn.disabled = true;
      if (i === q.a) btn.classList.add("correct");
      else if (choice !== null && i === choice) btn.classList.add("wrong");
    });
    let head = choice === null ? t("battle.timeout") : ok ? tf("battle.correctfb", { p: pts }) : tf("battle.wrongfb", { x: "ABCD"[q.a] });
    if (battle.conf.ko && !ok) head += " " + tf("battle.eliminated", { n: escapeHtml(p.name) });
    $("#battle-feedback").innerHTML = `
      <div class="explain ${ok ? "ok" : ""}">
        <b>${head}</b>
        ${escapeHtml(q.e)}
      </div>`;
    $("#battle-next").style.display = "inline-block";
  }

  function nextBattle() {
    battle.idx++;
    if (battle.idx >= battle.questions.length) { finishBattle(); return; }
    if (battle.conf.ko && battleAliveCount() < Math.min(2, battle.players.length)) { finishBattle(); return; }
    advanceBattleTurn();
    battle.phase = "pass";
    renderBattleStep();
  }

  function finishBattle() {
    const dx = dayx();
    dx.battle = true;
    addXP(30);
    addCoins(12);
    progress.battleCount = (progress.battleCount || 0) + 1;
    if (battle.conf.ko) {
      const winner = battle.players.slice().sort((a, b) => (b.alive - a.alive) || (b.ok - a.ok))[0];
      if (winner && (battle.players.length === 1 ? winner.ok >= 3 : winner.alive)) progress.suddenWin = true;
    }
    SFX.win();
    saveProgress(progress);
    const ko = battle.conf.ko;
    const sorted = battle.players.slice().sort((a, b) =>
      ko ? (b.alive - a.alive) || (b.score - a.score) : b.score - a.score);
    const rankCls = ["gold", "silver", "bronze", ""];
    const solo = battle.players.length === 1;
    let headline;
    if (solo) headline = `${t("battle.solo.score")}: <b>${sorted[0].score} ${t("battle.pts")}</b>`;
    else if (sorted.length > 1 && sorted[0].score === sorted[1].score && (!ko || sorted[0].alive === sorted[1].alive)) headline = t("battle.tie");
    else headline = tf("battle.winner", { n: escapeHtml(sorted[0].name) });

    const rows = sorted.map((p, i) => `
      <div class="podium-row ${i === 0 && !solo ? "winner" : ""}">
        <span class="podium-medal rank ${rankCls[i] || ""}">${i + 1}</span>
        <span class="podium-av">${avatarHtml(p.av)}</span>
        <span class="podium-name">${escapeHtml(p.name)}</span>
        <span class="podium-detail">${tf("battle.correctcount", { x: p.ok, y: battle.conf.ko ? p.att : battle.k })}</span>
        <span class="podium-pts">${p.score} ${t("battle.pts")}</span>
      </div>`).join("");

    const code = battle.code;
    const k = battle.k;
    const mode = battle.mode;
    const names = battle.players.map((p) => p.name);
    const avs = battle.players.map((p) => p.av || "🎓");
    const topScore = sorted[0].score;
    $("#battle-game").style.display = "none";
    $("#battle-result").style.display = "block";
    $("#battle-result").innerHTML = `
      <div class="card result-hero">
        <h2 style="justify-content:center"><svg class="ic h2-ic" aria-hidden="true"><use href="#i-trophy"/></svg><span>${t("battle.results")}</span></h2>
        <p class="sub" style="font-size:1.1rem">${headline}</p>
        <div class="podium">${rows}</div>
        <div class="q-actions" style="justify-content:center; margin-top:18px">
          <button class="btn" id="battle-retry"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-redo"/></svg>${t("battle.retry")}</button>
          <button class="btn secondary" id="battle-again">${t("battle.again")}</button>
          <button class="btn secondary" id="battle-card"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-chart"/></svg>${t("share.card")}</button>
          <button class="btn" id="battle-share"><svg class="ic btn-ic" aria-hidden="true"><use href="#i-share"/></svg>${t("battle.share")}</button>
        </div>
        <p class="sub" id="battle-share-note" style="display:none; margin-top:10px"></p>
      </div>`;
    battle = null;
    syncAskFab();
    $("#battle-retry").addEventListener("click", () => {
      challengeCode = null;
      challengeMode = null;
      history.replaceState(null, "", location.pathname + location.search);
      startBattleCore(
        names.map((n, i) => ({ name: n, av: avs[i], score: 0, ok: 0, att: 0, alive: true })),
        k, mode, randCode()
      );
    });
    $("#battle-card").addEventListener("click", () => {
      const canvas = drawScoreCard({
        title: "AZ-104 Quiz Battle",
        avatar: sorted[0].av || "🎓",
        big: topScore + " " + t("battle.pts"),
        badge: solo ? "" : "🏆 " + sorted[0].name,
        badgeColor: "#ffd76e",
        sub: "#" + code + " · " + new Date().toLocaleDateString(),
        footer: "AZ-104 Azure Administrator study app"
      });
      shareCanvas(canvas, "az104-battle-score.png", topScore + " pts — AZ-104 Quiz Battle #" + code);
    });
    $("#battle-again").addEventListener("click", () => {
      challengeCode = null;
      challengeMode = null;
      history.replaceState(null, "", location.pathname + location.search);
      $("#battle-result").style.display = "none";
      $("#battle-setup").style.display = "block";
      renderBattleSetup();
    });
    $("#battle-share").addEventListener("click", async () => {
      const url = location.origin + location.pathname + "#c=" + code + "&k=" + k + (mode !== "classic" ? "&m=" + mode : "");
      const text = tf("battle.sharetext", { p: topScore, c: code, u: url });
      try {
        if (navigator.share) {
          await navigator.share({ text });
        } else {
          await navigator.clipboard.writeText(text);
          const note = $("#battle-share-note");
          note.style.display = "block";
          note.textContent = t("battle.copied");
        }
      } catch { /* user cancelled the share sheet */ }
    });
  }

  $("#battle-start").addEventListener("click", startBattle);

  // ===== Score cards =====
  function drawScoreCard(o) {
    const c = document.createElement("canvas");
    c.width = 800; c.height = 420;
    const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 800, 420);
    g.addColorStop(0, "#4e2d78");
    g.addColorStop(1, "#6b3fa0");
    x.fillStyle = g;
    x.fillRect(0, 0, 800, 420);
    x.fillStyle = "rgba(255,255,255,0.10)";
    x.beginPath(); x.arc(720, 40, 150, 0, 7); x.fill();
    x.beginPath(); x.arc(60, 400, 110, 0, 7); x.fill();
    if (o.avatar) {
      x.font = "84px Arial, sans-serif";
      x.textAlign = "right";
      x.fillText(o.avatar, 752, 96);
      x.textAlign = "left";
    }
    x.fillStyle = "#ffffff";
    x.font = "bold 30px Arial, sans-serif";
    x.fillText(o.title, 48, 72);
    x.font = "bold 108px Arial, sans-serif";
    x.fillText(o.big, 48, 208);
    if (o.badge) {
      x.font = "bold 40px Arial, sans-serif";
      x.fillStyle = o.badgeColor || "#ffffff";
      x.fillText(o.badge, 48, 276);
    }
    x.fillStyle = "rgba(255,255,255,0.88)";
    x.font = "24px Arial, sans-serif";
    x.fillText(o.sub, 48, 332);
    x.fillStyle = "rgba(255,255,255,0.55)";
    x.font = "18px Arial, sans-serif";
    x.fillText(o.footer, 48, 386);
    return c;
  }
  async function shareCanvas(canvas, filename, text) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) { toast(t("share.fail"), "⚠️"); return; }
    const file = new File([blob], filename, { type: "image/png" });
    // Prefer the native share sheet where files are actually shareable (mostly
    // mobile). A dismissed sheet throws AbortError — treat that as done, not a
    // failure, and don't also trigger a download.
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text }); return; }
      catch (err) { if (err && err.name === "AbortError") return; /* else fall back */ }
    }
    // Download fallback. The anchor must be in the DOM (Firefox ignores clicks
    // on detached anchors) and the object URL must not be revoked until the
    // download has actually started (an immediate revoke cancels it in Chrome).
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
    toast(t("share.saved"), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-chart"/></svg>');
  }

  // ===== Keyboard shortcuts =====
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
    const key = e.key.toLowerCase();
    let idx = -1;
    if (key >= "a" && key <= "d") idx = "abcd".indexOf(key);
    if (key >= "1" && key <= "4") idx = parseInt(key, 10) - 1;
    if (idx >= 0) {
      const box = ["#practice-opts", "#exam-opts", "#battle-opts"].map((sel) => $(sel)).find((el) => el && el.offsetParent);
      if (box) {
        const btn = box.querySelector(`.opt[data-i="${idx}"]`);
        if (btn && !btn.disabled) { btn.click(); e.preventDefault(); }
      }
      return;
    }
    if (key === "enter" || key === "n") {
      const next = ["#practice-next", "#exam-next", "#battle-next", "#battle-ready", "#flash-knew"]
        .map((sel) => $(sel)).find((el) => el && el.offsetParent && !el.disabled && el.style.display !== "none");
      if (next && key === "enter") { next.click(); e.preventDefault(); }
      else if (next && key === "n") next.click();
      return;
    }
    if (key === "f") {
      const f = $("#exam-flag");
      if (f && f.offsetParent) f.click();
      return;
    }
    if (e.key === "?") { openShortcuts(); return; }
    if (key === "arrowright") { const b = $("#exam-next"); if (b && b.offsetParent && !b.disabled) b.click(); }
    if (key === "arrowleft") { const b = $("#exam-prev"); if (b && b.offsetParent && !b.disabled) b.click(); }
  });

  // ===== PWA =====
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        // Surface new deploys instead of waiting for a silent cache refresh.
        reg.addEventListener("updatefound", () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener("statechange", () => {
            if (nw.state === "installed" && navigator.serviceWorker.controller) showUpdateToast();
          });
        });
      }).catch(() => {});
    });
  }
  function showUpdateToast() {
    if ($("#upd-toast")) return;
    const el = document.createElement("div");
    el.className = "toast toast-update";
    el.id = "upd-toast";
    el.innerHTML = `<span>${t("upd.msg")}</span><button class="btn" id="upd-btn">${t("upd.btn")}</button>`;
    $("#toast-host").appendChild(el);
    $("#upd-btn").addEventListener("click", () => location.reload());
  }
  // ===== Install experience (PWA) =====
  // Chrome/Edge (Android + desktop) fire beforeinstallprompt when the app is
  // installable; we stash it and expose a real "Install app" button. iOS/Safari
  // has no such API, so it keeps the manual Add-to-Home-Screen hint instead.
  let deferredInstall = null;
  // Install option temporarily hidden by user request. It auto-returns at 15:00
  // on 2026-07-15 in the user's own local time — the Date is built from local
  // wall-clock fields, so no timezone needs to be known here. (This gate and
  // constant can be removed once the option is permanently back.)
  const INSTALL_RESTORE_TS = new Date(2026, 6, 15, 15, 0, 0).getTime();
  const installAllowed = () => Date.now() >= INSTALL_RESTORE_TS;
  const isStandalone = () => (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstall = e;
    refreshInstallUI();
  });
  window.addEventListener("appinstalled", () => {
    deferredInstall = null;
    refreshInstallUI();
  });
  async function doInstall() {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    try { await deferredInstall.userChoice; } catch {}
    deferredInstall = null;
    refreshInstallUI();
  }
  function refreshInstallUI() {
    const btn = $("#data-install");
    if (btn) btn.style.display = (deferredInstall && installAllowed()) ? "" : "none";
    renderInstallHint();
  }
  // Home banner: an install button where beforeinstallprompt is available, or
  // the manual iOS hint on Safari. Dismissible; hidden once installed.
  function renderInstallHint() {
    const box = $("#ios-hint");
    if (!box) return;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isStandalone() || progress.iosHintDone) { box.innerHTML = ""; return; }
    if (deferredInstall && installAllowed()) {
      box.innerHTML = `<div class="ios-hint"><svg class="ic" aria-hidden="true"><use href="#i-cap"/></svg><span>${t("install.hint")}</span><button class="chipbtn" id="install-now">${t("install.app")}</button><button class="chipbtn" id="ios-hint-x">${t("ios.gotit")}</button></div>`;
      $("#install-now").addEventListener("click", doInstall);
    } else if (isIOS) {
      box.innerHTML = `<div class="ios-hint"><svg class="ic" aria-hidden="true"><use href="#i-share"/></svg><span>${t("ios.hint")}</span><button class="chipbtn" id="ios-hint-x">${t("ios.gotit")}</button></div>`;
    } else {
      box.innerHTML = "";
      return;
    }
    $("#ios-hint-x").addEventListener("click", () => {
      progress.iosHintDone = true;
      saveProgress(progress);
      box.innerHTML = "";
    });
  }
  // ===== Keyboard shortcuts overlay =====
  function openShortcuts() {
    const host = $("#modal-host");
    const rows = [
      ["A–D / 1–4", t("keys.k1")],
      ["Enter", t("keys.k2")],
      ["F", t("keys.k3")],
      ["← / →", t("keys.k4")],
      ["?", t("keys.k5")]
    ].map(([k, d]) => `<div class="kbd-row"><span class="kbd">${k}</span><span>${d}</span></div>`).join("");
    host.innerHTML = `<div class="modal-back" id="modal-back"><div class="modal">
        <div class="modal-head"><h3>${t("keys.title")}</h3><button class="modal-x" id="modal-x">✕</button></div>
        ${rows}
      </div></div>`;
    const cleanup = trapModal(() => close());
    const close = () => { cleanup(); host.innerHTML = ""; };
    $("#modal-x").addEventListener("click", close);
    $("#modal-back").addEventListener("click", (e) => { if (e.target.id === "modal-back") close(); });
    $("#modal-x").focus();
  }

  // ===== Init =====
  applyTheme();
  applyMute();
  applyAccent();
  applyFontScale();
  applyLang();
  renderNotes();
  rebuildFlashDeck();
  renderTopicList();
  renderDashboard();
  $("#data-export").addEventListener("click", () => {
    const payload = { app: "az104-prep", progress, exam: localStorage.getItem(EXAM_KEY) || null };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    // Same reliable download path as the score card: anchor in the DOM and a
    // deferred revoke, so Firefox doesn't ignore it and Chrome doesn't cancel it.
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "az104-progress.json";
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
    toast(t("data.exported"), '<svg class="ic toast-svg" aria-hidden="true"><use href="#i-shield"/></svg>');
  });
  $("#data-import").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    // Guard against oversized/binary files before reading the whole thing in.
    if (file.size > 2 * 1024 * 1024) { noticeModal({ title: t("data.badtitle"), body: t("data.badfile") }); return; }
    const reader = new FileReader();
    reader.onerror = () => noticeModal({ title: t("data.badtitle"), body: t("data.badfile") });
    reader.onload = async () => {
      let data;
      try { data = JSON.parse(reader.result); } catch { data = null; }
      // Validate shape: our marker, a plain-object progress, and (if present) a
      // string exam blob. Reject anything else rather than trusting the file.
      const validProgress = data && typeof data.progress === "object" && !Array.isArray(data.progress);
      const validExam = data && (data.exam == null || typeof data.exam === "string");
      if (!data || data.app !== "az104-prep" || !validProgress || !validExam) {
        noticeModal({ title: t("data.badtitle"), body: t("data.badfile") });
        return;
      }
      if (!(await confirmModal({ title: t("data.confirmtitle"), body: t("data.confirm"), ok: t("data.import"), danger: true }))) return;
      localStorage.setItem(STORE_KEY, JSON.stringify(data.progress));
      if (data.exam) localStorage.setItem(EXAM_KEY, data.exam);
      else localStorage.removeItem(EXAM_KEY);
      await noticeModal({ title: t("data.donetitle"), body: t("data.imported") });
      location.reload();
    };
    reader.readAsText(file);
  });
  $("#data-reset").addEventListener("click", async () => {
    if (!(await confirmModal({ title: t("data.resettitle"), body: t("data.resetbody"), ok: t("data.reset"), danger: true }))) return;
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(EXAM_KEY);
    location.reload();
  });
  $("#data-install").addEventListener("click", doInstall);
  refreshInstallUI();
  renderExamResume();

  function showBattleSetup() {
    $("#battle-game").style.display = "none";
    $("#battle-result").style.display = "none";
    $("#battle-setup").style.display = "block";
    renderBattleSetup();
  }
  // Challenge links may carry a "&v=" version tag from an older build. There is
  // only one bank, so it is ignored — such a link still opens, it just draws its
  // questions from the current AZ-104 bank.
  function openChallenge() {
    showBattleSetup();
    showView("battle");
  }
  if (parseChallengeHash()) {
    openChallenge();
  } else {
    renderBattleSetup();
    const vm = location.hash.match(/view=(\w+)/);
    if (vm && document.querySelector("#view-" + vm[1])) showView(vm[1]);
  }
  window.addEventListener("hashchange", () => {
    if (!battle && parseChallengeHash()) openChallenge();
  });

  // Self-heal: index.html fetches the bank before app.js runs, so a dropped
  // connection on a cold, uncached first visit leaves the app with no data at
  // all — empty notes, empty flashcards, no practice papers. Pull it in and
  // re-render rather than leave that on screen.
  if (!hasAZQ()) {
    forgetFailedLoads();
    ensureData(lang).then((oks) => {
      if (!oks.every(Boolean)) return;   // offline and uncached: keep the fallback
      applyLang();
      renderNotes();
      renderTopicList();
      rebuildFlashDeck();
      renderBattleSetup();
      renderDashboard();
      renderExamRail();
    });
  }

  // First-run tour: only for genuinely fresh installs, never for existing users.
  if (!progress.onboarded) {
    if (!progress.answered && !progress.exams.length && !progress.planStart) showOnboarding();
    else { progress.onboarded = true; saveProgress(progress); }
  }

  // Scroll reveal: cards fade/slide in when they enter the viewport and fade
  // out when they leave. A MutationObserver keeps re-rendered cards covered.
  if (window.matchMedia("(prefers-reduced-motion: no-preference)").matches && "IntersectionObserver" in window) {
    const revealIO = new IntersectionObserver(
      (entries) => entries.forEach((en) => en.target.classList.toggle("vis", en.isIntersecting)),
      { threshold: 0.05 }
    );
    const watchReveals = () => {
      document.querySelectorAll("main .card, main .acc-item").forEach((el) => {
        if (el.dataset.rv) return;
        el.dataset.rv = "1";
        el.classList.add("reveal");
        revealIO.observe(el);
      });
    };
    watchReveals();
    new MutationObserver(watchReveals).observe(document.querySelector("main"), { childList: true, subtree: true });
  }


  // ===== Ask Azure: offline lookup =====
  // Retrieval, not generation: every answer is a real passage from the notes,
  // flashcards, glossary or a question explanation, so it works with no network
  // and cannot invent Azure behaviour that isn't in the app. Rebuilt when the
  // syllabus or language changes, as all three sources are language-aware.
  let askIndex = null;
  let askIndexKey = "";

  const askStrip = (h) => String(h == null ? "" : h)
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ").trim();

  function buildAskIndex() {
    const out = [];
    // Notes are long; split each section on its <h4> subheadings so a hit points
    // at the paragraph that answers the question rather than the whole chapter.
    dNotes().forEach((sec, si) => {
      const body = String(sec.body || "");
      const parts = body.split(/<h4[^>]*>/i);
      const lead = askStrip(parts[0]);
      if (lead) out.push({ kind: "note", sec: si, secTitle: sec.title, title: sec.title, text: lead });
      parts.slice(1).forEach((chunk) => {
        const close = chunk.search(/<\/h4>/i);
        const heading = askStrip(close < 0 ? "" : chunk.slice(0, close));
        const text = askStrip(close < 0 ? chunk : chunk.slice(close + 5));
        if (heading || text) out.push({ kind: "note", sec: si, secTitle: sec.title, title: heading || sec.title, text });
      });
    });
    dGlossary().forEach((g, i) => out.push({
      kind: "def", i, title: askStrip(g.t),
      // `text` is what the search sees, so the nuance is indexed too and a trap
      // phrase ("watermelon", "feature flag") finds the term it belongs to.
      // `def`/`tip` are kept apart so the two can be rendered as separate blocks.
      text: askStrip(g.d) + (g.x ? " " + askStrip(g.x) : ""),
      def: g.d, tip: g.x || ""
    }));
    dFlashcards().forEach((c, i) => out.push({ kind: "card", i, title: askStrip(c.f), text: askStrip(c.b) }));
    out.forEach((e) => { e.nt = normTxt(e.title); e.nx = normTxt(e.text); });
    return out;
  }


  // ===== Secret commands =====
  // Typed into Ask instead of a search. Pure fun, in the spirit of motherlode —
  // the panel is hidden during exams, practice and battles, so none of this can
  // be used to cheat a score.
  const SECRETS = [
    { re: /^motherl(o|oa)de$/, coins: 1000, ic: "💰",
      m: { en: "Motherlode! 1,000 coins wired straight from the value system. No change request required.",
           es: "¡Motherlode! 1.000 monedas transferidas desde el sistema de valor. Sin solicitud de cambio.",
           pt: "Motherlode! 1.000 moedas transferidas do sistema de valor. Sem pedido de mudança." } },
    { re: /^rosebud$/, coins: 50, ic: "🌹",
      m: { en: "Rosebud. 50 coins. The classics never really scale, do they?",
           es: "Rosebud. 50 monedas. Los clásicos nunca escalan del todo, ¿verdad?",
           pt: "Rosebud. 50 moedas. Os clássicos nunca escalam mesmo, pois não?" } },
    { re: /^ka-?ching$/, coins: 100, ic: "🪙",
      m: { en: "Ka-ching. 100 coins. Logged as a standard change — pre-authorized, low risk.",
           es: "Ka-ching. 100 monedas. Registrado como cambio estándar: preautorizado y de bajo riesgo.",
           pt: "Ka-ching. 100 moedas. Registado como mudança padrão: pré-autorizada e de baixo risco." } },
    { re: /^iddqd$/, powerups: 1, ic: "🛡️",
      m: { en: "God mode. Well — Service Desk mode. One of every power-up added to your inventory.",
           es: "Modo dios. Bueno, modo Mesa de Servicio. Un power-up de cada tipo añadido a tu inventario.",
           pt: "Modo deus. Ou melhor, modo Service Desk. Um power-up de cada tipo no teu inventário." } },
    { re: /^(konami|up up down down( left right left right b a)?)$/, coins: 250, ic: "🎮",
      m: { en: "↑↑↓↓←→←→BA — 250 coins. Thirty extra lives were considered out of scope.",
           es: "↑↑↓↓←→←→BA — 250 monedas. Las treinta vidas extra quedaron fuera del alcance.",
           pt: "↑↑↓↓←→←→BA — 250 moedas. As trinta vidas extra ficaram fora do âmbito." } },
    { re: /^xyzzy$/, ic: "🕯️",
      m: { en: "Nothing happens. A hollow voice says: 'raise a change request'.",
           es: "No pasa nada. Una voz hueca dice: «abre una solicitud de cambio».",
           pt: "Nada acontece. Uma voz cava diz: «abre um pedido de mudança»." } },
    { re: /^hello there$/, ic: "🤖",
      m: { en: "General Kenobi. Your incident has been logged with priority 1.",
           es: "General Kenobi. Tu incidente se ha registrado con prioridad 1.",
           pt: "General Kenobi. O teu incidente foi registado com prioridade 1." } },
    { re: /^(42|answer to (life|everything).*)$/, ic: "🌌",
      m: { en: "The answer to life, the universe, and everything. Sadly not to question 12.",
           es: "La respuesta a la vida, el universo y todo lo demás. Lamentablemente no a la pregunta 12.",
           pt: "A resposta para a vida, o universo e tudo mais. Infelizmente não para a pergunta 12." } },
    { re: /^sudo\b.*/, ic: "🖥️",
      m: { en: "You are not in the sudoers file. This incident will be reported — which is, technically, incident management working as designed.",
           es: "No estás en el fichero sudoers. Este incidente será reportado, lo cual es, técnicamente, la gestión de incidentes funcionando como debe.",
           pt: "Não estás no ficheiro sudoers. Este incidente será reportado, o que é, tecnicamente, a gestão de incidentes a funcionar como previsto." } },
    { re: /^(coffee|café|cafe)$/, ic: "☕",
      m: { en: "Brewing… Error 418: I'm a teapot. Escalating to problem management.",
           es: "Preparando… Error 418: soy una tetera. Escalando a gestión de problemas.",
           pt: "A preparar… Erro 418: sou um bule. A escalar para a gestão de problemas." } },
    { re: /^(do a barrel roll|barrel roll)$/, spin: true, ic: "🌀",
      m: { en: "Do a barrel roll! Rolled back successfully. Deployment management would be proud.",
           es: "¡Haz un tonel! Revertido con éxito. La gestión de despliegues estaría orgullosa.",
           pt: "Faz um tonel! Revertido com sucesso. A gestão de implementações ficaria orgulhosa." } },
    { re: /^(why|por qué|porque|porquê)\??$/, ic: "🤔",
      m: { en: "Because the four dimensions demanded it. They always do.",
           es: "Porque las cuatro dimensiones lo exigían. Siempre lo hacen.",
           pt: "Porque as quatro dimensões o exigiram. Exigem sempre." } },
    { re: /^(is this on the exam|esto entra en el examen|isto sai no exame)\??$/, ic: "📝",
      m: { en: "Everything is on the exam. Especially the part you just skipped.",
           es: "Todo entra en el examen. Sobre todo la parte que acabas de saltarte.",
           pt: "Tudo sai no exame. Sobretudo a parte que acabaste de saltar." } },
    { re: /^(azure|az104|az-104|az 104)$/, ic: "🎓",
      m: { en: "Five skill areas, four built-in roles worth memorising, six redundancy options, one exam. You already knew that. Go take a mock.",
           es: "Cinco áreas, cuatro roles integrados que memorizar, seis opciones de redundancia, un examen. Ya lo sabías. Ve a hacer un simulacro.",
           pt: "Cinco áreas, quatro papéis internos a memorizar, seis opções de redundância, um exame. Já sabias. Vai fazer um simulado." } }
  ];

  function askSecret(raw) {
    const q = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ");
    const hit = SECRETS.find((s) => s.re.test(q));
    if (!hit) return null;
    let extra = "";
    if (hit.coins) {
      progress.coins = (progress.coins || 0) + hit.coins;
      extra = `+${hit.coins} ${COIN}`;
    }
    if (hit.powerups) {
      Object.keys(POWERUPS).forEach((k) => {
        if (POWERUPS[k].instant) return;
        progress.inv[k] = (progress.inv[k] || 0) + hit.powerups;
      });
      extra = "+1 " + t("shop.powerups");
    }
    if (hit.coins || hit.powerups) { saveProgress(progress); renderXP(); }
    if (hit.spin) {
      const m = document.querySelector("#modal-host .modal");
      if (m) { m.classList.remove("barrel"); void m.offsetWidth; m.classList.add("barrel"); }
    }
    return { icon: hit.ic, msg: hit.m[lang === "es" ? "es" : isPT() ? "pt" : "en"] || hit.m.en, extra };
  }

  function askEnsureIndex() {
    const key = lang;
    if (!askIndex || askIndexKey !== key) { askIndex = buildAskIndex(); askIndexKey = key; }
    return askIndex;
  }

  // Very small stoplist: question words carry no signal and would otherwise
  // drag in every entry that happens to contain "what" or "the".
  const ASK_STOP = new Set(("what which how why who when where is are the a an of to in on for and or" +
    " que cual cuál como cómo por para el la los las de en y o un una es son" +
    " o que qual como porque para os as do da em e um uma").split(/\s+/));

  function askSearch(raw) {
    const phrase = normTxt(String(raw || "").trim());
    if (phrase.length < 2) return [];
    const terms = phrase.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2 && !ASK_STOP.has(w));
    const idx = askEnsureIndex();
    const scored = [];
    for (const e of idx) {
      let s = 0, matched = 0;
      for (const term of terms) {
        const inT = e.nt.includes(term), inX = e.nx.includes(term);
        if (inT || inX) matched++;
        if (inT) s += 9;
        if (inX) s += 2;
      }
      // A whole-phrase hit is far stronger evidence than scattered words.
      if (phrase.length > 4) {
        if (e.nt.includes(phrase)) s += 40;
        else if (e.nx.includes(phrase)) s += 14;
      }
      if (!s) continue;
      // Require every meaningful term when there is more than one, so
      // "known error" doesn't rank every entry that merely says "error".
      if (terms.length > 1 && matched < terms.length) s *= 0.25;
      // Definitional sources answer "what is X" better than a practice item does.
      s *= e.kind === "def" ? 1.6 : e.kind === "note" ? 1.25 : 1.18;
      scored.push({ e, s });
    }
    scored.sort((a, b) => b.s - a.s || a.e.title.length - b.e.title.length);
    return scored.slice(0, 24).map((x) => x.e);
  }

  function askSnippet(text, rx, want) {
    if (!rx) return text.slice(0, want);
    rx.lastIndex = 0;
    const m = rx.exec(text);
    if (!m) return text.slice(0, want);
    let start = Math.max(0, m.index - Math.floor(want / 3));
    if (start > 0) { const sp = text.indexOf(" ", start); if (sp > -1 && sp - start < 25) start = sp + 1; }
    const cut = text.slice(start, start + want);
    return (start > 0 ? "… " : "") + cut + (start + want < text.length ? " …" : "");
  }

  function askRenderResults(q) {
    const box = $("#ask-results");
    if (!box) return;
    // A secret command takes over the panel instead of searching.
    const secret = askSecret(q);
    if (secret) {
      box.innerHTML = `<div class="ask-secret">
          <span class="ask-secret-ic">${secret.icon}</span>
          <span class="ask-secret-msg">${escapeHtml(secret.msg)}</span>
          ${secret.extra ? `<span class="ask-secret-tag">${secret.extra}</span>` : ""}
        </div>`;
      return;
    }
    const hits = askSearch(q);
    if (!q.trim()) {
      const chips = ["utility", "warranty", "known error", "value stream", "continuous delivery", "service quality"];
      box.innerHTML = `<div class="ask-chips">${chips.map((c) =>
        `<button class="ask-chip" type="button" data-chip="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}</div>`;
      return;
    }
    if (!hits.length) { box.innerHTML = `<div class="empty-state">${escapeHtml(t("ask.none"))}</div>`; return; }
    const rx = noteHlRegex(normTxt(q.trim()));
    const hl = (s) => {
      const safe = escapeHtml(s);
      if (!rx) return safe;
      rx.lastIndex = 0;
      return safe.replace(rx, (mm) => `<mark>${mm}</mark>`);
    };
    // Glossary text is authored in this file, so a tiny <b>/<i> whitelist is
    // safe to render: everything is escaped first and only those two tags are
    // put back, after highlighting has already run on the escaped string.
    // Highlighting earns its keep when you are scanning a long passage for where
    // the match is. It is noise on a title you just typed, and on a definition
    // you are reading as the answer — so `plain` is used for both, and `hl` is
    // reserved for note and flashcard snippets.
    const plain = (str) => escapeHtml(String(str || ""))
      .replace(/&lt;(\/?)(b|i)&gt;/g, "<$1$2>");
    const rich = plain;
    const label = { def: t("ask.def"), note: t("ask.note"), card: t("ask.card") };
    box.innerHTML = hits.slice(0, 12).map((e, i) => {
      // Definitions render whole: the point of the lookup is the full answer.
      if (e.kind === "def") {
        return `
      <div class="ask-hit static def-hit" data-i="${i}">
        <span class="ask-hit-top">
          <span class="ask-kind def">${escapeHtml(label.def)}</span>
          <span class="ask-hit-title">${plain(e.title)}</span>
        </span>
        <span class="ask-snip">${rich(e.def)}</span>
        ${e.tip ? `<span class="ask-tip"><b>${escapeHtml(t("ask.tip"))}</b> ${rich(e.tip)}</span>` : ""}
      </div>`;
      }
      const snip = askSnippet(e.text, rx, 190);
      // Only offer expand when there is genuinely more text behind the snippet;
      // an inert "clickable" card that does nothing on tap reads as broken.
      const truncated = snip.length < e.text.length;
      const interactive = e.kind === "note" || truncated;
      return `
      <${interactive ? "button" : "div"} class="ask-hit${interactive ? "" : " static"}" ${interactive ? 'type="button"' : ""} data-i="${i}">
        <span class="ask-hit-top">
          <span class="ask-kind ${e.kind === "def" ? "def" : e.kind === "card" ? "card" : ""}">${escapeHtml(label[e.kind])}</span>
          <span class="ask-hit-title">${plain(e.title)}</span>
        </span>
        <span class="ask-snip">${hl(snip)}</span>
        ${e.kind === "note" ? `<span class="ask-more">${escapeHtml(t("ask.open"))} \u2192</span>`
          : truncated ? `<span class="ask-more">${escapeHtml(t("ask.showall"))}</span>` : ""}
      </${interactive ? "button" : "div"}>`;
    }).join("");
    box.querySelectorAll(".ask-hit:not(.static)").forEach((el) => {
      el.addEventListener("click", () => {
        const e = hits[+el.dataset.i];
        if (e.kind === "note") { askClose(); askJumpToNote(e); return; }
        // Cards and questions expand in place — the whole passage is the answer.
        const snip = el.querySelector(".ask-snip");
        const more = el.querySelector(".ask-more");
        if (el.classList.toggle("open")) {
          snip.innerHTML = hl(e.text);
          if (more) more.textContent = t("ask.showless");
        } else {
          snip.innerHTML = hl(askSnippet(e.text, rx, 190));
          if (more) more.textContent = t("ask.showall");
        }
      });
    });
  }

  function askJumpToNote(e) {
    showView("notes");
    setTimeout(() => {
      const items = document.querySelectorAll("#notes-acc .acc-item");
      const it = items[e.sec];
      if (!it) return;
      it.classList.add("open");
      const d = it.querySelector("details");
      if (d) d.open = true;
      it.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  let askCleanup = null;
  function askClose() {
    if (askCleanup) { askCleanup(); askCleanup = null; }
    $("#modal-host").innerHTML = "";
  }
  function askOpen() {
    if (!askAllowed()) return;
    modalShell(`
      <div class="ask-modal">
        <div class="modal-head"><h3>${escapeHtml(t("ask.title"))}</h3>
          <button class="modal-x" id="ask-x" aria-label="${escapeHtml(t("common.close"))}">✕</button></div>
        <div class="ask-input-row">
          <input type="search" id="ask-input" class="search-input" autocomplete="off"
                 placeholder="${escapeHtml(t("ask.ph"))}" aria-label="${escapeHtml(t("ask.title"))}">
        </div>
        <p class="ask-hint">${escapeHtml(t("ask.hint"))}</p>
        <div class="ask-results" id="ask-results"></div>
      </div>`);
    askCleanup = trapModal(() => askClose());
    $("#ask-x").addEventListener("click", askClose);
    $("#modal-back").addEventListener("click", (ev) => { if (ev.target.id === "modal-back") askClose(); });
    const input = $("#ask-input");
    let tmr = null;
    input.addEventListener("input", () => { clearTimeout(tmr); tmr = setTimeout(() => askRenderResults(input.value), 110); });
    $("#ask-results").addEventListener("click", (ev) => {
      const chip = ev.target.closest(".ask-chip");
      if (!chip) return;
      input.value = chip.dataset.chip;
      askRenderResults(input.value);
      input.focus();
    });
    askRenderResults("");
    input.focus();
  }

  // Gate: never available on the practice or exam tabs, nor while an exam,
  // simulation, practice run or battle is in progress — otherwise it would be
  // an answer key. showView() re-evaluates on every navigation, which also
  // covers leaving a live exam for another tab and coming back.
  function askAllowed() {
    const v = document.body.dataset.view;
    if (v === "practice" || v === "exam") return false;
    if (typeof exam !== "undefined" && exam) return false;
    if (typeof practice !== "undefined" && practice) return false;
    if (typeof battle !== "undefined" && battle) return false;
    return true;
  }
  function syncAskFab() {
    const fab = $("#ask-fab");
    if (!fab) return;
    const show = askAllowed();
    fab.hidden = !show;
    if (show && !fab.dataset.wired) {
      fab.dataset.wired = "1";
      fab.addEventListener("click", askOpen);
    }
    const lbl = $("#ask-fab-lbl");
    if (lbl) lbl.textContent = t("ask.fab");
    fab.setAttribute("aria-label", t("ask.title"));
    fab.title = t("ask.title");
  }

  // App is ready: gently fade the content in as the first-load splash fades
  // out (a crossfade instead of an abrupt swap), and disarm the failsafe.
  syncAskFab();
  window.__booted = true;
  document.body.classList.add("booted");
  const splash = $("#splash");
  if (splash) { splash.classList.add("off"); setTimeout(() => splash.remove(), 400); }
})();
