// @ts-check
const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('onboarding_completed', '1'));
});

/** Ratings and lists live in the active profile, so everything that reports on them must read it there. */
test.describe('Saved progress', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tools.html');
    await expect(page.locator('#tools-grid .card').first()).toBeVisible();
    await page.evaluate(() => {
      const store = window.ProfileStore;
      store.setRating('ChatGPT', 5);
      store.setRating('Claude', 3);
      store.setRating('Product Hunt', 4);
      store.setStack(['ChatGPT']);
    });
  });

  test('dashboard counts ratings, categories and activity', async ({ page }) => {
    await page.goto('/dashboard.html');
    await expect(page.locator('#dash-rated-count')).toHaveText('3');
    await expect(page.locator('#dash-stack-count')).toHaveText('1');
    await expect(page.locator('#dash-avg-rating')).toHaveText('4.0');
    await expect(page.locator('.dash-cat-row', { hasText: 'daily watch' })).toContainText('1/25');
    await expect(page.locator('#dash-activity-feed')).toContainText('Rated ChatGPT 5 stars');
    await expect(page.locator('#dash-activity-feed')).toContainText('Added ChatGPT to stack');
  });

  test('home page recommends items from ratings', async ({ page }) => {
    await page.goto('/index.html');
    await expect(page.locator('#recs-section')).toBeVisible();
    await expect(page.locator('.rec-card')).toHaveCount(6);
    await expect(page.locator('#next-steps-grid')).not.toContainText('Build your stack');
  });
});
