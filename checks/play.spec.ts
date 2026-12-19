import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tap = (page: Page, name: string) => button(page, name).click();
const checkbox = (page: Page, name: string) => page.getByRole('checkbox', { name, exact: true });
const text = (page: Page, label: string) => page.getByText(label, { exact: true });
const confirm = (page: Page) => page.once('dialog', (dialog) => dialog.accept());

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(button(page, 'Play Guess the Spy')).toBeVisible();
});

test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((error) => error.message)).toEqual([]);
});

async function reveal(page: Page, count: number) {
  const spies = [];
  for (let i = 1; i <= count; i++) {
    const name = 'Player ' + i;
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(text(page, 'You’re the spy')).toHaveCount(0);
    await tap(page, 'Reveal my card');
    const hide = i < count ? 'Hide & pass' : 'Hide & discuss';
    await expect(button(page, hide)).toBeVisible();
    if (await text(page, 'You’re the spy').isVisible()) spies.push(name);
    await tap(page, hide);
  }
  return spies;
}

test('guest game, covered secret, timer, correct vote, rematch and exit', async ({ page }) => {
  await tap(page, 'Play Guess the Spy');
  await tap(page, 'Add 3 guests');
  await tap(page, 'Deal cards');
  await tap(page, 'Reveal my card');
  await expect(button(page, 'Hide & pass')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(button(page, 'Reveal my card')).toBeVisible();
  const spies = await reveal(page, 3);
  expect(spies).toHaveLength(1);
  await tap(page, 'Pause');
  await tap(page, 'Add a minute');
  await expect(page.getByRole('timer')).toHaveText(/^(5:5\d|6:00)$/);
  await tap(page, 'Vote');
  await expect(button(page, 'Reveal results')).toBeDisabled();
  await checkbox(page, spies[0]).click();
  await expect(checkbox(page, spies[0])).toBeChecked();
  await tap(page, 'Reveal results');
  await expect(text(page, 'Players win!')).toBeVisible();
  await tap(page, 'Play again');
  await expect(text(page, 'Round 2')).toBeVisible();
  await expect(button(page, 'Reveal my card')).toBeVisible();
  confirm(page);
  await tap(page, 'End round');
  await expect(button(page, 'Deal cards')).toBeVisible();
  await tap(page, 'Deal cards');
  await expect(text(page, 'Round 1')).toBeVisible();
});

test('range question, untimed play, private vote and a three-way tie', async ({ page }) => {
  await tap(page, 'Play Range Game');
  await tap(page, 'Add 3 guests');
  await tap(page, 'Timer');
  await tap(page, 'Off');
  await tap(page, 'Done');
  await tap(page, 'Deal cards');
  const spies = await reveal(page, 3);
  expect(spies).toHaveLength(1);
  await expect(page.getByRole('timer')).toHaveCount(0);
  await tap(page, 'Show question');
  await tap(page, 'Hide question');
  await tap(page, 'Vote');
  await tap(page, 'Vote privately');
  for (const i of [1, 2, 3]) {
    await tap(page, 'Open my ballot');
    await expect(checkbox(page, 'Player ' + i)).toHaveCount(0);
    const suspect = 'Player ' + ((i % 3) + 1);
    await checkbox(page, suspect).click();
    if (i === 2) {
      await tap(page, 'Hide ballot');
      await tap(page, 'Open my ballot');
      await expect(button(page, 'Cast vote')).toBeDisabled();
      await checkbox(page, suspect).click();
    }
    await tap(page, 'Cast vote');
  }
  await expect(text(page, 'Break the tie')).toBeVisible();
  await checkbox(page, spies[0]).click();
  await expect(checkbox(page, spies[0])).toBeChecked();
  await tap(page, 'Reveal results');
  await expect(text(page, 'Players win!')).toBeVisible();
  await tap(page, 'Home');
  await tap(page, 'Play Guess the Spy');
  await expect(button(page, 'Edit Player 3')).toBeVisible();
});

test('names, groups, last typed player, and restart with roles cleared', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await tap(page, 'Play Guess the Spy');
  const field = page.getByPlaceholder('Enter a name');
  for (const name of ['Alex', 'Sam']) {
    await field.fill(name);
    await tap(page, 'Add player');
  }
  await field.fill(' sam ');
  await expect(button(page, 'Add player')).toBeDisabled();
  await field.fill('Lee');
  await tap(page, 'Add player & deal');
  await tap(page, 'Reveal my card');
  await page.reload();
  await expect(text(page, 'No active round')).toBeVisible();
  await tap(page, 'Set up Guess the Spy');
  await expect(button(page, 'Edit Lee')).toBeVisible();
  await tap(page, 'Groups');
  await page.getByPlaceholder('Group name').fill('Roommates');
  await tap(page, 'Save group');
  confirm(page);
  await tap(page, 'Clear');
  await tap(page, 'Groups');
  await tap(page, 'Load Roommates');
  await tap(page, 'Edit Alex');
  await page.getByLabel('Player name', { exact: true }).fill('Alec');
  await tap(page, 'Save name');
  await expect(button(page, 'Edit Alec')).toBeVisible();
});

test('create, edit, search and play a custom category', async ({ page }) => {
  await tap(page, 'Topic library');
  await tap(page, 'Add category');
  await page.getByPlaceholder('Category name').fill('My campus');
  await tap(page, 'Create category');
  await tap(page, 'My campus');
  await button(page, 'Add word').first().click();
  await page.getByPlaceholder('Word or phrase').fill('Campus café');
  await page.getByPlaceholder('Chef, server, customer').fill('Barista, Spy');
  await expect(button(page, 'Save word')).toBeDisabled();
  await page.getByPlaceholder('Chef, server, customer').fill('Barista, Visitor');
  await tap(page, 'Save word');
  await tap(page, 'Edit Campus café');
  await page.getByPlaceholder('Word or phrase').fill('Coffee stand');
  await tap(page, 'Save word');
  await tap(page, 'Back');
  await page.getByPlaceholder('Search categories and words').fill('coffee stand');
  await expect(button(page, 'Edit Coffee stand')).toBeVisible();
  await tap(page, 'Back');
  await tap(page, 'Play Guess the Spy');
  await tap(page, 'Add 3 guests');
  await tap(page, 'Category');
  await page.getByPlaceholder('Search categories').fill('campus');
  await tap(page, 'My campus');
  await tap(page, 'Deal cards');
  await reveal(page, 3);
  await tap(page, 'Vote');
  confirm(page);
  await tap(page, 'Reveal without voting');
  await expect(text(page, 'Coffee stand')).toBeVisible();
  await expect(text(page, 'Roles revealed')).toBeVisible();
  await tap(page, 'Change setup');
  await expect(button(page, 'Deal cards')).toBeVisible();
});

test('tablet settings, rule limits, theme persistence and help', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1080 });
  await tap(page, 'Settings');
  await expect(text(page, 'Ocean Blue')).toBeVisible();
  await tap(page, 'Light');
  await tap(page, 'Range Game');
  await tap(page, 'Random spy count');
  await tap(page, 'Increase minimum');
  await tap(page, 'Done');
  await tap(page, 'Avoid repeats');
  await page.getByLabel('Hours between repeats').fill('169');
  await expect(button(page, 'Save')).toBeDisabled();
  await tap(page, '1 week');
  await tap(page, 'Save');
  await page.reload();
  await expect(button(page, 'Light')).toHaveAttribute('aria-pressed', 'true');
  await expect(text(page, '2 to 3 spies')).toBeVisible();
  await expect(text(page, 'For 168 hours')).toBeVisible();
  await tap(page, 'How to play');
  await expect(text(page, 'Show the question')).toBeVisible();
  await tap(page, 'Guess the Spy');
  await expect(text(page, 'Listen for a bluff')).toBeVisible();
});
