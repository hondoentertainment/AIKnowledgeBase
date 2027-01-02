// @ts-check
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('onboarding_completed', '1'));
});

const open = (page, jobs, tools) => page.goto('/stack-check.html?' + new URLSearchParams({ jobs, tools }));
const run = (page, tools, jobs) => page.evaluate(({ tools, jobs }) => {
  const { ToolFacts, StackCheck } = window;
  const stack = { jobs, tools: tools.map(([id, name, price, keep]) => {
    const plan = ToolFacts.TOOLS.find((tool) => tool.id === id).plans.findIndex((p) => p[0] === name);
    return { id, plan, price, keep: Boolean(keep) };
  }) };
  const result = StackCheck.check(stack);
  return {
    total: result.total, same: result.same.total, lean: result.lean.total,
    sameDrops: result.same.dropped.map((sub) => sub.id), leanDrops: result.lean.dropped.map((sub) => sub.id),
    options: result.jobs.map((row) => row.options.map((option) => option.tool.id)),
  };
}, { tools, jobs });

test.describe('Stack check', () => {
  test('tool facts are complete and match the catalog', async ({ page }) => {
    await page.goto('/stack-check.html');
    const problems = await page.evaluate(() => {
      const { JOBS, TOOLS, CHECKED } = window.ToolFacts;
      const titles = window.siteData.tools.map((tool) => tool.title);
      const found = /^\d{4}-\d\d-\d\d$/.test(CHECKED) ? [] : ['bad date'];
      if (new Set(TOOLS.map((tool) => tool.id)).size !== TOOLS.length) found.push('duplicate id');
      for (const tool of TOOLS) {
        if (!tool.source.startsWith('https://')) found.push(tool.id + ' has no source');
        found.push(...tool.catalog.filter((title) => !titles.includes(title)));
        found.push(...Object.keys({ ...tool.jobs, ...tool.free }).filter((job) => !JOBS[job]));
        found.push(...Object.values(tool.from || {}).filter((name) => !tool.plans.some((plan) => plan[0] === name)));
      }
      return found;
    });
    expect(problems).toEqual([]);
  });

  test('finds the cheapest set that keeps every job', async ({ page }) => {
    await page.goto('/stack-check.html');
    const tools = [['chatgpt', 'Plus', 20], ['claude', 'Max', 100], ['copilot', 'Pro', 10], ['midjourney', 'Basic', 10]];
    const result = await run(page, tools, ['chat', 'coding', 'images']);
    expect(result).toMatchObject({ total: 140, same: 30, lean: 20 });
    expect(result.sameDrops).toEqual(['claude', 'copilot']);
    expect(result.leanDrops).toEqual(['claude', 'copilot', 'midjourney']);
  });

  test('matches trying every combination', async ({ page }) => {
    await page.goto('/stack-check.html');
    const wrong = await page.evaluate(() => {
      const { JOBS, TOOLS } = window.ToolFacts;
      let seed = 7;
      const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
      let bad = 0;
      for (let round = 0; round < 150; round++) {
        const jobs = Object.keys(JOBS).filter(() => random(2));
        const tools = TOOLS.filter(() => random(4) === 0).slice(0, 9).map((tool) => {
          const plan = random(tool.plans.length);
          return { id: tool.id, plan, price: tool.plans[plan][1], keep: random(5) === 0 };
        });
        const { subs, same } = window.StackCheck.check({ tools, jobs });
        const level = (set, job) => Math.max(0, ...set.map((sub) => sub.skills[job] || 0));
        let best = Infinity;
        for (let mask = 0; mask < 1 << subs.length; mask++) {
          const set = subs.filter((sub, i) => mask & (1 << i) || sub.keep || !sub.paid || sub.price === null);
          if (jobs.every((job) => level(set, job) >= level(subs, job))) {
            best = Math.min(best, set.reduce((sum, sub) => sum + (sub.price || 0), 0));
          }
        }
        if (Math.abs(best - same.total) > 0.001) bad++;
      }
      return bad;
    });
    expect(wrong).toBe(0);
  });

  test('respects "Always keep" and never drops a tool with an unknown price', async ({ page }) => {
    await page.goto('/stack-check.html');
    const kept = await run(page, [['chatgpt', 'Plus', 20], ['claude', 'Pro', 20, true]], ['chat']);
    expect(kept.sameDrops).toEqual(['chatgpt']);
    const unknown = await run(page, [['gamma', 'Pro', null], ['canva', 'Pro', 18]], ['slides']);
    expect(unknown.sameDrops).toEqual(['canva']);
  });

  test('a job that needs a higher plan is not counted on a lower one', async ({ page }) => {
    await page.goto('/stack-check.html');
    const go = await run(page, [['chatgpt', 'Go', 8], ['copilot', 'Pro', 10]], ['chat', 'coding']);
    expect(go.sameDrops).toEqual([]);
  });

  test('add tools, see the total and the overlap, and keep them after a reload', async ({ page }) => {
    await page.goto('/stack-check.html');
    await page.getByLabel('Add a tool').selectOption('ChatGPT');
    await page.getByLabel('ChatGPT plan').selectOption({ label: 'Plus, $20' });
    await page.getByLabel('Add a tool').selectOption('Claude');
    await expect(page.locator('#check-total')).toHaveText('$40 a month');
    await expect(page.locator('#check-result')).toContainText('Saves $20 a month, $240 a year');
    await page.getByLabel('What you pay for Claude each month, in dollars').fill('17');
    await expect(page.locator('#check-total')).toHaveText('$37 a month');
    await expect(page.locator('#check-result')).toContainText('Drop ChatGPT');
    await page.reload();
    await expect(page.locator('#check-total')).toHaveText('$37 a month');
    await page.getByRole('button', { name: 'Remove ChatGPT' }).click();
    await expect(page.locator('#check-no-overlap')).toBeVisible();
  });

  test('suggests free plans for a job nothing covers', async ({ page }) => {
    await open(page, 'music', 'claude:Pro:20');
    await expect(page.locator('.check-jobs-table')).toContainText('Nothing yet. Try Suno (free plan)');
    await expect(page.locator('#check-result')).toContainText('It does none of the jobs you picked.');
  });

  test('asks for a price it does not know', async ({ page }) => {
    await open(page, 'slides', 'gamma:Pro:');
    await expect(page.locator('#check-result')).toContainText('Not counted: Gamma');
    await page.getByLabel('What you pay for Gamma each month, in dollars').fill('20');
    await expect(page.locator('#check-total')).toHaveText('$20 a month');
  });

  test('starts from saved tools', async ({ page }) => {
    await page.goto('/stack-check.html');
    await page.evaluate(() => window.ProfileStore.setDirectUse(['Cursor', 'Suno']));
    await page.reload();
    await expect(page.locator('#check-prefill')).toBeVisible();
    await expect(page.getByLabel('Grok and X plan')).toBeVisible();
    await expect(page.getByLabel('Suno plan')).toBeVisible();
  });

  test('a shared link opens without replacing the saved check', async ({ page }) => {
    await page.goto('/stack-check.html');
    await page.getByLabel('Add a tool').selectOption('Suno');
    await open(page, 'chat', 'claude:Max:100:k,claude:Pro:20,nope:Pro:5,otter:__proto__:-3');
    await expect(page.locator('#check-total')).toHaveText('$100 a month');
    await expect(page.locator('.check-tool')).toHaveCount(2);
    await page.goto('/stack-check.html');
    await expect(page.locator('#check-total')).toHaveText('$10 a month');
  });

  test('says so when the prices are old', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2028-01-01'));
    await page.goto('/stack-check.html');
    await expect(page.locator('#check-source')).toContainText('over three months ago');
  });
});
