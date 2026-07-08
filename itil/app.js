// ITIL 4 Foundation study app logic.
// Progress persisted in localStorage under "itil4-progress".

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);

  const STORE_KEY = "itil4-progress";
  const EXAM_QUESTIONS = 40;
  const EXAM_SECONDS = 60 * 60;
  const PASS_MARK = 26;

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY)) || { answered: 0, correct: 0, exams: [] };
    } catch {
      return { answered: 0, correct: 0, exams: [] };
    }
  }
  function saveProgress(p) {
    localStorage.setItem(STORE_KEY, JSON.stringify(p));
  }
  let progress = loadProgress();

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Shuffle a question's options so the correct answer isn't always first.
  function shuffledQuestion(q) {
    const order = shuffle([0, 1, 2, 3]);
    return {
      t: q.t,
      q: q.q,
      o: order.map((i) => q.o[i]),
      a: order.indexOf(q.a),
      e: q.e
    };
  }

  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // ===== Navigation =====
  function showView(name) {
    document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
    document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === name));
    $("#view-" + name).classList.add("active");
    if (name === "home") renderDashboard();
    window.scrollTo({ top: 0 });
  }
  $("#nav").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-view]");
    if (btn) showView(btn.dataset.view);
  });
  document.querySelectorAll(".menu-card").forEach((c) =>
    c.addEventListener("click", () => showView(c.dataset.goto))
  );

  // ===== Dashboard =====
  function renderDashboard() {
    $("#stat-questions").textContent = QUESTIONS.length;
    $("#stat-answered").textContent = progress.answered;
    $("#stat-accuracy").textContent = progress.answered ? Math.round((100 * progress.correct) / progress.answered) + "%" : "–";
    const best = progress.exams.length ? Math.max(...progress.exams.map((x) => x.score)) : null;
    $("#stat-best").textContent = best !== null ? best + "/40" : "–";

    const hist = $("#exam-history");
    if (!progress.exams.length) {
      hist.innerHTML = "";
      return;
    }
    const rows = progress.exams
      .slice(-5)
      .reverse()
      .map((x) => {
        const pass = x.score >= PASS_MARK;
        return `<div class="tb-row">
          <div class="tb-name">${new Date(x.date).toLocaleDateString()} — ${x.score}/40</div>
          <div class="tb-bar"><div style="width:${(100 * x.score) / 40}%; background:${pass ? "var(--green)" : "var(--red)"}"></div></div>
          <div class="tb-pct" style="color:${pass ? "var(--green)" : "var(--red)"}">${pass ? "PASS" : "FAIL"}</div>
        </div>`;
      })
      .join("");
    hist.innerHTML = `<h3 style="margin-top:14px">Recent exam attempts</h3><div class="topic-breakdown">${rows}</div>`;
  }

  // ===== Study notes =====
  function renderNotes() {
    $("#notes-acc").innerHTML = NOTES.map(
      (n, i) => `
      <div class="acc-item" id="acc-${i}">
        <button class="acc-head" data-acc="${i}">${n.title}<span class="chev">›</span></button>
        <div class="acc-body">${n.body}</div>
      </div>`
    ).join("");
    $("#notes-acc").addEventListener("click", (e) => {
      const head = e.target.closest(".acc-head");
      if (head) $("#acc-" + head.dataset.acc).classList.toggle("open");
    });
  }

  // ===== Flashcards =====
  let flashDeck = shuffle(FLASHCARDS);
  let flashIdx = 0;

  function renderFlash() {
    const c = flashDeck[flashIdx];
    $("#flash-card").classList.remove("flipped");
    // Small delay so the back face content changes after the flip-back starts.
    setTimeout(() => {
      $("#flash-term").textContent = c.f;
      $("#flash-def").textContent = c.b;
    }, 120);
    $("#flash-count").textContent = `Card ${flashIdx + 1} of ${flashDeck.length}`;
  }
  $("#flash-card").addEventListener("click", () => $("#flash-card").classList.toggle("flipped"));
  $("#flash-next").addEventListener("click", () => { flashIdx = (flashIdx + 1) % flashDeck.length; renderFlash(); });
  $("#flash-prev").addEventListener("click", () => { flashIdx = (flashIdx - 1 + flashDeck.length) % flashDeck.length; renderFlash(); });
  $("#flash-shuffle").addEventListener("click", () => { flashDeck = shuffle(FLASHCARDS); flashIdx = 0; renderFlash(); });

  // ===== Practice mode =====
  function renderTopicList() {
    const counts = {};
    QUESTIONS.forEach((q) => { counts[q.t] = (counts[q.t] || 0) + 1; });
    const buttons = Object.keys(TOPICS)
      .map((k) => `<button class="topic-btn" data-topic="${k}"><span>${TOPICS[k]}</span><span class="cnt">${counts[k] || 0} questions</span></button>`)
      .join("");
    $("#topic-list").innerHTML =
      `<button class="topic-btn" data-topic="all"><span><b>🎲 Mixed — all topics</b></span><span class="cnt">${QUESTIONS.length} questions</span></button>` + buttons;
    $("#topic-list").addEventListener("click", (e) => {
      const btn = e.target.closest(".topic-btn");
      if (btn) startPractice(btn.dataset.topic);
    });
  }

  let practice = null;

  function startPractice(topic) {
    const pool = topic === "all" ? QUESTIONS : QUESTIONS.filter((q) => q.t === topic);
    practice = {
      topic,
      questions: shuffle(pool).slice(0, Math.min(10, pool.length)).map(shuffledQuestion),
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
    $("#practice-quiz").innerHTML = `
      <div class="card">
        <div class="q-header">
          <span class="q-progress">Question ${p.idx + 1} / ${p.questions.length} · ${p.correct} correct</span>
          <button class="btn secondary" id="practice-exit">✕ Exit</button>
        </div>
        <div class="progress-bar"><div style="width:${(100 * p.idx) / p.questions.length}%"></div></div>
        <span class="q-topic">${TOPICS[q.t]}</span>
        <div class="q-text">${escapeHtml(q.q)}</div>
        <div class="opts" id="practice-opts">
          ${q.o.map((o, i) => `<button class="opt" data-i="${i}"><span class="letter">${"ABCD"[i]}</span><span>${escapeHtml(o)}</span></button>`).join("")}
        </div>
        <div id="practice-explain"></div>
        <div class="q-actions">
          <span></span>
          <button class="btn" id="practice-next" disabled>${p.idx + 1 === p.questions.length ? "Finish ✓" : "Next →"}</button>
        </div>
      </div>`;

    $("#practice-exit").addEventListener("click", exitPractice);
    $("#practice-next").addEventListener("click", nextPractice);
    $("#practice-opts").addEventListener("click", (e) => {
      const btn = e.target.closest(".opt");
      if (!btn || practice.answered) return;
      answerPractice(parseInt(btn.dataset.i, 10));
    });
  }

  function answerPractice(choice) {
    const p = practice;
    const q = p.questions[p.idx];
    p.answered = true;
    const ok = choice === q.a;
    if (ok) p.correct++;
    progress.answered++;
    if (ok) progress.correct++;
    saveProgress(progress);

    document.querySelectorAll("#practice-opts .opt").forEach((btn) => {
      const i = parseInt(btn.dataset.i, 10);
      btn.disabled = true;
      if (i === q.a) btn.classList.add("correct");
      else if (i === choice) btn.classList.add("wrong");
    });
    $("#practice-explain").innerHTML = `
      <div class="explain ${ok ? "ok" : ""}">
        <b>${ok ? "✅ Correct!" : "❌ Not quite — the answer is " + "ABCD"[q.a] + "."}</b>
        ${escapeHtml(q.e)}
      </div>`;
    $("#practice-next").disabled = false;
  }

  function nextPractice() {
    const p = practice;
    if (p.idx + 1 === p.questions.length) {
      const pct = Math.round((100 * p.correct) / p.questions.length);
      $("#practice-quiz").innerHTML = `
        <div class="card result-hero">
          <h2>Round complete!</h2>
          <div class="big ${pct >= 65 ? "pass" : "fail"}">${p.correct}/${p.questions.length}</div>
          <p class="sub">${pct}% — ${pct >= 80 ? "excellent, exam-ready pace! 🎉" : pct >= 65 ? "you'd pass — keep polishing. 👍" : "keep going, review the notes for this topic. 💪"}</p>
          <div class="q-actions" style="justify-content:center">
            <button class="btn secondary" id="practice-back">Choose topic</button>
            <button class="btn" id="practice-again">Practice again</button>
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
  }

  // ===== Exam simulator =====
  let exam = null;

  function startExam() {
    exam = {
      questions: shuffle(QUESTIONS).slice(0, EXAM_QUESTIONS).map(shuffledQuestion),
      answers: new Array(EXAM_QUESTIONS).fill(null),
      idx: 0,
      secondsLeft: EXAM_SECONDS,
      timer: null
    };
    $("#exam-setup").style.display = "none";
    $("#exam-result").style.display = "none";
    $("#exam-quiz").style.display = "block";
    exam.timer = setInterval(tickExam, 1000);
    renderExamQuestion();
  }

  function tickExam() {
    if (!exam) return;
    exam.secondsLeft--;
    const t = $("#exam-timer");
    if (t) {
      t.textContent = formatTime(exam.secondsLeft);
      t.classList.toggle("low", exam.secondsLeft <= 300);
    }
    if (exam.secondsLeft <= 0) finishExam(true);
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const ss = s % 60;
    return m + ":" + String(ss).padStart(2, "0");
  }

  function renderExamQuestion() {
    const q = exam.questions[exam.idx];
    const chosen = exam.answers[exam.idx];
    const answeredCount = exam.answers.filter((a) => a !== null).length;
    $("#exam-quiz").innerHTML = `
      <div class="card">
        <div class="q-header">
          <span class="q-progress">Question ${exam.idx + 1} / ${EXAM_QUESTIONS} · ${answeredCount} answered</span>
          <span class="timer ${exam.secondsLeft <= 300 ? "low" : ""}" id="exam-timer">${formatTime(exam.secondsLeft)}</span>
        </div>
        <div class="progress-bar"><div style="width:${(100 * answeredCount) / EXAM_QUESTIONS}%"></div></div>
        <div class="q-text">${escapeHtml(q.q)}</div>
        <div class="opts" id="exam-opts">
          ${q.o.map((o, i) => `<button class="opt ${chosen === i ? "selected" : ""}" data-i="${i}"><span class="letter">${"ABCD"[i]}</span><span>${escapeHtml(o)}</span></button>`).join("")}
        </div>
        <div class="q-actions">
          <button class="btn secondary" id="exam-prev" ${exam.idx === 0 ? "disabled" : ""}>← Back</button>
          <div style="display:flex; gap:10px">
            <button class="btn danger" id="exam-finish">Finish exam</button>
            <button class="btn" id="exam-next" ${exam.idx + 1 === EXAM_QUESTIONS ? "disabled" : ""}>Next →</button>
          </div>
        </div>
      </div>`;

    $("#exam-opts").addEventListener("click", (e) => {
      const btn = e.target.closest(".opt");
      if (!btn) return;
      exam.answers[exam.idx] = parseInt(btn.dataset.i, 10);
      document.querySelectorAll("#exam-opts .opt").forEach((b) => b.classList.toggle("selected", b === btn));
      // Auto-advance shortly after selecting, unless on the last question.
      if (exam.idx + 1 < EXAM_QUESTIONS) setTimeout(() => { if (exam) { exam.idx++; renderExamQuestion(); } }, 250);
      else renderExamQuestion();
    });
    $("#exam-prev").addEventListener("click", () => { exam.idx--; renderExamQuestion(); });
    $("#exam-next").addEventListener("click", () => { exam.idx++; renderExamQuestion(); });
    $("#exam-finish").addEventListener("click", () => {
      const unanswered = exam.answers.filter((a) => a === null).length;
      if (unanswered && !confirm(`You still have ${unanswered} unanswered question(s). Finish anyway?`)) return;
      finishExam(false);
    });
  }

  function finishExam(timedOut) {
    clearInterval(exam.timer);
    const questions = exam.questions;
    const answers = exam.answers;
    const score = questions.reduce((n, q, i) => n + (answers[i] === q.a ? 1 : 0), 0);
    const pass = score >= PASS_MARK;

    progress.exams.push({ date: Date.now(), score });
    saveProgress(progress);

    // Per-topic breakdown
    const byTopic = {};
    questions.forEach((q, i) => {
      byTopic[q.t] = byTopic[q.t] || { total: 0, ok: 0 };
      byTopic[q.t].total++;
      if (answers[i] === q.a) byTopic[q.t].ok++;
    });
    const breakdown = Object.keys(byTopic)
      .map((k) => {
        const b = byTopic[k];
        const pct = Math.round((100 * b.ok) / b.total);
        return `<div class="tb-row">
          <div class="tb-name">${TOPICS[k]}</div>
          <div class="tb-bar"><div style="width:${pct}%; background:${pct >= 65 ? "var(--green)" : "var(--red)"}"></div></div>
          <div class="tb-pct">${b.ok}/${b.total}</div>
        </div>`;
      })
      .join("");

    const review = questions
      .map((q, i) => {
        const ok = answers[i] === q.a;
        const yourAnswer = answers[i] === null ? "<i>(not answered)</i>" : escapeHtml(q.o[answers[i]]);
        return `<div class="review-item ${ok ? "ok" : "ko"}">
          <div class="rq">${i + 1}. ${escapeHtml(q.q)}</div>
          ${ok
            ? `<div class="ra good">✔ ${escapeHtml(q.o[q.a])}</div>`
            : `<div class="ra bad">✘ ${yourAnswer}</div><div class="ra good">✔ ${escapeHtml(q.o[q.a])}</div><div class="rex">${escapeHtml(q.e)}</div>`}
        </div>`;
      })
      .join("");

    $("#exam-quiz").style.display = "none";
    $("#exam-result").style.display = "block";
    $("#exam-result").innerHTML = `
      <div class="card result-hero">
        ${timedOut ? '<p class="sub">⏰ Time is up!</p>' : ""}
        <div class="big ${pass ? "pass" : "fail"}">${score}/40</div>
        <span class="badge ${pass ? "pass" : "fail"}">${pass ? "PASS ✓" : "FAIL ✗"}</span>
        <p class="sub">${Math.round((100 * score) / 40)}% — pass mark is 26/40 (65%). ${pass ? "Congratulations! Keep this level and you're ready for the real exam. 🎉" : "Review the explanations below and hit the weak topics in the notes. You'll get there. 💪"}</p>
        <div class="q-actions" style="justify-content:center">
          <button class="btn" id="exam-retry">Take another exam</button>
        </div>
      </div>
      <div class="card">
        <h3>Score by topic</h3>
        <div class="topic-breakdown">${breakdown}</div>
      </div>
      <div class="card">
        <h3>Full review</h3>
        <p class="sub">Incorrect answers show the right option and the explanation.</p>
        ${review}
      </div>`;
    $("#exam-retry").addEventListener("click", startExam);
    exam = null;
    window.scrollTo({ top: 0 });
  }

  $("#exam-start").addEventListener("click", startExam);

  // ===== Init =====
  renderNotes();
  renderFlash();
  renderTopicList();
  renderDashboard();
})();
