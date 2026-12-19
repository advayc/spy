import { createStore } from 'zustand/vanilla';
import { beginRound, dealCards, play, type Action, type Round } from '@/lib/game';
import { compileLibrary, type Catalogue, type Library } from '@/lib/library';
import { clamp, minPlayers, type Mode, type Options, type Settings } from '@/lib/model';
import { freshProfile, legacyKeys, migrateLegacy, readProfile, type Profile } from '@/lib/profile';

export const storageKey = 'spy-profile-v2';
interface Storage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

interface State {
  profile: Profile;
  catalogue: Record<Mode, Catalogue>;
  round: Round | null;
  ready: boolean;
  storageIssue: 'read' | 'write' | 'legacy' | null;
  hydrate(): Promise<void>;
  update(changes: Partial<Profile>): void;
  settings(changes: Partial<Settings>): void;
  configure(mode: Mode, changes: Partial<Options>): void;
  editLibrary(mode: Mode, library: Library): void;
  start(mode: Mode, again?: boolean): boolean;
  act(action: Action): void;
  exit(): void;
  recordAd(): void;
}

function build(profile: Profile) {
  return {
    spy: compileLibrary('spy', profile.libraries.spy),
    range: compileLibrary('range', profile.libraries.range),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isSavedLibrary(value: unknown) {
  return (
    isRecord(value) &&
    ['categories', 'cards', 'hidden', 'removed'].every((field) => Array.isArray(value[field]))
  );
}

async function load(storage: Storage) {
  const raw = await storage.getItem(storageKey);
  if (raw !== null) {
    const data = JSON.parse(raw);
    // A syntactically valid but incomplete snapshot must not replace a user's
    // library with a new default deck the next time they tap a setting.
    if (
      !isRecord(data?.settings) ||
      !isSavedLibrary(data.libraries?.spy) ||
      !isSavedLibrary(data.libraries?.range) ||
      !Array.isArray(data.players) ||
      !Array.isArray(data.groups)
    )
      throw Error('Invalid saved profile');
    return { profile: readProfile(data), skippedLegacy: false };
  }
  // Each old store was independent. A malformed ad counter, for example,
  // must not prevent importing a valid roster or a personal word list.
  let skippedLegacy = false;
  const pairs = await Promise.all(
    legacyKeys.map(async (key) => {
      const value = await storage.getItem(key);
      if (value === null) return [key, null] as const;
      try {
        const data = JSON.parse(value);
        if (!isRecord(data?.state)) throw Error('Invalid legacy store');
        return [key, data] as const;
      } catch {
        skippedLegacy = true;
        return [key, null] as const;
      }
    }),
  );
  return { profile: migrateLegacy(Object.fromEntries(pairs)), skippedLegacy };
}

function playableOptions(options: Options, catalogue: Catalogue, count: number) {
  const category = options.category && catalogue.byCategory.has(options.category) ? options.category : null;
  const spies =
    options.spies === 'random' ? options.spies : clamp(options.spies, 1, Math.max(minPlayers, count) - 1);
  return { ...options, category, spies };
}

// One writer prevents slow storage calls from overwriting later edits. Session-only
// state (deals, ballots, votes and clocks) never enters the persisted snapshot.
export function createGameStore(storage: Storage) {
  let hydration: Promise<void> | undefined;
  let writing = false;
  let pending: Profile | null = null;
  const initial = freshProfile();

  return createStore<State>((set, get) => {
    async function save(profile: Profile) {
      if (!get().ready || get().storageIssue === 'read') return;
      pending = profile;
      if (writing) return;
      writing = true;
      while (pending) {
        const current = pending;
        pending = null;
        try {
          await storage.setItem(storageKey, JSON.stringify(current));
          if (get().storageIssue === 'write') set({ storageIssue: null });
        } catch {
          set({ storageIssue: 'write' });
        }
      }
      writing = false;
    }

    async function hydrate() {
      try {
        const { profile, skippedLegacy } = await load(storage);
        const catalogue = build(profile);
        for (const mode of ['spy', 'range'] as const) {
          profile.options[mode] = playableOptions(
            profile.options[mode],
            catalogue[mode],
            profile.players.length,
          );
        }
        set({ profile, catalogue, ready: true, storageIssue: skippedLegacy ? 'legacy' : null });
      } catch {
        // Never overwrite unreadable data with defaults.
        set({ ready: true, storageIssue: 'read' });
      }
    }

    return {
      profile: initial,
      catalogue: build(initial),
      round: null,
      ready: false,
      storageIssue: null,
      hydrate: () => (hydration ??= hydrate()),
      update(changes) {
        const state = get();
        const profile = { ...state.profile, ...changes };
        const catalogue = { ...state.catalogue };
        const options = { ...profile.options };
        for (const mode of ['spy', 'range'] as const) {
          if (profile.libraries[mode] !== state.profile.libraries[mode]) {
            catalogue[mode] = compileLibrary(mode, profile.libraries[mode]);
          }
          if (changes.players || changes.options || changes.libraries) {
            options[mode] = playableOptions(profile.options[mode], catalogue[mode], profile.players.length);
          }
        }
        profile.options = options;
        set({ profile, catalogue });
        void save(profile);
      },
      settings: (changes) => get().update({ settings: { ...get().profile.settings, ...changes } }),
      configure(mode, changes) {
        const { options } = get().profile;
        get().update({ options: { ...options, [mode]: { ...options[mode], ...changes } } });
      },
      editLibrary(mode, library) {
        get().update({ libraries: { ...get().profile.libraries, [mode]: library } });
      },
      start(mode, again = false) {
        const { profile, round, catalogue } = get();
        if (round && (!again || round.phase !== 'results' || round.deal.mode !== mode)) return false;
        const { history, players, options, settings } = profile;
        const now = Date.now();
        const deal = dealCards(
          {
            mode,
            players,
            settings,
            catalogue: catalogue[mode],
            options: options[mode],
            history: history[mode],
          },
          now,
        );
        if (!deal) return false;
        const recent = Object.fromEntries(
          Object.entries(history[mode]).filter(([, ts]) => now - ts < 168 * 3600000),
        );
        // The same prompt can live in different categories. Keep their edits
        // independent while treating repeats like the players see them.
        const keys = catalogue[mode].searchKeys;
        const played = keys.get(deal.card.id);
        for (const [id, text] of keys) if (text === played) recent[id] = now;
        set({ round: beginRound(deal, round ?? undefined) });
        get().update({ history: { ...history, [mode]: recent } });
        return true;
      },
      act(action) {
        const { round } = get();
        if (round) set({ round: play(round, action) });
      },
      exit: () => set({ round: null }),
      recordAd() {
        const { ads } = get().profile;
        const now = Date.now();
        const views = [...ads.views.filter((t) => t > now - 7 * 86400000), now];
        get().update({ ads: { total: ads.total + 1, last: now, views } });
      },
    };
  });
}
