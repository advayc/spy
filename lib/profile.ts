import { emptyLibrary, originals, safeRoles, type Card, type Category, type Library } from './library';
import {
  clamp,
  clean,
  defaultSettings,
  keyFor,
  maxPlayers,
  newId,
  type Group,
  type Mode,
  type Options,
  type Player,
  type Scheme,
  type Settings,
} from './model';

export interface Profile {
  players: Player[];
  groups: Group[];
  settings: Settings;
  options: Record<Mode, Options>;
  libraries: Record<Mode, Library>;
  history: Record<Mode, Record<string, number>>;
  ads: { total: number; last: number | null; views: number[] };
}

export function freshProfile(): Profile {
  return {
    players: [],
    groups: [],
    settings: defaultSettings,
    options: {
      spy: { category: 'locations', minutes: 5, spies: 1 },
      range: { category: null, minutes: 5, spies: 1 },
    },
    libraries: { spy: emptyLibrary(), range: emptyLibrary() },
    history: { spy: {}, range: {} },
    ads: { total: 0, last: null, views: [] },
  };
}

type Row = Record<string, unknown>;
function row(value: unknown): Row {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Row) : {};
}
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const strings = (value: unknown) => list(value).map(str).filter(Boolean);
const num = (value: unknown, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const bool = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);
const identifier = (value: unknown) => (Object.hasOwn(Object.prototype, str(value)) ? '' : str(value));

export function hex(value: unknown) {
  const s = str(value);
  if (/^#[\da-f]{6}$/i.test(s)) return s;
  if (/^#[\da-f]{3}$/i.test(s))
    return (
      '#' +
      s
        .slice(1)
        .split('')
        .map((c) => c + c)
        .join('')
    );
  return '';
}

function scheme(value: unknown): Scheme[] {
  const item = row(value);
  const name = str(item.name);
  const primary = hex(item.primary),
    secondary = hex(item.secondary),
    accent = hex(item.accent);
  return name && primary && secondary && accent ? [{ name, primary, secondary, accent }] : [];
}

function readSettings(value: unknown): Settings {
  const s = row(value);
  const d = defaultSettings;
  const maxSpies = clamp(num(s.maxSpies, d.maxSpies), 1, maxPlayers - 1);
  return {
    appearance:
      s.appearance === 'system' || s.appearance === 'light' || s.appearance === 'dark'
        ? s.appearance
        : s.darkMode === false
          ? 'light'
          : 'dark',
    colorScheme: scheme(s.colorScheme)[0] ?? d.colorScheme,
    customSchemes: list(s.customSchemes).flatMap(scheme),
    defaultGameMode: s.defaultGameMode === 'range' ? 'range' : 'spy',
    rolesEnabled: bool(s.rolesEnabled, d.rolesEnabled),
    autoStartTimer: bool(s.autoStartTimer, d.autoStartTimer),
    revealOtherSpies: bool(s.revealOtherSpies, d.revealOtherSpies),
    playerPresetsEnabled: bool(s.playerPresetsEnabled, d.playerPresetsEnabled),
    soundEnabled: bool(s.soundEnabled, d.soundEnabled),
    vibrationsEnabled: bool(s.vibrationsEnabled, d.vibrationsEnabled),
    minSpies: clamp(num(s.minSpies, d.minSpies), 1, maxSpies),
    maxSpies,
    topicCooldownHours: clamp(num(s.topicCooldownHours, d.topicCooldownHours), 0, 168),
  };
}

function uniqueName(base: string, taken: Set<string>) {
  let name = base;
  for (let n = 2; taken.has(keyFor(name)); n++) name = base + ' ' + n;
  taken.add(keyFor(name));
  return name;
}

function readPlayers(value: unknown) {
  const players: Player[] = [];
  const taken = new Set<string>();
  for (const p of list(value).map(row)) {
    const base = clean(str(p.name));
    if (!base || players.length === maxPlayers) continue;
    const name = uniqueName(base, taken);
    const id = identifier(p.id);
    players.push({ id: id && !players.some((x) => x.id === id) ? id : newId(), name });
  }
  return players;
}

function readGroups(value: unknown) {
  const groups: Group[] = [];
  const taken = new Set<string>();
  for (const g of list(value).map(row)) {
    const players = readPlayers(g.players);
    const id = identifier(g.id);
    const base = clean(str(g.name));
    if (!base || !players.length) continue;
    groups.push({
      id: id && !groups.some((x) => x.id === id) ? id : newId(),
      name: uniqueName(base, taken),
      players,
    });
  }
  return groups;
}

function readOptions(value: unknown, defaults: Options): Options {
  const o = row(value);
  const count = o.spies ?? o.numspies;
  const category = o.category === undefined ? o.selectedCategory : o.category;
  return {
    category: category === null || category === 'random' ? null : str(category) || defaults.category,
    spies: count === 'random' ? count : clamp(num(count, 1), 1, maxPlayers - 1),
    minutes: clamp(num(o.minutes ?? o.timerDuration, defaults.minutes), 0, 60),
  };
}

function readCategories(value: unknown): Category[] {
  return list(value)
    .map(row)
    .map((c) => ({
      id: str(c.id),
      name: str(c.name),
      icon: str(c.icon) || '⭐',
      useRoles: bool(c.useRoles, true),
    }))
    .filter((c) => c.id && c.name);
}

function readCards(value: unknown, mode: Mode): Card[] {
  return list(value)
    .map(row)
    .flatMap((c) => {
      const id = identifier(c.id),
        category = str(c.category),
        text = str(c.text ?? c.name ?? c.prompt);
      if (!id || !category || !text) return [];
      const card: Card = { id, category, text, roles: strings(c.roles) };
      if (mode === 'range') {
        card.range = str(c.range ?? c.rangePrompt)
          .replace(/^Range:\s*/i, '')
          .trim();
        if (!card.range) return [];
      }
      return [card];
    });
}

function timestamps(value: unknown) {
  return Object.fromEntries(Object.entries(row(value)).map(([id, ts]) => [id, num(ts)]));
}

function readStats(value: unknown): Profile['ads'] {
  const ads = row(value);
  const views = list(ads.views ?? ads.adWatchHistory)
    .map((v) => num(row(v).timestamp ?? v))
    .filter((t) => t > 0);
  return {
    total: Math.max(0, num(ads.total ?? ads.totalAdsWatched)),
    last: num(ads.last ?? ads.lastAdWatchedAt) || null,
    views,
  };
}

export function readProfile(value: unknown): Profile {
  const data = row(value);
  const result = freshProfile();
  result.players = readPlayers(data.players);
  result.groups = readGroups(data.groups);
  result.settings = readSettings(data.settings);
  result.ads = readStats(data.ads);
  for (const mode of ['spy', 'range'] as const) {
    const lib = row(row(data.libraries)[mode]);
    result.libraries[mode] = {
      categories: readCategories(lib.categories),
      cards: readCards(lib.cards, mode),
      hidden: strings(lib.hidden),
      removed: strings(lib.removed),
    };
    result.options[mode] = readOptions(row(data.options)[mode], result.options[mode]);
    result.history[mode] = timestamps(row(data.history)[mode]);
  }
  return result;
}

export const legacyKeys = [
  'settings-storage',
  'game-storage',
  'range-game-storage',
  'player-presets-storage',
  'spy-categories-storage',
  'spy-topics-storage',
  'range-topics-storage',
  'ads-storage',
] as const;
type Legacy = Partial<Record<(typeof legacyKeys)[number], unknown>>;

// Each of these cards had a second copy with a different ID in the same
// category. Match the retained ID exactly so an old collision in a different
// category cannot hide another card that happens to share its numeric prefix.
const mergedCopies: Record<Mode, Map<string, string>> = {
  spy: new Map([
    ['129', '159'],
    ['22', '187'],
    ['18', '188'],
    ['17', '190'],
    ['household_081', 'household_082'],
    ['hobby_020', 'hobby_052'],
    ['food_008', 'food_027'],
    ['food_004', 'food_050'],
    ['animals_004', 'animals_014'],
    ['animals_006', 'animals_038'],
  ]),
  range: new Map([
    ['countries-visited', 'countries-visited-travel'],
    ['tv-shows-watching', 'tv-shows-watching-ent'],
  ]),
};

// v1 stored the entire word list. Several unrelated cards shared an ID, even in
// the same category. Match those by the original role list, which v1 never edited.
function migrateWords(value: unknown): Card[] {
  const words = readCards(value, 'spy');
  if (!words.length) return [];
  const candidates = new Map<string, Card[]>();
  const knownIds = new Set<string>();
  const knownNames = new Set<string>();
  for (const card of originals.spy.cards) {
    knownIds.add(card.id);
    knownNames.add(card.category + '/' + keyFor(card.text));
    const key = card.id.split(':')[0] + '/' + card.category;
    if (!candidates.has(key)) candidates.set(key, []);
    candidates.get(key)!.push(card);
  }
  const changes = new Map<string, Card>();
  for (const card of words) {
    const matches = candidates.get(card.id + '/' + card.category);
    if (!matches) {
      // Keep custom words and edits to retired duplicates. A retired ID can
      // still point to an entirely different card in another category.
      if (/^\d{10,}$/.test(card.id) || !knownNames.has(card.category + '/' + keyFor(card.text))) {
        const id = knownIds.has(card.id) ? 'imported-' + card.category + '-' + card.id : card.id;
        changes.set(id, { ...card, id, roles: safeRoles(card.roles) });
      }
      continue;
    }
    const match =
      matches.find((c) => c.roles.join('\n') === card.roles.join('\n')) ??
      matches.find((c) => c.text === card.text) ??
      matches[0];
    if (card.text !== match.text) changes.set(match.id, { ...match, text: card.text });
  }
  return [...changes.values()];
}

export function migrateLegacy(legacy: Legacy, now = Date.now()) {
  const get = (key: keyof Legacy) => row(row(legacy[key]).state);
  const profile = freshProfile();
  const classic = get('game-storage'),
    range = get('range-game-storage');
  profile.settings = readSettings(get('settings-storage'));
  profile.groups = readGroups(get('player-presets-storage').presets);
  profile.ads = readStats(get('ads-storage'));
  const words = readPlayers(classic.players),
    numbers = readPlayers(range.players);
  const rangeFirst = profile.settings.defaultGameMode === 'range';
  const [first, other] = rangeFirst ? [numbers, words] : [words, numbers];
  profile.players = first.length ? first : other;
  const names = (players: Player[]) => players.map((p) => p.name).join('\n');
  if (
    first.length &&
    other.length &&
    names(first) !== names(other) &&
    !profile.groups.some((g) => names(g.players) === names(other))
  ) {
    profile.groups.push({
      id: newId(),
      name: uniqueName(
        rangeFirst ? 'Guess the Spy group' : 'Range Game group',
        new Set(profile.groups.map((group) => keyFor(group.name))),
      ),
      players: other,
    });
  }
  const categories = get('spy-categories-storage'),
    topics = get('spy-topics-storage'),
    questions = get('range-topics-storage');
  profile.libraries.spy.categories = readCategories(categories.customCategories);
  profile.libraries.spy.hidden = strings(categories.deletedBuiltinCategoryIds);
  profile.libraries.spy.cards = migrateWords(topics.topics);
  profile.libraries.range.categories = readCategories(questions.customCategories);
  profile.libraries.range.cards = readCards(questions.customQuestions, 'range');
  const recentlyUsed = {
    spy: timestamps(topics.recentlyUsedTopicTimestamps),
    range: {} as Record<string, number>,
  };
  strings(range.usedQuestionIds)
    .reverse()
    .forEach((id, index) => {
      if (!recentlyUsed.range[id]) recentlyUsed.range[id] = now - index;
    });

  // Deleting an ID used to remove every card sharing it. Keep that behavior on
  // import only. Every subsequent edit or deletion addresses one stable ID.
  for (const mode of ['spy', 'range'] as const) {
    const used = recentlyUsed[mode];
    const deleted = new Set(
      strings(mode === 'spy' ? topics.deletedBuiltinTopicIds : questions.deletedBuiltinQuestionIds),
    );
    const edited = new Set(profile.libraries[mode].cards.map((card) => card.id));
    for (const card of originals[mode].cards) {
      const oldId = card.id.split(':')[0];
      const copy = mergedCopies[mode].get(card.id);
      if (deleted.has(oldId) || (copy && deleted.has(copy) && !edited.has(card.id)))
        profile.libraries[mode].removed.push(card.id);
      const latest = Math.max(used[oldId] ?? 0, copy ? (used[copy] ?? 0) : 0);
      if (latest > 0) profile.history[mode][card.id] = latest;
    }
    for (const id of edited) {
      if (used[id] && !profile.history[mode][id]) profile.history[mode][id] = used[id];
    }
    profile.options[mode] = readOptions(mode === 'spy' ? classic : range, profile.options[mode]);
  }
  return profile;
}
