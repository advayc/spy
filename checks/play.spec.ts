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
    await expect(text(page, 'You’re the spy')).toHaveCount(0);
    await tap(page, 'View role for ' + name);
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(button(page, 'Hide role')).toBeVisible();
    const clue = page.getByText(/^(You’re the spy|Secret word|Your question)$/i);
    await expect(clue).toBeVisible();
    if ((await clue.textContent()) === 'You’re the spy') spies.push(name);
    await tap(page, 'Hide role');
  }
  return spies;
}

for (const mode of ['Guess the Spy', 'Range Game']) {
  test(mode + ' keeps every role a tap away, even after the timer starts', async ({ page }) => {
    await tap(page, 'Play ' + mode);
    await tap(page, 'Add 3 guests');
    await tap(page, 'Deal cards');
    const open = async (index: number) => {
      await tap(page, 'View role for Player ' + index);
      await expect(button(page, 'Hide role')).toBeVisible();
      return page.getByRole('button', { name: /Secret word|You’re the spy|Your question/i }).innerText();
    };
    await expect(page.getByRole('button', { name: /^View role for/ })).toHaveCount(3);
    const original = await open(3);
    await tap(page, 'Close');
    expect(await open(3)).toBe(original);
    await tap(page, 'Hide role');
    await expect(text(page, '1/3 seen')).toBeVisible();
    await open(1);
    await tap(page, 'Hide role');
    await expect(button(page, 'Start timer')).toBeVisible();
    await open(2);
    await tap(page, 'Hide role');
    await expect(button(page, 'Pause')).toBeVisible();
    expect(await open(3)).toBe(original);
    await tap(page, 'Hide role');
    await tap(page, 'Vote');
    await tap(page, 'Keep discussing');
    expect(await open(3)).toBe(original);
    await tap(page, 'Hide role');
    await expect(text(page, '3/3 seen')).toBeVisible();
    await expect(button(page, 'Resume')).toBeVisible();
  });
}

test('a double tap on Hide role cannot open voting or reveal another role', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await tap(page, 'Play Guess the Spy');
  await tap(page, 'Add 3 guests');
  await tap(page, 'Deal cards');
  await tap(page, 'View role for Player 2');
  const target = await button(page, 'Hide role').boundingBox();
  if (!target) throw new Error('Missing Hide role button');
  const touch = () => page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
  // Tap the physical location again after the sheet has disappeared.
  await touch();
  await expect(button(page, 'Hide role')).toHaveCount(0);
  await touch();
  await expect(text(page, '1/3 seen')).toBeVisible();
  await expect(button(page, 'Hide role')).toHaveCount(0);
  await tap(page, 'View role for Player 2');
  await expect(button(page, 'Hide role')).toBeVisible();
});

test('guest game, covered secret, timer, correct vote, rematch and exit', async ({ page }) => {
  await tap(page, 'Play Guess the Spy');
  await tap(page, 'Add 3 guests');
  await tap(page, 'Deal cards');
  await tap(page, 'View role for Player 3');
  await expect(button(page, 'Hide role')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(button(page, 'Hide role')).toHaveCount(0);
  await expect(text(page, '0/3 seen')).toBeVisible();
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
  await expect(text(page, '0/3 seen')).toBeVisible();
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
  for (const i of [2, 3, 1]) {
    await tap(page, 'Vote as Player ' + i);
    await expect(checkbox(page, 'Player ' + i)).toHaveCount(0);
    const suspect = 'Player ' + ((i % 3) + 1);
    await checkbox(page, suspect).click();
    if (i === 2) {
      await tap(page, 'Hide ballot');
      await tap(page, 'Vote as Player ' + i);
      await expect(button(page, 'Cast vote')).toBeDisabled();
      await checkbox(page, suspect).click();
    }
    await tap(page, 'Cast vote');
    if (i !== 1) await expect(button(page, 'Vote as Player ' + i)).toBeDisabled();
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
  await tap(page, 'View role for Lee');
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

test('a long name fits the player grid and role sheet on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await tap(page, 'Play Guess the Spy');
  const name = 'W'.repeat(32);
  await page.getByPlaceholder('Enter a name').fill(name);
  await tap(page, 'Add player');
  await tap(page, 'Add 2 guests');
  const chip = button(page, 'Edit ' + name);
  await expect(chip).toBeVisible();
  expect(await chip.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await tap(page, 'Deal cards');
  const tile = button(page, 'View role for ' + name);
  await expect(tile).toBeVisible();
  expect(await tile.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await tile.click();
  const heading = page.getByRole('heading', { name, exact: true });
  await expect(heading).toBeVisible();
  await expect(heading).toBeInViewport({ ratio: 1 });
  expect(await heading.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await tap(page, 'Hide role');
  await expect(button(page, 'View role for Player 1')).toBeVisible();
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

test('small phone keeps the range question reachable, even after time runs out', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  const base = new Date('2026-10-31T20:00:00Z');
  await page.clock.setFixedTime(base);
  await tap(page, 'Play Range Game');
  await tap(page, 'Add 3 guests');
  await tap(page, 'Deal cards');
  await reveal(page, 3);
  await expect(button(page, 'Show question')).toBeInViewport({ ratio: 0.98 });
  await expect(button(page, 'Vote')).toBeInViewport({ ratio: 0.98 });
  await page.clock.setFixedTime(new Date(base.getTime() + 6 * 60000));
  await expect(text(page, 'Time’s up')).toBeVisible();
  await tap(page, 'Add a minute');
  await expect(page.getByRole('timer')).toHaveText('1:00');
  await tap(page, 'Vote');
  await tap(page, 'Vote privately');
  await tap(page, 'Vote as Player 1');
  await checkbox(page, 'Player 2').click();
  await tap(page, 'Cast vote');
  confirm(page);
  await tap(page, 'Cancel private vote');
  await expect(button(page, 'Show question')).toBeVisible();
  await expect(button(page, 'Resume')).toBeVisible();
});

test('a v1 install upgrades across both games and never restores an active deal', async ({ page }) => {
  await page.evaluate(() => {
    const save = (key: string, state: unknown) =>
      localStorage.setItem(key, JSON.stringify({ state, version: 0 }));
    save('game-storage', {
      players: [
        { id: '1', name: 'Ada' },
        { id: '2', name: 'Mae' },
        { id: '3', name: 'Lou' },
      ],
    });
    save('range-game-storage', {
      players: [{ id: 'a', name: 'Mel', isspy: true }],
      gameStarted: true,
      votes: { a: 1 },
    });
    save('settings-storage', { darkMode: true, autoStartTimer: false, rolesEnabled: false });
    save('spy-categories-storage', {
      customCategories: [{ id: 'our-school', name: 'Our school', icon: '🏫', useRoles: false }],
    });
    save('spy-topics-storage', {
      topics: [
        { id: '1720000000000', name: 'Ice hotel', roles: ['Spy'], category: 'locations' },
        { id: '1720000000001', name: 'The quad', roles: ['Alumnus'], category: 'our-school' },
      ],
    });
  });
  await page.reload();
  await tap(page, 'Topic library');
  await expect(text(page, '1 card · Custom')).toBeVisible();
  await tap(page, 'Our school');
  await tap(page, 'Edit The quad');
  await expect(page.getByPlaceholder('Chef, server, customer')).toHaveCount(0);
  await page.getByPlaceholder('Word or phrase').fill('The courtyard');
  await tap(page, 'Save word');
  await tap(page, 'Back');
  await tap(page, 'Back');
  await tap(page, 'Play Guess the Spy');
  await expect(button(page, 'Edit Ada')).toBeVisible();
  await tap(page, 'Groups');
  await expect(button(page, 'Load Range Game group')).toBeVisible();
  await tap(page, 'Close');
  await tap(page, 'Category');
  await page.getByPlaceholder('Search categories').fill('school');
  await tap(page, 'Our school');
  await expect(page.getByRole('switch', { name: 'Character roles' })).toHaveCount(0);
  await tap(page, 'Deal cards');
  await tap(page, 'View role for Ada');
  await expect(button(page, 'Hide role')).toBeVisible();
  await page.getByText(/^(Secret word|You’re the spy)$/i).click();
  await expect(text(page, '1/3 seen')).toBeVisible();
  await expect(button(page, 'View role for Ada')).toBeEnabled();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('spy-profile-v2')!));
  expect(saved.round).toBeUndefined();
  expect(saved.groups[0].players[0]).toEqual({ id: 'a', name: 'Mel' });
  expect(saved.libraries.spy.cards[0]).toMatchObject({ text: 'Ice hotel', roles: [] });
  expect(saved.libraries.spy.cards[1]).toMatchObject({ text: 'The courtyard', roles: ['Alumnus'] });
  expect(saved.settings.colorScheme.name).toBe('Ocean Blue');
});

test('new range prompts, duplicate protection and restoring an original category', async ({ page }) => {
  await tap(page, 'Topic library');
  await tap(page, 'Range Game');
  await tap(page, 'Life Events');
  await tap(page, 'Add question');
  await page.getByPlaceholder('Ask for a number').fill('How many friends are in this room?');
  const range = page.getByPlaceholder('10–25');
  await range.fill('12-1');
  await expect(button(page, 'Save question')).toBeDisabled();
  await range.fill('1–12');
  await tap(page, 'Save & add another');
  await page.getByPlaceholder('Ask for a number').fill('how many friends are in this room?');
  await range.fill('1–12');
  await expect(text(page, 'Already in this category.')).toBeVisible();
  await tap(page, 'Close');
  await tap(page, 'Edit category');
  confirm(page);
  await tap(page, 'Restore original cards');
  await page.getByPlaceholder('Search questions').fill('friends are in');
  await tap(page, 'Edit How many friends are in this room?');
  confirm(page);
  await tap(page, 'Delete question');
  await expect(text(page, 'No matches')).toBeVisible();
});

test('custom palettes can be saved and removed without resetting other preferences', async ({ page }) => {
  await tap(page, 'Settings');
  await tap(page, 'Light');
  await tap(page, 'Color palette');
  await tap(page, 'Create palette');
  await page.getByPlaceholder('Palette name').fill('Night sky');
  await page.getByLabel('primary color').fill('nope');
  await expect(button(page, 'Save & use')).toBeDisabled();
  await page.getByLabel('primary color').fill('#2255ff');
  await tap(page, 'Save & use');
  await page.reload();
  await expect(text(page, 'Night sky')).toBeVisible();
  await tap(page, 'Color palette');
  confirm(page);
  await tap(page, 'Delete Night sky');
  await tap(page, 'Close');
  await expect(text(page, 'Ocean Blue')).toBeVisible();
  await expect(button(page, 'Light')).toHaveAttribute('aria-pressed', 'true');
  await tap(page, 'Support Spy');
  await expect(text(page, 'Support videos are available in the installed app.')).toBeVisible();
});

test('all 15 players can vote with three suspects and see how many are left', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await tap(page, 'Play Guess the Spy');
  await tap(page, 'Add 3 guests');
  for (let number = 4; number <= 15; number++) await tap(page, 'Add guest');
  await expect(text(page, 'Group full')).toBeVisible();
  await expect(button(page, 'Add guest')).toHaveCount(0);
  await tap(page, 'Spies');
  await tap(page, 'Increase spies');
  await tap(page, 'Increase spies');
  await tap(page, 'Done');
  await tap(page, 'Deal cards');
  const spies = await reveal(page, 15);
  expect(spies).toHaveLength(3);
  await tap(page, 'Vote');
  await expect(button(page, 'Vote privately')).toBeInViewport();
  await expect(text(page, '0 of 3 selected')).toBeInViewport();
  for (const [index, name] of spies.entries()) {
    await checkbox(page, name).click();
    await expect(text(page, index + 1 + ' of 3 selected')).toBeInViewport();
  }
  await tap(page, 'Reveal results');
  await expect(text(page, 'Players win!')).toBeVisible();
  await expect(text(page, 'Caught')).toHaveCount(3);
});
