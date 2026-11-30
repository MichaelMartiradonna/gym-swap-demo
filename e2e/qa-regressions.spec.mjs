import { test, expect } from '@playwright/test';

// One regression test per QA bug filed against 2.8.1 (Jira GS-1 to GS-7, qa/bug-reports.md).
// Each test follows the bug's own steps and fails on 2.8.1; all pass on 2.8.2. Runs on desktop and phone.

async function openSeatedCableRowSwaps(page) {
  await page.getByRole('button', { name: 'Replace an exercise' }).click();
  await page.getByRole('button', { name: /Seated cable row/i }).first().click();
  await expect(page.locator('.swap-card')).toBeVisible();
}

async function startWorkout(page, title, text) {
  await page.getByRole('button', { name: 'Use a workout' }).click();
  await page.getByRole('button', { name: 'New workout' }).first().click();
  await page.locator('#workout-title').fill(title);
  await page.locator('#workout-text').fill(text);
  await page.getByRole('button', { name: 'Review exercises', exact: true }).click();
}

// Visible h1/h2 headings in document order, as "H1" / "H2".
const headingOrder = page => page.evaluate(() =>
  [...document.querySelectorAll('h1, h2')].filter(h => h.offsetParent).map(h => h.tagName));

test.describe('QA regressions GS-1 to GS-7 (desktop + phone)', () => {
  test.beforeEach(async ({ page }) => {
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.errors = errors; // checked after each test: no uncaught page errors
    await page.goto('/');
  });

  test.afterEach(async ({ page }) => {
    expect(page.errors).toEqual([]);
  });

  test('GS-1: numbered lines that match nothing stay separate exercises', async ({ page }) => {
    await startWorkout(page, 'QA Messy Workout',
      '1. Seated Cable Row 3x10\n2. Machine Chest Press 3x8\n3. Burpees 3x15\n\n4. Goblet Squat 4x10\n5. Lat Puldown 3x12');
    const workspace = page.locator('#workout-workspace');
    // Five entries; the unmatched two are their own entries, not folded into the previous exercise's notes.
    const values = name => workspace.getByRole('textbox', { name, exact: true }).evaluateAll(fields => fields.map(field => field.value));
    await expect(workspace.getByRole('textbox', { name: 'Exercise name', exact: true })).toHaveCount(5);
    expect(await values('Exercise name')).toEqual(['Seated Cable Row', 'Machine Chest Press', 'Burpees', 'Goblet Squat', 'Lat Puldown']);
    const notes = await values('Original workout notes');
    expect(notes[1]).toBe('3x8');
    expect(notes[3]).toBe('4x10');
  });

  test('GS-2: restoring a hidden favorite brings the favorite back after reload', async ({ page }) => {
    await openSeatedCableRowSwaps(page);
    await expect(page.locator('#result-heading')).toHaveText('Chest-supported dumbbell row');
    await page.getByRole('button', { name: 'Favorite', exact: true }).click();
    await page.locator('#more-options summary').click();
    await page.getByRole('button', { name: /Hide this exercise/ }).click();

    await page.locator('#site-menu summary').click();
    await page.getByRole('button', { name: 'Exercise preferences' }).click();
    await page.getByRole('button', { name: 'Restore Chest-supported dumbbell row' }).click();
    await page.reload();

    await openSeatedCableRowSwaps(page);
    await expect(page.locator('#result-heading')).toHaveText('Chest-supported dumbbell row');
    await expect(page.getByRole('button', { name: 'Remove favorite', exact: true })).toBeVisible();
  });

  test('GS-3: "View original exercise" presses Browse, matching the view', async ({ page }) => {
    await openSeatedCableRowSwaps(page);
    await page.getByRole('button', { name: 'View original exercise: Seated cable row' }).click();
    await expect(page.locator('#result-heading')).toContainText('Seated cable row');
    await expect(page.getByRole('button', { name: 'Browse exercises' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Replace an exercise' })).toHaveAttribute('aria-pressed', 'false');
  });

  test('GS-4: one visible h1, before any h2, in every view', async ({ page }) => {
    const check = async mode => {
      const order = await headingOrder(page);
      expect(order.filter(tag => tag === 'H1'), mode).toHaveLength(1);
      expect(order[0], mode).toBe('H1');
    };
    await check('landing');
    await openSeatedCableRowSwaps(page);
    await check('swap card');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Replace an exercise');
    await page.getByRole('button', { name: 'Use a workout' }).click();
    await check('workout');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Use a workout');
  });

  test('GS-5: one set of equipment labels; no swap while in use; one Undo', async ({ page }) => {
    await openSeatedCableRowSwaps(page);
    await page.getByRole('button', { name: 'Favorite', exact: true }).click(); // an older undoable change
    await page.locator('#equipment-detail summary').click();
    const panel = page.locator('#equipment-editor select').first();
    // The quick "For this candidate" question renders in the card, without an id.
    const quick = page.locator('.swap-card select[data-equipment]:not([id])').first();
    const options = select => select.locator('option').allTextContents();
    expect(await options(panel)).toEqual(['Not checked', 'Available now', 'In use', 'Not at this gym']);
    expect(await options(quick)).toEqual(await options(panel));

    await panel.selectOption('busy');
    await expect(page.getByRole('button', { name: 'Use this swap', exact: true })).toBeDisabled();

    await page.locator('#equipment-editor select').first().selectOption('available');
    await page.getByRole('button', { name: 'Use this swap', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Undo selection' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Undo', exact: true })).toHaveCount(0);
  });

  test('GS-6: tap targets are at least 44px; choice radios have explicit labels', async ({ page }) => {
    const tooSmall = async () => page.evaluate(() => [...document.querySelectorAll('.demo-banner nav a, .card-citation a, .source-content a, .incline-choices label, .equipment-filter-switch')]
      .filter(el => el.offsetParent)
      .map(el => ({ text: el.textContent.trim().slice(0, 30), ...el.getBoundingClientRect().toJSON() }))
      .filter(box => box.height < 44 || box.width < 44));
    expect(await tooSmall()).toEqual([]);
    await openSeatedCableRowSwaps(page);
    await page.locator('#equipment-detail summary').click();
    await page.locator('#source-detail summary').click();
    expect(await tooSmall()).toEqual([]);
    const radios = page.locator('.incline-choices input[type="radio"]');
    expect(await radios.count()).toBeGreaterThan(0);
    for (const radio of await radios.all()) {
      const id = await radio.getAttribute('id');
      expect(id).toBeTruthy();
      await expect(page.locator(`label[for="${id}"]`)).toHaveCount(1);
    }
  });

  test('GS-7: copy and control polish', async ({ page }) => {
    // Singular count in Replace mode.
    await page.getByRole('button', { name: 'Replace an exercise' }).click();
    await expect(page.getByRole('button', { name: 'Leg press 1 alternative', exact: true })).toBeVisible();

    // Escape closes the suggestions, then clears the search.
    await page.getByRole('button', { name: 'Browse exercises' }).click();
    const search = page.getByRole('combobox', { name: /Exercise, movement, or muscle/i });
    await search.fill('row');
    await search.press('Escape');
    await search.press('Escape');
    await expect(search).toHaveValue('');

    // AI starters are disabled in the demo, where live AI is off.
    await openSeatedCableRowSwaps(page);
    await page.locator('#explanation summary').click();
    await expect(page.getByRole('button', { name: 'Torso support' })).toBeDisabled();
    await expect(page.getByText('Live explanations are off here.')).toBeVisible();

    // The list of swaps in Replace mode ends with "Swap another exercise".
    await page.getByRole('button', { name: 'See other swaps' }).click();
    await expect(page.locator('.continue-button')).toHaveText('Swap another exercise');

    // From a workout, one "Back to workout entry" control.
    await page.locator('.continue-button').click();
    await startWorkout(page, 'QA Back Control', 'Seated cable row — 3 x 10');
    await page.locator('[data-workout="use"]').filter({ visible: true }).first().click();
    await page.getByRole('button', { name: 'See alternatives' }).click();
    await expect(page.locator('#result-heading')).toContainText('Swaps for Seated cable row');
    await expect(page.getByRole('button', { name: 'Back to workout entry' })).toHaveCount(1);
  });
});
