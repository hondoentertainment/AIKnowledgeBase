// @ts-check
const { test, expect } = require('@playwright/test');
const fs = require('fs');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('onboarding_completed', '1'));
});

async function createPath(page, goal = /Build AI agents/) {
  await page.goto('/path.html');
  await page.getByRole('radio', { name: goal }).check();
  await page.getByRole('button', { name: 'Create my path' }).click();
  await expect(page.locator('#path-plan')).toBeVisible();
}

test.describe('Learning path', () => {
  test('every step of every goal is in the catalog', async ({ page }) => {
    await page.goto('/path.html');
    const missing = await page.evaluate(() => {
      const { GOALS, build, resolve } = window.LearningPath;
      return Object.keys(GOALS).flatMap((goal) => {
        const path = build({ goal, level: 1, pace: 2 });
        const found = resolve(path).map((step) => step.title);
        return path.steps.map((step) => step.title).filter((title) => !found.includes(title));
      });
    });
    expect(missing).toEqual([]);
  });

  test('a higher starting level and pace make a shorter path', async ({ page }) => {
    await page.goto('/path.html');
    const weeks = await page.evaluate(() => {
      const { build, resolve } = window.LearningPath;
      return [[1, 1], [1, 3], [3, 3]].map(([level, pace]) => resolve(build({ goal: 'ml', level, pace })).at(-1).week);
    });
    expect(weeks).toEqual([12, 4, 2]);
  });

  test('leaves out tools that are already in use', async ({ page }) => {
    await page.goto('/path.html');
    await page.evaluate(() => window.ProfileStore.setDirectUse(['Google AI Studio']));
    await page.getByRole('radio', { name: /Build AI agents/ }).check();
    await page.getByRole('button', { name: 'Create my path' }).click();
    await expect(page.locator('.path-step')).toHaveCount(11);
    await expect(page.locator('#path-weeks')).not.toContainText('Google AI Studio');
  });

  test('progress survives a reload and shows on the home page', async ({ page }) => {
    await createPath(page);
    await page.getByRole('checkbox', { name: 'Done: Microsoft Generative AI for Beginners' }).check();
    await expect(page.locator('#path-progress-text')).toHaveText('1 of 12 done');
    await page.reload();
    await expect(page.locator('#path-progress-text')).toHaveText('1 of 12 done');
    await page.goto('/index.html');
    await expect(page.locator('#next-steps-grid')).toContainText('Continue your path: Google AI Studio');
  });

  test('swap replaces one step and keeps the rest', async ({ page }) => {
    await createPath(page);
    const titles = page.locator('.path-step-title');
    const before = await titles.allTextContents();
    await page.getByRole('button', { name: /^Swap Google AI Studio/ }).click();
    await expect(titles.nth(1)).not.toHaveText('Google AI Studio');
    const after = await titles.allTextContents();
    expect(after.filter((title, index) => title !== before[index])).toHaveLength(1);
  });

  test('a shared link pre-fills the form and does not replace a saved path', async ({ page }) => {
    await createPath(page);
    await page.goto('/path.html?goal=ml&level=2&pace=3');
    await expect(page.getByRole('radio', { name: /Learn machine learning/ })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Some experience' })).toBeChecked();
    await page.getByRole('button', { name: 'Keep my current path' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build AI agents and apps');
  });

  test('ignores a link with an unknown goal', async ({ page }) => {
    await page.goto('/path.html?goal=constructor&level=99');
    await expect(page.locator('#path-form')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'New to this' })).toBeChecked();
  });

  test('downloads a calendar file with one event per week', async ({ page }) => {
    await createPath(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Add to calendar' }).click();
    const file = fs.readFileSync(await (await download).path(), 'utf8');
    expect(file.match(/BEGIN:VEVENT/g)).toHaveLength(6);
    expect(file.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBeTruthy();
    expect(file.replace(/\r\n /g, '')).toContain('SUMMARY:Build AI agents and apps: Microsoft Generative AI for Beginners');
  });
});
