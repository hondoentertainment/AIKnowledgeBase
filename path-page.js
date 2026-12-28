/**
 * AI Knowledge Hub — Learning path page
 * Renders the form and the saved plan. The paths come from learning-path.js.
 */
(function () {
  const { GOALS, LEVELS, build, swap, resolve } = window.LearningPath;
  const store = window.ProfileStore;
  const PACES = { 1: "1 step", 2: "2 steps", 3: "3 steps" };
  const CATEGORY_LABELS = {
    tools: "Tool", knowledge: "Read", podcasts: "Podcast", youtube: "Watch",
    training: "Course", dailyWatch: "Newsletter", bleedingEdge: "Tool",
  };

  const $ = (id) => document.getElementById(id);
  const form = $("path-form");
  const plan = $("path-plan");

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  function setHeading(title, lead) {
    $("path-title").textContent = title;
    $("path-lead").textContent = lead;
  }

  /* ---- Form ---- */

  function radios(container, name, options, selected) {
    container.replaceChildren(
      ...Object.entries(options).map(([value, text]) =>
        el("label", { className: "path-choice" },
          el("input", { type: "radio", name, value, checked: value === String(selected), required: true }),
          el("span", { className: "path-choice-text" }, ...[].concat(text))
        )
      )
    );
  }

  /** A shared link carries the choices: path.html?goal=agents&level=2&pace=2 */
  function sharedChoice() {
    const query = new URLSearchParams(location.search);
    const goal = query.get("goal");
    if (!goal || !Object.hasOwn(GOALS, goal)) return null;
    const pick = (name, options, fallback) =>
      Object.hasOwn(options, query.get(name) || "") ? Number(query.get(name)) : fallback;
    return { goal, level: pick("level", LEVELS, 1), pace: pick("pace", PACES, 2) };
  }

  function showForm(choice) {
    const goals = Object.fromEntries(
      Object.entries(GOALS).map(([id, { label, blurb }]) => [id, [el("strong", {}, label), el("small", {}, blurb)]])
    );
    radios($("path-goals"), "goal", goals, choice.goal);
    radios($("path-levels"), "level", LEVELS, choice.level);
    radios($("path-paces"), "pace", PACES, choice.pace);
    setHeading("Get a learning path", "Pick a goal. You get a week-by-week plan from this catalog, with one thing to do at every step.");
    const hasPath = Boolean(savedPath());
    $("path-replace-note").hidden = !hasPath;
    $("path-cancel").hidden = !hasPath;
    form.hidden = false;
    plan.hidden = true;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const choice = { goal: values.get("goal"), level: Number(values.get("level")), pace: Number(values.get("pace")) };
    store.setPath({ ...build(choice, store.getDirectUse()), startedAt: Date.now() });
    history.replaceState(null, "", location.pathname);
    showPlan();
    window.scrollTo({ top: 0 });
  });
  $("path-cancel").addEventListener("click", showPlan);

  /* ---- Plan ---- */

  function savedPath() {
    const path = store.getPath();
    return path && Object.hasOwn(GOALS, path.goal) ? path : null;
  }

  function weekStart(path, week) {
    const date = new Date(path.startedAt);
    date.setDate(date.getDate() + (week - 1) * 7);
    return date;
  }

  function stepRow(step, index) {
    const done = el("input", { type: "checkbox", id: "path-step-" + index, checked: step.done });
    done.addEventListener("change", () => {
      const path = savedPath();
      path.done = path.done.filter((title) => title !== step.title);
      if (done.checked) path.done.push(step.title);
      store.setPath(path);
      showPlan(done.id);
    });

    const swapButton = el("button", { type: "button", className: "path-swap", id: "path-swap-" + index }, "Swap");
    swapButton.setAttribute("aria-label", "Swap " + step.title + " for something similar");
    swapButton.addEventListener("click", () => {
      const path = savedPath();
      const replacement = swap(path, step.title);
      if (!replacement) {
        window.showToast("Nothing similar is left to swap in.");
        return;
      }
      store.setPath(path);
      showPlan(swapButton.id);
      window.showToast("Swapped in " + replacement);
    });

    const label = el("label", { htmlFor: done.id, className: "sr-only" }, "Done: " + step.title);
    return el("li", { className: "path-step" + (step.done ? " done" : "") },
      done, label,
      el("div", { className: "path-step-body" },
        el("span", { className: "path-kind" }, CATEGORY_LABELS[step.category]),
        el("a", { href: step.item.url, target: "_blank", rel: "noopener", className: "path-step-title" }, step.title),
        el("p", { className: "path-task" }, step.task)
      ),
      ...(step.done ? [] : [swapButton])
    );
  }

  function showPlan(focusId) {
    const path = savedPath();
    if (!path) return showForm(sharedChoice() || { goal: "everyday", level: 1, pace: 2 });
    const steps = resolve(path);
    const weeks = steps.length ? steps[steps.length - 1].week : 0;
    const done = steps.filter((step) => step.done).length;
    const format = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

    setHeading(
      GOALS[path.goal].label,
      `${steps.length} steps over ${weeks} ${weeks === 1 ? "week" : "weeks"}. ${GOALS[path.goal].blurb}`
    );
    $("path-progress").max = steps.length || 1;
    $("path-progress").value = done;
    $("path-progress-text").textContent =
      done === steps.length ? "Path finished. Pick the next one below." : `${done} of ${steps.length} done`;

    const rows = steps.map(stepRow);
    $("path-weeks").replaceChildren(
      ...Array.from({ length: weeks }, (_, index) => {
        const week = index + 1;
        return el("section", { className: "path-week" },
          el("h2", {}, `Week ${week}`, el("span", { className: "path-week-date" }, "from " + format.format(weekStart(path, week)))),
          el("ol", {}, ...rows.filter((_, i) => steps[i].week === week))
        );
      })
    );
    form.hidden = true;
    plan.hidden = false;
    if (typeof focusId === "string") {
      const target = $(focusId);
      if (target) target.focus();
    }
  }

  $("path-new").addEventListener("click", () => showForm(savedPath()));

  $("path-share").addEventListener("click", async () => {
    const { goal, level, pace } = savedPath();
    const url = new URL("path.html?" + new URLSearchParams({ goal, level, pace }), location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      window.showToast("Link copied");
    } catch (_) {
      window.prompt("Copy this link:", url);
    }
  });

  /* ---- Calendar file ---- */

  function icsText(text) {
    return text.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  }

  /** Calendar lines longer than 75 bytes must be folded; 60 characters leaves room for accents. */
  function fold(line) {
    return line.replace(/(.{60})(?=.)/gu, "$1\r\n ");
  }

  function icsDate(date) {
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("");
  }

  function calendarFile(path) {
    const steps = resolve(path);
    const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI Knowledge Hub//Learning Path//EN"];
    for (const week of new Set(steps.map((step) => step.week))) {
      const todo = steps.filter((step) => step.week === week);
      const start = weekStart(path, week);
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      lines.push(
        "BEGIN:VEVENT",
        `UID:${path.startedAt}-${path.goal}-week-${week}@ai-knowledge-hub`,
        "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + icsDate(start),
        "DTEND;VALUE=DATE:" + icsDate(end),
        "SUMMARY:" + icsText(`${GOALS[path.goal].label}: ${todo.map((step) => step.title).join(" + ")}`),
        "DESCRIPTION:" + icsText(todo.map((step) => `${step.title}\n${step.task}\n${step.item.url}`).join("\n\n")),
        "END:VEVENT"
      );
    }
    lines.push("END:VCALENDAR", "");
    return lines.map(fold).join("\r\n");
  }

  $("path-calendar").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([calendarFile(savedPath())], { type: "text/calendar" }));
    el("a", { href: url, download: "learning-path.ics" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  window.addEventListener("profile-changed", () => showPlan());

  // A shared link opens the form with its choices, even when a path is already saved.
  const shared = sharedChoice();
  if (shared) showForm(shared);
  else showPlan();
})();
