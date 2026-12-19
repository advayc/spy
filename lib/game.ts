import { extendClock, makeClock, pauseClock, startClock, type Clock } from './clock';
import { safeRoles, type Card, type Catalogue } from './library';
import { clamp, type Mode, type Options, type Player, type Settings, validRoster } from './model';

interface Agent extends Player {
  spy: boolean;
  role?: string;
}

export interface Deal {
  mode: Mode;
  players: Agent[];
  card: Card;
  category: string;
  starter: string;
  autoStart: boolean;
  showPartners: boolean;
  options: Options;
  spyCount: number;
}

export interface Round {
  deal: Deal;
  number: number;
  phase: 'discuss' | 'vote' | 'voters' | 'ballot' | 'tie' | 'counted' | 'results';
  roleId: string | null;
  seen: string[];
  voterId: string | null;
  voted: string[];
  autoStartPending: boolean;
  clock: Clock;
  picks: string[];
  tally: Record<string, number>;
  score: { players: number; spies: number };
}

export function randomBounds(count: number, settings: Settings) {
  const max = clamp(settings.maxSpies, 1, Math.max(1, count - 1));
  return { min: clamp(settings.minSpies, 1, max), max };
}

function shuffle<T>(items: T[], random: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// One pass over the selected deck, with a least-recently-played fallback for small decks.
export function draw(
  cards: Card[],
  used: Record<string, number>,
  hours: number,
  now: number,
  random: () => number,
) {
  if (!cards.length) return null;
  const cutoff = now - hours * 3600000;
  let oldest = cards[0];
  const candidates = cards.filter((card) => {
    if (used[card.id] < used[oldest.id]) oldest = card;
    return !hours || !used[card.id] || used[card.id] <= cutoff;
  });
  return candidates.length ? candidates[Math.floor(random() * candidates.length)] : oldest;
}

interface Setup {
  mode: Mode;
  players: Player[];
  options: Options;
  catalogue: Catalogue;
  settings: Settings;
  history: Record<string, number>;
}

export function dealCards(setup: Setup, now = Date.now(), random = Math.random): Deal | null {
  const { mode, players, settings, options, catalogue, history } = setup;
  if (!validRoster(players)) return null;
  const cards =
    options.category == null ? catalogue.cards : (catalogue.byCategory.get(options.category) ?? []);
  const card = draw(cards, history, settings.topicCooldownHours, now, random);
  const category = catalogue.categories.find((c) => c.id === card?.category);
  if (!card || !category || (mode === 'range' && !card.range)) return null;

  const { min, max } = randomBounds(players.length, settings);
  const spyCount =
    options.spies === 'random'
      ? min + Math.floor(random() * (max - min + 1))
      : clamp(options.spies, 1, players.length - 1);
  const spies = new Set(
    shuffle(players, random)
      .slice(0, spyCount)
      .map((p) => p.id),
  );
  const roles =
    mode === 'spy' && category.useRoles && settings.rolesEnabled
      ? shuffle(safeRoles(card.roles), random)
      : [];
  let index = 0;
  return {
    mode,
    card,
    options,
    spyCount,
    players: players.map(({ id, name }) => {
      if (spies.has(id)) return { id, name, spy: true };
      const role = roles.length ? roles[index++ % roles.length] : undefined;
      return { id, name, spy: false, role };
    }),
    category: category.name,
    autoStart: settings.autoStartTimer,
    showPartners: settings.revealOtherSpies,
    starter: players[Math.floor(random() * players.length)].name,
  };
}

// Only return what the current player is allowed to see.
export function privateCard({ players, showPartners, mode, card, category }: Deal, turn: number) {
  const player = players[turn];
  if (player.spy) {
    const partners = showPartners
      ? players.filter((p) => p.spy && p.id !== player.id).map((p) => p.name)
      : undefined;
    return { spy: true as const, range: mode === 'range' ? card.range : undefined, partners };
  }
  return { spy: false as const, text: card.text, role: player.role, category };
}

export function beginRound(deal: Deal, previous?: Round): Round {
  return {
    deal,
    number: (previous?.number ?? 0) + 1,
    phase: 'discuss',
    roleId: null,
    seen: [],
    voterId: null,
    voted: [],
    autoStartPending: deal.autoStart && deal.options.minutes > 0,
    clock: makeClock(deal.options.minutes),
    picks: [],
    tally: {},
    score: previous?.score ?? { players: 0, spies: 0 },
  };
}

export function ballotResult(deal: Deal, tally: Record<string, number>) {
  const votes = deal.players.map((p) => tally[p.id] ?? 0).sort((a, b) => b - a);
  const cutoff = votes[deal.spyCount - 1];
  const fixed = deal.players.filter((p) => (tally[p.id] ?? 0) > cutoff).map((p) => p.id);
  const tied = deal.players.filter((p) => (tally[p.id] ?? 0) === cutoff).map((p) => p.id);
  return { fixed, tied, needsTieBreak: tied.length + fixed.length > deal.spyCount };
}

export function winner({ deal, picks }: Round) {
  if (picks.length !== deal.spyCount) return null;
  return deal.players.every((p) => p.spy === picks.includes(p.id)) ? 'players' : 'spies';
}

function finish(round: Round): Round {
  const team = winner(round);
  const score = team ? { ...round.score, [team]: round.score[team] + 1 } : round.score;
  return { ...round, phase: 'results', score };
}

export type Action =
  | { type: 'cover' | 'privateVote' | 'submit' | 'backToTalk' | 'skip' | 'reveal' }
  | { type: 'role' | 'ballot' | 'pick'; id: string }
  | { type: 'hideRole' | 'timer' | 'extraMinute' | 'vote'; now: number };

export function play(round: Round, action: Action): Round {
  const { phase, roleId, voterId, deal, clock, picks, tally } = round;
  const { players, spyCount } = deal;
  // The grid never advances or deals a new card. Only an explicit close marks
  // a role as seen. An app switch can interrupt someone before they've read it.
  if (roleId !== null) {
    if (action.type === 'cover') return { ...round, roleId: null };
    if (action.type !== 'hideRole') return round;
    const seen = round.seen.includes(roleId) ? round.seen : [...round.seen, roleId];
    const start = round.autoStartPending && seen.length === players.length;
    return {
      ...round,
      roleId: null,
      seen,
      autoStartPending: round.autoStartPending && !start,
      clock: start ? startClock(clock, action.now) : clock,
    };
  }
  switch (action.type) {
    case 'role':
      if (phase === 'discuss' && players.some((p) => p.id === action.id))
        return { ...round, roleId: action.id };
      break;
    case 'ballot':
      if (phase === 'voters' && !round.voted.includes(action.id) && players.some((p) => p.id === action.id))
        return { ...round, phase: 'ballot', voterId: action.id };
      break;
    case 'cover':
      if (phase === 'ballot') return { ...round, phase: 'voters', voterId: null, picks: [] };
      break;
    case 'timer':
      if (phase === 'discuss') {
        return {
          ...round,
          autoStartPending: false,
          clock: clock.deadline == null ? startClock(clock, action.now) : pauseClock(clock, action.now),
        };
      }
      break;
    case 'extraMinute':
      if (phase === 'discuss') return { ...round, clock: extendClock(clock, action.now) };
      break;
    case 'vote':
      if (phase === 'discuss') return { ...round, phase: 'vote', clock: pauseClock(clock, action.now) };
      break;
    case 'backToTalk':
      if (phase === 'vote' || phase === 'voters' || phase === 'ballot') {
        return { ...round, phase: 'discuss', voterId: null, voted: [], picks: [], tally: {} };
      }
      break;
    case 'privateVote':
      if (phase === 'vote' && spyCount < players.length - 1) return { ...round, phase: 'voters', picks: [] };
      break;
    case 'pick': {
      if (!['vote', 'ballot', 'tie'].includes(phase) || !players.some((p) => p.id === action.id)) break;
      if (phase === 'ballot' && voterId === action.id) break;
      const tie = phase === 'tie' ? ballotResult(deal, tally) : undefined;
      if (tie && !tie.tied.includes(action.id)) break;
      if (picks.includes(action.id)) return { ...round, picks: picks.filter((id) => id !== action.id) };
      const fixed = tie?.fixed ?? [];
      if (spyCount - fixed.length === 1) return { ...round, picks: [...fixed, action.id] };
      if (picks.length < spyCount) return { ...round, picks: [...picks, action.id] };
      break;
    }
    case 'submit': {
      if (picks.length !== spyCount) break;
      if (phase === 'vote' || phase === 'tie') return finish(round);
      if (phase !== 'ballot' || voterId === null) break;
      const counts = { ...tally };
      for (const id of picks) counts[id] = (counts[id] ?? 0) + 1;
      const voted = [...round.voted, voterId];
      if (voted.length < players.length) {
        return { ...round, phase: 'voters', voterId: null, voted, picks: [], tally: counts };
      }
      const { fixed, tied, needsTieBreak } = ballotResult(deal, counts);
      return {
        ...round,
        phase: needsTieBreak ? 'tie' : 'counted',
        voterId: null,
        voted,
        tally: counts,
        picks: needsTieBreak ? fixed : [...fixed, ...tied],
      };
    }
    case 'skip':
      if (phase === 'vote') return finish({ ...round, picks: [] });
      break;
    case 'reveal':
      if (phase === 'counted') return finish(round);
      break;
  }
  return round;
}
