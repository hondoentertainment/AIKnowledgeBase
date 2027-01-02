// @ts-check
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const pages = fs.readdirSync(path.join(__dirname, '..')).filter((name) => name.endsWith('.html'));

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('onboarding_completed', '1'));
});

for (const width of [390, 1280]) {
  test(`every page fits a ${width}px window and stays clear of the sidebar`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 844 });
    const problems = [];
    for (const name of pages) {
      await page.goto('/' + name);
      await page.waitForLoadState('load');
      problems.push(...(await page.evaluate(({ name, width }) => {
        const found = [];
        if (document.documentElement.scrollWidth > innerWidth) found.push(name + ' scrolls sideways');
        const nav = document.querySelector('.nav-tabs');
        const main = document.querySelector('.hero, .main, main');
        if (width >= 1024 && nav && main && main.getBoundingClientRect().left < nav.getBoundingClientRect().right) {
          found.push(name + ' is under the sidebar');
        }
        return found;
      }, { name, width })));
    }
    expect(problems).toEqual([]);
  });
}

test('cards can be tapped on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/tools.html');
  await page.locator('#tools-grid .stack-btn, #tools-grid [data-action="stack"]').first().click({ trial: true, timeout: 5000 });
});

test('pages open offline after the first visit', async ({ page, context }) => {
  await page.goto('/index.html');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto('/tools.html');
  await expect(page.locator('#tools-grid .card').first()).toBeVisible();
  await page.goto('/path.html');
  await expect(page.locator('#path-form')).toBeVisible();
  await page.goto('/stack-check.html');
  await expect(page.locator('#check-form')).toBeVisible();
});

test('every file the service worker caches exists', () => {
  const root = path.join(__dirname, '..');
  const source = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const list = source.slice(source.indexOf('const ASSETS'), source.indexOf('];'));
  const assets = [...list.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  expect(assets.length).toBeGreaterThan(40);
  expect(assets.filter((asset) => !fs.existsSync(path.join(root, asset)))).toEqual([]);
  expect(pages.filter((page) => !assets.includes(page))).toEqual([]);
});

test('link check only dates the links that work', () => {
  const { stampVerified } = require('../daily-update-agent.js');
  const line = (url) => `    { title: "A", url: "${url}", lastVerified: "2026-04-04" },`;
  const before = [line('https://up.test'), line('https://down.test')].join('\n');
  const after = stampVerified(before, new Set(['https://up.test']), '2026-12-28').split('\n');
  expect(after[0]).toContain('lastVerified: "2026-12-28"');
  expect(after[1]).toBe(line('https://down.test'));
});
