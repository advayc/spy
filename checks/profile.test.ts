import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cardError,
  compileLibrary,
  emptyLibrary,
  originals,
  removeCard,
  removeCategory,
  restoreCategory,
  safeRoles,
  upsert,
} from '@/lib/library';
import { addGuests, keyFor } from '@/lib/model';
import { freshProfile, migrateLegacy, readProfile } from '@/lib/profile';
import { createGameStore, storageKey } from '@/stores/game-store';

for (const mode of ['spy', 'range'] as const) {
  const catalogue = compileLibrary(mode, emptyLibrary());
  test(mode + ' has unique, usable and reachable cards', () => {
    const { categories, cards, byCategory } = catalogue;
    assert.equal(cards.length, originals[mode].cards.length);
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
    assert.equal(new Set(categories.map((c) => c.id)).size, categories.length);
    for (const items of byCategory.values()) {
      assert.ok(items.length);
      assert.equal(new Set(items.map((c) => keyFor(c.text))).size, items.length);
      for (const card of items) {
        assert.equal(cardError(mode, card, catalogue), null, card.id);
        assert.deepEqual(safeRoles(card.roles), card.roles, card.id);
      }
    }
  });

  test(
    mode +
      ' removes a single entry, excludes hidden categories from the mix and can restore without deleting personal cards',
    () => {
      const [item] = catalogue.cards;
      const custom = { ...item, id: 'my-card', text: 'New card' };
      const deleted = removeCard(mode, { ...emptyLibrary(), cards: [custom] }, item.id);
      const lib = compileLibrary(mode, deleted);
      assert.ok(!lib.cards.some((c) => c.id === item.id));
      assert.equal(lib.cards.length, catalogue.cards.length);
      const hidden = removeCategory(mode, deleted, item.category);
      assert.ok(compileLibrary(mode, hidden).cards.every((c) => c.category !== item.category));
      const restored = restoreCategory(mode, hidden, item.category);
      assert.deepEqual(restored.cards, [custom]);
      assert.equal(compileLibrary(mode, restored).cards.length, catalogue.cards.length + 1);
    },
  );
}

test('editing a personal deck or removing it leaves the other categories intact', () => {
  const school = { id: 'campus', name: 'Campus', icon: '🎓', useRoles: false };
  const cafe = { id: 'card-1', text: 'Campus café', category: school.id, roles: [] };
  const personal = { ...cafe, id: 'personal', category: 'food', text: 'Birthday cake' };
  const cards = upsert([personal], cafe);
  const edits = { ...emptyLibrary(), categories: [school], cards };
  const catalogue = compileLibrary('spy', edits);
  assert.ok(cardError('spy', { ...cafe, id: 'card-2', text: ' CAMPUS   CAFE\u0301 ' }, catalogue));
  const edited = upsert(cards, { ...cafe, text: 'Bookstore' });
  assert.equal(edited.length, 2);
  assert.equal(edited[1].text, 'Bookstore');
  assert.equal(cafe.text, 'Campus café');
  assert.deepEqual(removeCategory('spy', { ...edits, cards: edited }, school.id), {
    ...emptyLibrary(),
    cards: [personal],
  });
});

test('range input checks time, signed amounts, percentages and units without breaking overnight ranges', () => {
  const catalogue = compileLibrary('range', emptyLibrary());
  const [q] = catalogue.cards;
  for (const range of [
    '15 to 25',
    '10–15°C',
    '12:00-1:00',
    '$1-$2',
    '-10 - -1',
    '20–35 km/h',
    '$500–$1,500',
    '−5.6…2.8',
  ]) {
    assert.equal(cardError('range', { ...q, range }, catalogue), null);
  }
  for (const range of [
    '2',
    '',
    '15-10',
    '40–40',
    'none',
    '80%-10%',
    '12:30–12:30',
    '$40–$10',
    '1-2-3',
    '5–5°C',
    '25:00-3:00',
  ])
    assert.ok(cardError('range', { ...q, range }, catalogue));
});

test('legacy profile keeps the two rosters, saved groups, color, edited words, custom ranges and deletion history', () => {
  const apple = originals.spy.cards.find((c) => c.id === '56:movies')!;
  const legacy = migrateLegacy(
    {
      'settings-storage': {
        state: {
          darkMode: false,
          minSpies: 0,
          maxSpies: 15,
          defaultGameMode: 'range',
          colorScheme: { name: 'Mine', primary: '#abc', secondary: '#000', accent: '#ffffff' },
        },
      },
      'game-storage': { state: { players: [{ id: 'a', name: 'Alice' }] } },
      'range-game-storage': {
        state: {
          players: [{ id: 'b', name: 'Bob', isspy: true }],
          selectedCategory: 'Food',
          currentQuestion: { prompt: 'Secret' },
          usedQuestionIds: ['driving-age'],
          numspies: 'random',
          timerDuration: 8,
        },
      },
      'player-presets-storage': {
        state: { presets: [{ id: 'p', name: 'Family', players: [{ id: 'c', name: 'Cam' }] }] },
      },
      'spy-categories-storage': {
        state: {
          customCategories: [{ id: 'school', name: 'School', icon: '🌈' }],
          deletedBuiltinCategoryIds: ['music'],
        },
      },
      'spy-topics-storage': {
        state: {
          topics: [
            { id: '56', category: 'movies', roles: apple.roles, name: 'Changed' },
            { id: '1700000000000', category: 'school', roles: ['Player 1', 'Spy'], name: 'Lunch' },
          ],
          deletedBuiltinTopicIds: ['113'],
          recentlyUsedTopicTimestamps: { '56': 10000 },
        },
      },
      'range-topics-storage': {
        state: {
          customQuestions: [{ id: 'custom_1', category: 'Food', prompt: 'Beans', rangePrompt: 'Range: 1-3' }],
          deletedBuiltinQuestionIds: ['music-genres-liked'],
        },
      },
      'ads-storage': {
        state: { totalAdsWatched: 12, lastAdWatchedAt: 400, adWatchHistory: [{ timestamp: 400 }] },
      },
    },
    50000,
  );
  assert.equal(legacy.settings.appearance, 'light');
  assert.equal(legacy.settings.colorScheme.primary, '#aabbcc');
  assert.equal(legacy.settings.minSpies, 1);
  assert.equal(legacy.settings.maxSpies, 14);
  assert.deepEqual(legacy.players, [{ id: 'b', name: 'Bob' }]);
  assert.equal(legacy.groups[0].name, 'Family');
  assert.equal(legacy.groups[1].players[0].name, 'Alice');
  assert.deepEqual(legacy.options.range, { category: 'Food', spies: 'random', minutes: 8 });
  assert.equal(legacy.libraries.spy.cards[0].id, '56:movies');
  assert.equal(legacy.libraries.spy.cards[0].text, 'Changed');
  assert.deepEqual(legacy.libraries.spy.cards[1].roles, []);
  assert.equal(legacy.libraries.spy.hidden[0], 'music');
  assert.ok(['113', '113:movies'].every((id) => legacy.libraries.spy.removed.includes(id)));
  assert.deepEqual(legacy.libraries.range.removed.sort(), [
    'music-genres-liked',
    'music-genres-liked:preferences',
  ]);
  assert.equal(legacy.libraries.range.cards[0].range, '1-3');
  assert.equal(legacy.history.spy['56:movies'], 10000);
  assert.equal(legacy.history.range['driving-age'], 50000);
  assert.equal(legacy.ads.total, 12);
  assert.deepEqual(readProfile(JSON.parse(JSON.stringify(legacy))), legacy);
});

test('saved groups and the other game roster keep distinct names when v1 allowed duplicates', () => {
  const { groups } = migrateLegacy({
    'player-presets-storage': {
      state: {
        presets: [
          { id: 'a', name: 'Range Game group', players: [{ name: 'Cam' }] },
          { id: 'a', name: 'range    game GROUP', players: [{ name: 'Jo' }] },
        ],
      },
    },
    'game-storage': { state: { players: [{ name: 'Wren' }] } },
    'range-game-storage': { state: { players: [{ name: 'Em' }] } },
  });
  assert.deepEqual(
    groups.map((g) => g.name),
    ['Range Game group', 'range game GROUP 2', 'Range Game group 3'],
  );
  assert.equal(new Set(groups.map((g) => g.id)).size, 3);
  assert.deepEqual(
    groups.map((g) => g.players[0].name),
    ['Cam', 'Jo', 'Em'],
  );
  assert.deepEqual(readProfile({ groups }).groups, groups);
});

test('invalid input is normalized without dropping a player whose name or ID was repeated', () => {
  const data = readProfile({
    players: [null, { id: 'a', name: 'Sam' }, { id: 'a', name: ' sam ' }, { name: '  ' }],
    settings: { colorScheme: {}, maxSpies: -1 },
  });
  assert.equal(data.players.length, 2);
  assert.equal(data.players[1].name, 'sam 2');
  assert.notEqual(data.players[0].id, data.players[1].id);
  assert.equal(data.settings.maxSpies, 1);
  assert.deepEqual(data.settings.colorScheme, {
    name: 'Ocean Blue',
    primary: '#007AFF',
    secondary: '#2196F3',
    accent: '#5AC8FA',
  });
  assert.deepEqual(readProfile(null), freshProfile());
});

test('writes are serialized and never include a private role, clock, ballot or question', async () => {
  const writes: string[] = [];
  const resolvers: (() => void)[] = [];
  const store = createGameStore({
    getItem: async () => null,
    setItem: async (key, value) => {
      assert.equal(key, storageKey);
      writes.push(value);
      await new Promise<void>((resolve) => resolvers.push(resolve));
    },
  });
  const api = store.getState();
  await api.hydrate();
  api.update({ players: addGuests([], 4) });
  api.configure('range', { spies: 2 });
  assert.ok(api.start('range'));
  assert.ok(!api.start('range'));
  api.act({ type: 'role', id: store.getState().profile.players[2].id });
  api.act({ type: 'hideRole', now: 10 });
  assert.equal(writes.length, 1);
  resolvers.shift()!();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(writes.length, 2);
  assert.ok(
    !/isspy|currentQuestion|deadline|tally|roleId|voterId|seen|voted|players":\[\{[^}]*"spy"|rangePrompt/.test(
      writes[1],
    ),
  );
  assert.equal(JSON.parse(writes[1]).options.range.spies, 2);
  assert.ok(writes[1].length < 2500);
  resolvers.shift()!();
  api.exit();
  assert.equal(store.getState().round, null);
});

test('reloads a saved profile once, prunes old video events and retains lifetime totals', async () => {
  const profile = freshProfile();
  const yesterday = Date.now() - 86400000;
  profile.players = addGuests([], 4);
  profile.ads = { last: yesterday, total: 81, views: [yesterday - 10 * 86400000, yesterday] };
  const reads: string[] = [];
  let saved = '';
  const store = createGameStore({
    getItem: async (key) => {
      reads.push(key);
      return JSON.stringify(profile);
    },
    setItem: async (_, value) => {
      saved = value;
    },
  });
  const api = store.getState();
  await Promise.all([api.hydrate(), api.hydrate()]);
  assert.deepEqual(reads, [storageKey]);
  assert.deepEqual(store.getState().profile, profile);
  api.recordAd();
  const updated = readProfile(JSON.parse(saved));
  assert.deepEqual(updated.players, profile.players);
  assert.equal(updated.ads.total, 82);
  assert.deepEqual(updated.ads.views, [yesterday, updated.ads.last]);
});

test('a settings change preserves a damaged snapshot even when it contains valid JSON', async () => {
  const snapshot = freshProfile();
  const cases = [
    { ...snapshot, settings: [] },
    { ...snapshot, players: {} },
    { ...snapshot, libraries: { ...snapshot.libraries, range: { ...emptyLibrary(), cards: 'damaged' } } },
  ];
  for (const data of cases) {
    const writes: string[] = [];
    const store = createGameStore({
      getItem: async () => JSON.stringify(data),
      setItem: async (_, value) => {
        writes.push(value);
      },
    });
    await store.getState().hydrate();
    assert.equal(store.getState().storageIssue, 'read');
    store.getState().settings({ soundEnabled: false });
    assert.deepEqual(writes, []);
  }
});

test('read failure leaves original storage untouched and a write failure can recover', async () => {
  let called = 0;
  const readFailure = createGameStore({
    getItem: async () => '{',
    setItem: async () => {
      called++;
    },
  });
  await readFailure.getState().hydrate();
  readFailure.getState().update({ players: addGuests([], 4) });
  assert.equal(readFailure.getState().storageIssue, 'read');
  assert.equal(called, 0);
  const writeFailure = createGameStore({
    getItem: async () => null,
    setItem: async () => {
      if (!called++) throw Error('disk full');
    },
  });
  await writeFailure.getState().hydrate();
  writeFailure.getState().settings({ soundEnabled: false });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(writeFailure.getState().storageIssue, 'write');
  writeFailure.getState().settings({ soundEnabled: true });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(writeFailure.getState().storageIssue, null);
});

test('an edited copy of a retired duplicate cannot overwrite an unrelated word with the same old ID', () => {
  const profile = migrateLegacy({
    'spy-topics-storage': {
      state: {
        topics: [
          { id: '159', category: 'movies', name: 'Our movie', roles: ['Pilot'] },
          { id: '187', category: 'locations', name: 'Train Station', roles: ['Passenger'] },
        ],
      },
    },
  });
  assert.equal(profile.libraries.spy.cards.length, 1);
  const { cards } = compileLibrary('spy', profile.libraries.spy);
  assert.ok(cards.some((card) => card.category === 'movies' && card.text === 'Our movie'));
  assert.deepEqual(
    cards.find((card) => card.id === '159'),
    originals.spy.cards.find((card) => card.id === '159'),
  );
  assert.equal(cards.filter((card) => card.text === 'Train Station').length, 1);
});

test('merged copies retain the last play and respect deletions without hiding a personal edit', () => {
  const profile = migrateLegacy(
    {
      'spy-topics-storage': {
        state: {
          topics: [{ id: '22', category: 'locations', name: 'Our station', roles: [] }],
          deletedBuiltinTopicIds: ['187', 'hobby_052'],
          recentlyUsedTopicTimestamps: { '22': 7, '187': 15, food_050: 25 },
        },
      },
      'range-topics-storage': { state: { deletedBuiltinQuestionIds: ['countries-visited-travel'] } },
      'range-game-storage': { state: { usedQuestionIds: ['tv-shows-watching-ent'] } },
    },
    100,
  );
  assert.ok(profile.libraries.spy.removed.includes('hobby_020'));
  assert.ok(!profile.libraries.spy.removed.includes('22'));
  assert.equal(profile.history.spy['22'], 15);
  assert.equal(profile.history.spy.food_004, 25);
  assert.ok(profile.libraries.range.removed.includes('countries-visited'));
  assert.equal(profile.history.range['tv-shows-watching'], 100);
});

test('spy limits agree with setup before players have been added', async () => {
  const store = createGameStore({ getItem: async () => null, setItem: async () => {} });
  const api = store.getState();
  await api.hydrate();
  api.configure('spy', { spies: 2 });
  api.update({ players: addGuests([], 3) });
  assert.ok(api.start('spy'));
  assert.equal(store.getState().round?.deal.spyCount, 2);
});

test('characters are distinct and cannot impersonate a spy label or a guest', () => {
  assert.deepEqual(safeRoles([' Driver ', 'DRIVER', 'Spy', 'spies', 'Player 1', 'Impostor', 'Chef']), [
    'Driver',
    'Chef',
  ]);
});

test('an unreadable legacy store does not discard unrelated saves or mutate the v1 keys', async () => {
  const legacy = new Map([
    ['ads-storage', 'invalid'],
    ['game-storage', JSON.stringify({ state: { players: [{ id: 'p', name: 'Marc' }] } })],
  ]);
  const store = createGameStore({
    getItem: async (key) => legacy.get(key) ?? null,
    setItem: async (key, data) => {
      legacy.set(key, data);
    },
  });
  await store.getState().hydrate();
  assert.equal(store.getState().storageIssue, 'legacy');
  assert.equal(store.getState().profile.players[0].name, 'Marc');
  store.getState().settings({ appearance: 'light' });
  assert.equal(JSON.parse(legacy.get(storageKey)!).players[0].name, 'Marc');
  assert.equal(legacy.get('ads-storage'), 'invalid');
});

test('cooldown follows the displayed word even when players change categories', async () => {
  const store = createGameStore({ getItem: async () => null, setItem: async () => {} });
  const api = store.getState();
  await api.hydrate();
  api.update({ players: addGuests([], 3) });
  const custom = { id: 'home', name: 'Home', icon: '🎲', useRoles: false };
  api.editLibrary('spy', {
    ...emptyLibrary(),
    categories: [custom],
    cards: [{ id: 'personal', category: 'home', text: '  AIRPORT ', roles: [] }],
  });
  api.configure('spy', { category: 'home' });
  assert.ok(api.start('spy'));
  const used = store.getState().profile.history.spy;
  assert.ok(used.personal);
  assert.equal(used.personal, used['1']);
  assert.equal(Object.keys(used).length, 2);
});
