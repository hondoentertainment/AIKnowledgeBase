/**
 * AI Knowledge Hub — Stack check page
 * Renders the form and the result. The sums are in stack-check.js, the prices in tool-facts.js.
 */
(function () {
  const { CHECKED, JOBS, TOOLS } = window.ToolFacts;
  const { check, encode, decode, clean, fromTitles } = window.StackCheck;
  const store = window.ProfileStore;
  const STALE_DAYS = 90;
  const $ = (id) => document.getElementById(id);
  const toolById = (id) => TOOLS.find((tool) => tool.id === id);

  let stack;

  function el(tag, props, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  }

  const list = new Intl.ListFormat("en");
  const money = (amount) => "$" + (Number.isInteger(amount) ? amount : amount.toFixed(2));
  const names = (subs) => list.format(subs.map((sub) => sub.tool.name));
  const lower = (job) => JOBS[job][0].toLowerCase() + JOBS[job].slice(1);

  /** A shared stack is only saved once the visitor changes something. */
  function changed() {
    store.setStackCheck(stack);
    if (location.search) history.replaceState(null, "", location.pathname);
    renderResult();
  }

  /* ---- Form ---- */

  function renderJobs() {
    $("check-jobs").replaceChildren(...Object.entries(JOBS).map(([job, text]) => {
      const box = el("input", { type: "checkbox", value: job, checked: stack.jobs.includes(job) });
      box.addEventListener("change", () => {
        stack.jobs = Object.keys(JOBS).filter((id) => (id === job ? box.checked : stack.jobs.includes(id)));
        changed();
      });
      return el("label", { className: "path-choice" }, box, el("span", { className: "path-choice-text" }, text));
    }));
  }

  function renderAdd() {
    const left = TOOLS.filter((tool) => !stack.tools.some((item) => item.id === tool.id));
    const groups = Object.entries(JOBS).map(([job, label]) => {
      const tools = left.filter((tool) => Object.entries(tool.jobs).find(([, level]) => level === 2)?.[0] === job ||
        (job === "writing" && !Object.values(tool.jobs).includes(2)));
      return tools.length ? [el("optgroup", { label }, ...tools.map((tool) => el("option", { value: tool.id }, tool.name)))] : [];
    });
    $("check-add").replaceChildren(el("option", { value: "" }, "Add a tool"), ...groups.flat());
  }

  $("check-add").addEventListener("change", (event) => {
    const tool = toolById(event.target.value);
    if (!tool) return;
    const plan = Math.max(0, tool.plans.findIndex(([, price]) => price !== 0));
    stack.tools.push({ id: tool.id, plan, price: tool.plans[plan][1], keep: false });
    renderTools();
    changed();
    $("check-plan-" + tool.id).focus();
  });
  $("check-form").addEventListener("submit", (event) => event.preventDefault());

  function toolRow(item) {
    const tool = toolById(item.id);
    const plan = el("select", { id: "check-plan-" + tool.id },
      ...tool.plans.map(([name, price], index) =>
        el("option", { value: index, selected: index === item.plan }, price ? `${name}, ${money(price)}` : name)));
    plan.setAttribute("aria-label", tool.name + " plan");
    plan.addEventListener("change", () => {
      item.plan = Number(plan.value);
      item.price = tool.plans[item.plan][1];
      renderTools();
      changed();
      $(plan.id).focus();
    });

    const remove = el("button", { type: "button", className: "path-swap" }, "Remove");
    remove.setAttribute("aria-label", "Remove " + tool.name);
    remove.addEventListener("click", () => {
      stack.tools = stack.tools.filter((other) => other !== item);
      renderTools();
      changed();
      $("check-add").focus();
    });

    const fields = [plan];
    if (tool.plans[item.plan][1] !== 0) {
      const price = el("input", { type: "number", min: 0, max: 10000, step: "0.01", inputMode: "decimal", value: item.price ?? "" });
      price.setAttribute("aria-label", `What you pay for ${tool.name} each month, in dollars`);
      price.addEventListener("input", () => {
        item.price = price.value === "" || !price.validity.valid ? null : Number(price.value);
        changed();
      });
      const keep = el("input", { type: "checkbox", checked: item.keep });
      keep.addEventListener("change", () => {
        item.keep = keep.checked;
        changed();
      });
      fields.push(
        el("span", { className: "check-price" }, "$", price, "a month"),
        el("label", { className: "check-keep" }, keep, "Always keep", el("span", { className: "sr-only" }, " " + tool.name))
      );
    }

    const source = el("a", { href: tool.source, target: "_blank", rel: "noopener" }, "Price source");
    source.setAttribute("aria-label", "Price source for " + tool.name);
    return el("li", { className: "check-tool" },
      el("div", { className: "check-tool-head" }, el("strong", {}, tool.name), remove),
      el("div", { className: "check-tool-fields" }, ...fields),
      el("p", { className: "path-note" }, tool.note ? tool.note + " " : "", source));
  }

  function renderTools() {
    $("check-tools").replaceChildren(...stack.tools.map(toolRow));
    renderAdd();
  }

  /* ---- Result ---- */

  function dropList(plan) {
    return el("ul", {}, ...plan.why.map(({ sub, covered }) => {
      const byTool = new Map();
      for (const { job, by } of covered) {
        const start = `${by.tool.name} ${by.skills[job] === 2 ? "covers" : "can handle"} `;
        byTool.set(start, [...(byTool.get(start) || []), `“${lower(job)}”`]);
      }
      const reason = covered.length
        ? [...byTool].map(([start, jobs]) => start + list.format(jobs) + ".").join(" ")
        : "It does none of the jobs you picked.";
      return el("li", {}, el("strong", {}, `Drop ${sub.tool.name}${sub.price ? " (" + money(sub.price) + ")" : ""}. `), reason);
    }));
  }

  function planCard(title, lead, plan, result) {
    const saved = result.total - plan.total;
    return el("div", { className: "check-plan" },
      el("h2", {}, title),
      el("p", {}, saved > 0 ? `${money(plan.total)} a month. Saves ${money(saved)} a month, ${money(saved * 12)} a year.` : "Costs the same, with fewer accounts."),
      el("p", { className: "path-note" }, lead),
      dropList(plan));
  }

  function jobRow({ job, main, also, options }) {
    let text;
    if (main.length || also.length) {
      const paidMain = main.filter((sub) => sub.paid);
      text = names(main.length ? main : also) + (main.length ? "" : " (light use)");
      if (paidMain.length > 1) text += `. You pay ${paidMain.length} times for this.`;
      else if (main.length && also.length) text += `. Also included in ${names(also)}.`;
    } else {
      const choices = options.map(({ tool, plan, price }) => (price ? `${tool.name} ${plan} at ${money(price)}` : `${tool.name} (free plan)`));
      text = "Nothing yet. Try " + new Intl.ListFormat("en", { type: "disjunction" }).format(choices) + ".";
    }
    return el("tr", {}, el("th", { scope: "row" }, JOBS[job]), el("td", {}, text));
  }

  function renderResult() {
    const box = $("check-result");
    if (!stack.tools.length && !stack.jobs.length) {
      box.replaceChildren(el("p", { className: "path-note" }, "Pick at least one job and add a tool to see the result."));
      return;
    }
    const result = check(stack);
    const parts = [
      el("p", { className: "check-total", id: "check-total" }, money(result.total) + " a month"),
      el("p", { className: "path-note" }, result.total ? `${money(result.total * 12)} a year at these prices.` : "No paid plans added."),
    ];
    if (result.unknown.length) {
      parts.push(el("p", {}, `Not counted: ${names(result.unknown)}. Type what you pay to include it.`));
    }
    if (stack.jobs.length && stack.tools.length) {
      const { same, lean } = result;
      if (same.dropped.length) {
        parts.push(planCard("Same jobs for less", "Every job you picked keeps a tool made for it. Prefer one that is dropped here? Tick “Always keep” and this works around it.", same, result));
      }
      const leaner = lean.dropped.length > same.dropped.length || lean.total < same.total;
      if (leaner) {
        parts.push(planCard("Cheapest that still works", "For light use. Free plans have limits, so try this for a week before you cancel.", lean, result));
      }
      if (!same.dropped.length && !leaner && result.subs.some((sub) => sub.paid)) {
        parts.push(el("p", { id: "check-no-overlap" }, "No overlap: each paid tool does something the others don’t, or is marked to keep."));
      }
    }
    if (stack.jobs.length) {
      parts.push(el("h2", {}, "Job by job"),
        el("table", { className: "check-jobs-table" }, el("tbody", {}, ...result.jobs.map(jobRow))));
    } else {
      parts.push(el("p", {}, "Pick what you need AI for to see overlaps and gaps."));
    }
    const share = el("button", { type: "button", className: "path-btn", id: "check-share" }, "Copy link to this check");
    share.addEventListener("click", copyLink);
    parts.push(el("div", { className: "path-actions" }, share),
      el("p", { className: "path-note" }, "The link holds your tools and the prices you typed."));
    box.replaceChildren(...parts);
  }

  async function copyLink() {
    const url = new URL("stack-check.html?" + encode(stack), location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      window.showToast("Link copied");
    } catch (_) {
      window.prompt("Copy this link:", url);
    }
  }

  /* ---- Start ---- */

  function load() {
    const fromLink = decode(location.search);
    const saved = store.getStackCheck();
    const owned = fromTitles([...store.getStack(), ...store.getDirectUse()]);
    stack = fromLink || clean(saved || { tools: owned, jobs: ["chat", "writing"] });
    $("check-prefill").hidden = Boolean(fromLink || saved || !owned.length);
    renderJobs();
    renderTools();
    renderResult();
  }

  const checkedOn = new Date(CHECKED + "T12:00:00");
  const date = new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(checkedOn);
  const old = Date.now() - checkedOn > STALE_DAYS * 24 * 60 * 60 * 1000;
  $("check-source").textContent =
    `Prices are for one person, billed monthly in US dollars, before tax, read from the linked pages on ${date}. ` +
    (old ? "That is over three months ago, so check the source before you decide. " : "") +
    "Yearly billing is usually cheaper; type your own price if you pay that way. Which tool suits which job is this site’s judgement.";

  window.addEventListener("profile-changed", load);
  load();
})();
