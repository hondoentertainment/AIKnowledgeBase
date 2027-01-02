/**
 * AI Knowledge Hub — Stack check
 * Works out what a set of AI subscriptions costs, where they overlap and what is
 * missing. No page code here: stack-check-page.js renders it.
 * Depends: tool-facts.js
 */
(function () {
  const { JOBS, TOOLS } = window.ToolFacts;
  const byId = new Map(TOOLS.map((tool) => [tool.id, tool]));
  const planIndex = (tool, name) => tool.plans.findIndex((plan) => plan[0] === name);

  /** How well one plan does each job: { chat: 2, images: 1 }. */
  function skills(tool, plan) {
    if (tool.plans[plan][1] === 0) return tool.free;
    const open = ([job]) => !tool.from || !tool.from[job] || plan >= planIndex(tool, tool.from[job]);
    return Object.fromEntries(Object.entries(tool.jobs).filter(open));
  }

  /** Best score per job across several subscriptions. */
  function coverage(subs, jobs) {
    return Object.fromEntries(jobs.map((job) => [job, Math.max(0, ...subs.map((sub) => sub.skills[job] || 0))]));
  }

  const total = (subs) => subs.reduce((sum, sub) => sum + (sub.price || 0), 0);

  /**
   * The cheapest subscriptions that still do every job at least as well as `needed`.
   * Free plans, tools marked "keep" and tools with no known price always stay. Takes paid tools one
   * at a time and remembers the cheapest way to reach each level of coverage.
   */
  function cheapest(subs, needed) {
    const jobs = Object.keys(needed).filter((job) => needed[job] > 0);
    const fixed = subs.filter((sub) => sub.keep || !sub.paid || sub.price === null);
    const cap = (have, sub) => jobs.map((job, i) => Math.min(needed[job], Math.max(have[i], sub.skills[job] || 0)));
    const start = fixed.reduce(cap, jobs.map(() => 0));
    let best = new Map([[start.join(), { have: start, cost: 0, picked: [] }]]);
    for (const sub of subs.filter((item) => !fixed.includes(item))) {
      const next = new Map(best);
      for (const way of best.values()) {
        const have = cap(way.have, sub);
        const key = have.join();
        const cost = way.cost + sub.price;
        if (!next.has(key) || cost < next.get(key).cost) next.set(key, { have, cost, picked: [...way.picked, sub] });
      }
      best = next;
    }
    const goal = jobs.map((job) => needed[job]).join();
    const { picked } = best.get(goal);
    const kept = subs.filter((sub) => fixed.includes(sub) || picked.includes(sub));
    return { kept, dropped: subs.filter((sub) => !kept.includes(sub)), total: total(kept) };
  }

  /** Ways to fill a job nobody in the stack does: free plans first, then the lowest price. */
  function options(job, ownedIds) {
    return TOOLS.filter((tool) => !ownedIds.includes(tool.id))
      .flatMap((tool) => {
        const plan = tool.plans.findIndex((_, index) => skills(tool, index)[job]);
        if (plan < 0 || tool.plans[plan][1] === null) return [];
        return [{ tool, plan: tool.plans[plan][0], price: tool.plans[plan][1], main: tool.jobs[job] === 2 }];
      })
      .sort((a, b) => b.main - a.main || a.price - b.price)
      .slice(0, 3);
  }

  /**
   * @param {{tools: {id: string, plan: number, price: number|null, keep?: boolean}[], jobs: string[]}} stack
   */
  function check(stack) {
    const subs = stack.tools.map((item) => {
      const tool = byId.get(item.id);
      const paid = tool.plans[item.plan][1] !== 0;
      return { ...item, tool, paid, price: paid ? item.price : 0, skills: skills(tool, item.plan) };
    });
    const now = coverage(subs, stack.jobs);
    const light = Object.fromEntries(Object.entries(now).map(([job, level]) => [job, Math.min(level, 1)]));
    const same = cheapest(subs, now);
    const lean = cheapest(subs, light);

    const jobs = stack.jobs.map((job) => {
      const doing = subs.filter((sub) => sub.skills[job]).sort((a, b) => b.skills[job] - a.skills[job]);
      return {
        job,
        main: doing.filter((sub) => sub.skills[job] === 2),
        also: doing.filter((sub) => sub.skills[job] === 1),
        options: doing.length ? [] : options(job, subs.map((sub) => sub.id)),
      };
    });

    /** Why a dropped tool is not missed: which kept tool takes over each of its jobs. */
    const explain = (plan) => plan.dropped.map((sub) => ({
      sub,
      covered: stack.jobs.filter((job) => sub.skills[job]).map((job) => ({
        job,
        by: plan.kept.filter((other) => other.skills[job]).sort((a, b) => b.skills[job] - a.skills[job])[0],
      })),
    }));

    return {
      subs, jobs,
      total: total(subs),
      unknown: subs.filter((sub) => sub.paid && sub.price === null),
      same: { ...same, why: explain(same) },
      lean: { ...lean, why: explain(lean) },
    };
  }

  /* ---- Links: ?jobs=chat,coding&tools=chatgpt:Plus:20,claude:Pro:20:k ---- */

  function encode(stack) {
    const tools = stack.tools.map(({ id, plan, price, keep }) =>
      [id, byId.get(id).plans[plan][0], price === null ? "" : price, ...(keep ? ["k"] : [])].join(":"));
    return new URLSearchParams({ jobs: stack.jobs.join(","), tools: tools.join(",") }).toString();
  }

  function price(value) {
    const number = Number(value);
    return value !== "" && value != null && Number.isFinite(number) && number >= 0 && number <= 10000 ? number : null;
  }

  /** Reads a saved or shared stack, dropping anything it does not recognise. */
  function clean(stack) {
    const seen = new Set();
    const tools = (stack.tools || []).flatMap((item) => {
      const tool = byId.get(item.id);
      if (!tool || seen.has(item.id)) return [];
      seen.add(item.id);
      const plan = tool.plans[item.plan] ? Number(item.plan) : 0;
      return [{ id: item.id, plan, price: price(item.price), keep: Boolean(item.keep) }];
    });
    return { tools, jobs: Object.keys(JOBS).filter((job) => (stack.jobs || []).includes(job)) };
  }

  function decode(search) {
    const query = new URLSearchParams(search);
    if (!query.has("tools") && !query.has("jobs")) return null;
    const tools = (query.get("tools") || "").split(",").map((part) => {
      const [id, plan, cost, keep] = part.split(":");
      const tool = byId.get(id);
      return { id, plan: tool ? Math.max(0, planIndex(tool, plan)) : 0, price: cost, keep: keep === "k" };
    });
    return clean({ tools, jobs: (query.get("jobs") || "").split(",") });
  }

  /** Subscriptions that match titles the visitor already saved or marked as used. */
  function fromTitles(titles) {
    return TOOLS.filter((tool) => tool.catalog.some((title) => titles.includes(title)))
      .map((tool) => ({ id: tool.id, plan: 0, price: tool.plans[0][1], keep: false }));
  }

  window.StackCheck = { check, skills, encode, decode, clean, fromTitles };
})();
