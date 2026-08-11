/* User guide, loaded on demand from Settings so it costs nothing at boot.
   Rendered into #print-sheet and printed, which is how the syllabus overview
   already works: it needs no network, no extra assets, and the browser's own
   print dialog saves it as a PDF on every platform.
   Authored in English only, like the question bank. app.js falls back to
   APP_GUIDE.en for every language, so a translation can be added later as an
   extra key with the same structure. */
const APP_GUIDE = {
  en: {
    title: "AZ-104 Azure Administrator Exam Prep — User Guide",
    sub: "What the app does, section by section, and how to use it to pass.",
    sections: [
      { h: "1 · What this app is",
        p: ["A self-contained study tool for Microsoft exam AZ-104: Microsoft Azure Administrator. It runs entirely in your browser, works offline once opened, and keeps everything you do on your own device.",
            "It is an unofficial study aid. It is not affiliated with or endorsed by Microsoft, and it is not a substitute for hands-on practice in a real Azure subscription. Every question and explanation is original, written to match the official study guide for AZ-104, Skills measured as of April 17, 2026, rather than to reproduce any exam."],
        ul: ["314 questions in the main bank, tagged by skill area",
             "2 self-contained practice papers of 50 questions each, weighted like the real exam",
             "117 flashcards, 10 study-note sections and a 64-term glossary",
             "Free, offline, no account and no tracking"] },

      { h: "2 · The exam you are preparing for",
        p: ["AZ-104 is 40 to 60 questions in 100 minutes. The pass mark is 700 out of 1000 — a scaled score, not a raw percentage, so questions are not all worth the same and multi-part items give no partial credit. There is no penalty for a wrong answer, so never leave a question blank."],
        ul: ["Question styles: multiple choice, multiple response, drag-and-drop ordering, hot area, build list, and case studies",
             "The repeated-scenario section (\"Does this solution meet the goal?\") does not let you go back — decide each one on its own merits",
             "Skills measured: identities and governance 20-25%, storage 15-20%, compute 20-25%, virtual networking 15-20%, monitoring and maintenance 10-15%",
             "This app's simulator uses 50 questions in 100 minutes with a 35/50 (70%) pass mark — the closest fixed equivalent to the scaled 700"] },

      { h: "3 · Getting started",
        p: ["Open the link and you are studying — there is no account, no sign-up and no password."],
        ul: ["A short introduction runs the first time you open the app",
             "Install it to your device from Settings ▸ Install app for a full-screen, offline copy",
             "Your progress is stored on the device you use — see section 11 to move it to another one",
             "Nothing you do is sent anywhere"] },

      { h: "4 · Home",
        p: ["The dashboard. It shows how far along you are and what to do next, rather than making you decide."],
        ul: ["Questions answered, practice accuracy and best exam score",
             "A chart of your last ten exam attempts against the 35-mark pass line",
             "Readiness: a plain verdict on whether you would pass today, plus your weakest skill area and a button to drill it",
             "Daily and weekly missions, your streak, and shortcuts to the study plan, reward shop and progress insights",
             "The Smart session button picks whatever matters most right now — due flashcards, your weakest area, or your outstanding mistakes"] },

      { h: "5 · Study Notes",
        p: ["The whole skills outline condensed into ten sections, organised the way the exam asks about it rather than the way the documentation is laid out.",
            "Comparison tables cover the pairs that decide most wrong answers: availability sets versus zones, Backup versus Site Recovery, service endpoints versus private endpoints, RBAC versus Policy, and the six storage redundancy options."],
        ul: ["Search across every section, with matches highlighted",
             "An EN ↔ ES / EN ↔ PT glossary of Azure terminology",
             "Print or save the whole set as a cheat sheet from the button at the top",
             "Every wrong answer in practice links straight to the section that explains it"] },

      { h: "6 · Flashcards",
        p: ["117 cards covering the service names, limits and defaults the exam tests directly. Spaced repetition schedules them for you using Leitner boxes, so cards you find hard come back sooner."],
        ul: ["Tap or press Space to flip; swipe left and right on a phone",
             "\"I knew it\" promotes a card, \"Study again\" demotes it",
             "The Learning filter shows only what is due today",
             "The Listen button reads the card aloud"] },

      { h: "7 · Practice by Topic",
        p: ["Untimed quizzes with an explanation after every answer. This is where most of your learning happens."],
        ul: ["Pick a single skill area, a mixed set, or the adaptive Focus mix weighted toward your weakest areas",
             "\"Review my mistakes\" replays the questions you got wrong until you have answered each correctly twice, spaced apart",
             "Mark a lucky guess with \"I guessed\" and it goes back into the review deck even though you scored it right",
             "Star any question to build your own drill list",
             "Keyboard: A-D or 1-4 to answer, Enter for next"] },

      { h: "8 · Exam Simulator",
        p: ["50 questions in 100 minutes, weighted to the published skill percentages, with no feedback until the end.",
            "Five modes: Warm-up (definition-style, 120 minutes), Realistic (the true mix, 100 minutes), Hard mode (scenario and trap questions, 80 minutes), Focus (your wrong answers and weakest areas), and Untimed."],
        ul: ["Flag questions and jump anywhere with the question map",
             "The pace trainer tells you whether you are behind, on or ahead of exam pace",
             "An interrupted attempt is saved and can be resumed",
             "Full review at the end with your answer next to the correct one, a score breakdown by skill area, and per-question timings",
             "The two practice papers are separate, self-contained exams that never affect your XP, coins or history"] },

      { h: "9 · Quiz Battle",
        p: ["Pass-and-play against 1-3 other people on one device, or share a challenge link so everyone answers the same questions."],
        ul: ["Classic: 20 seconds per question with a speed bonus",
             "Lightning: 10 seconds, double bonus",
             "Sudden death: one wrong answer eliminates you, longest streak wins"] },

      { h: "10 · Ask Azure",
        p: ["A search box that answers from the app's own notes, flashcards, glossary and question explanations. It retrieves real passages rather than generating text, so it works offline and cannot invent Azure behaviour that is not in the app.",
            "It is hidden during practice, exams and battles, so it can never be used to look up an answer mid-question."],
        ul: ["Ask a single term (\"NSG\", \"ZRS\", \"private endpoint\") for the sharpest results",
             "Results link straight into the matching notes section"] },

      { h: "11 · Progress, levels and rewards",
        p: ["Correct answers earn XP and coins. XP raises your level and rank; coins buy accent themes, avatars and power-ups in the shop."],
        ul: ["Combo multipliers for consecutive correct answers",
             "13 achievements, daily and weekly missions, and a daily streak",
             "Power-ups: hint, 50/50, skip, streak shield and double coins",
             "Settings ▸ Export data writes a JSON file; Import it on another device to move everything across"] },

      { h: "12 · The 14-day study plan",
        p: ["A day-by-day schedule that walks the notes, clears your due flashcards, drills questions and puts three full simulations in the right places. Tick tasks off as you go; the plan tracks which day you are on."],
        ul: ["Days 1-6: read the notes, 20 questions a day, first warm-up exam",
             "Days 7-11: full simulations, mistake reviews and a hard-mode exam",
             "Days 12-14: final drills, a last realistic exam, then book the real one"] },

      { h: "13 · Settings",
        p: ["Everything is optional and remembered on your device."],
        ul: ["Light and dark theme, text size, sound and vibration",
             "Interface language (English, Spanish, Portuguese) — the study content itself is in English",
             "Download the syllabus overview or this guide as a printable PDF",
             "Export, import or reset your progress"] },

      { h: "14 · Offline and privacy",
        p: ["Once opened, the app is cached on your device and works with no connection at all — on a plane, on the underground, anywhere.",
            "There is no account, no server and no analytics. Your progress never leaves your device unless you export it yourself."] },

      { h: "15 · Keyboard shortcuts",
        ul: ["A-D or 1-4 — choose an answer",
             "Enter — next question",
             "F — flag the current question in an exam",
             "Space — flip a flashcard",
             "? — show the full shortcut list"] },

      { h: "16 · A suggested route",
        p: ["If you only follow one path through the app, follow this one."],
        ul: ["1. Read notes section 1, then take a Realistic exam immediately — a cold baseline tells you where you actually are",
             "2. Work the notes section by section, drilling that skill area in Practice straight after reading it",
             "3. Clear your due flashcards every day. Ten minutes is enough",
             "4. Run \"Review my mistakes\" twice a week until it is empty",
             "5. From day 7, take a full simulation every second day and read every explanation, including the ones you got right",
             "6. Book the exam when your last three simulations are all 80% or better",
             "7. Spend a few hours in a real Azure subscription before exam day — the portal navigation questions are much easier once you have clicked through them yourself"] }
    ]
  }
};
