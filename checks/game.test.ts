import assert from 'node:assert/strict';
import { test } from 'node:test';
import { extendClock, makeClock, pauseClock, remaining, startClock, timeLabel } from '@/lib/clock';
import { beginRound, dealCards, draw, play, privateCard, winner, type Action, type Round } from '@/lib/game';
import { compileLibrary, emptyLibrary, originals } from '@/lib/library';
import {
  addGuests,
  defaultSettings,
  maxPlayers,
  playerError,
  validRoster,
  withPlayer,
  type Mode,
} from '@/lib/model';

const decks = { spy: compileLibrary('spy', emptyLibrary()), range: compileLibrary('range', emptyLibrary()) };

function setup(mode: Mode = 'spy', size = 4, spies: number | 'random' = 1) {
  return {
    mode,
    catalogue: decks[mode],
    players: addGuests([], size),
    history: {},
    settings: defaultSettings,
    options: { minutes: 5, spies, category: null },
  };
}

function run(initial: Round, ...actions: Action[]) {
  return actions.reduce(play, initial);
}

function voting(size: number, spies = 1) {
  let state = beginRound(dealCards(setup('spy', size, spies))!);
  for (let i = 0; i < size; i++) state = run(state, { type: 'open' }, { type: 'pass', now: i });
  return play(state, { type: 'vote', now: 4200 });
}

test('validates the roster and preserves identity and order on a rename', () => {
  const players = addGuests(withPlayer([], '  Player   2  '), 2);
  assert.deepEqual(
    players.map((p) => p.name),
    ['Player 2', 'Player 1', 'Player 3'],
  );
  assert.ok(playerError(players, '  pLayeR 1 '));
  assert.ok(playerError(players, ' '));
  assert.equal(playerError(players, 'Player 2', players[0].id), null);
  const renamed = withPlayer(players, ' Ada ', players[1].id);
  assert.deepEqual(
    renamed.map((p) => p.id),
    players.map((p) => p.id),
  );
  assert.equal(renamed[1].name, 'Ada');
  assert.ok(validRoster(renamed));
  const full = addGuests(players, 100);
  assert.equal(full.length, maxPlayers);
  assert.ok(playerError(full, 'Max'));
  assert.equal(dealCards(setup('spy', 2)), null);
  assert.equal(dealCards({ ...setup(), players: [...full, ...players] }), null);
  assert.equal(dealCards({ ...setup(), players: [players[0], ...players] }), null);
});

for (const mode of ['spy', 'range'] as const) {
  test(mode + ' deals exactly the requested number of spies for every roster size', () => {
    for (let n = 3; n <= 15; n++) {
      for (let count = 0; count <= n + 1; count++) {
        const deal = dealCards(setup(mode, n, count))!;
        const spies = deal.players.filter((p) => p.spy);
        assert.equal(spies.length, Math.min(n - 1, Math.max(1, count)));
        deal.players.forEach((p, i) => {
          const clue = privateCard(deal, i);
          if (clue.spy) {
            assert.ok(!('text' in clue || 'role' in clue || 'category' in clue));
            assert.equal(!!clue.range, mode === 'range');
            assert.equal(clue.partners, undefined);
          } else {
            assert.equal(clue.text, deal.card.text);
            assert.ok(!('range' in clue || 'partners' in clue));
            assert.notEqual(clue.role, 'Spy');
          }
        });
      }
    }
  });

  test(mode + ' honors inclusive random limits, caps to the group and excludes self from partners', () => {
    const input = setup(mode, 5, 'random');
    input.settings = { ...defaultSettings, minSpies: 2, maxSpies: 10, revealOtherSpies: true };
    const low = dealCards(input, 0, () => 0)!;
    const high = dealCards(input, 0, () => 0.999999)!;
    assert.equal(low.spyCount, 2);
    assert.equal(high.spyCount, 4);
    high.players.forEach((p, i) => {
      const clue = privateCard(high, i);
      if (clue.spy) {
        assert.equal(clue.partners!.length, 3);
        assert.ok(!clue.partners!.includes(p.name));
      }
    });
  });

  test(mode + ' refuses an empty or stale category and always draws from the requested one', () => {
    const input = setup(mode);
    assert.equal(dealCards({ ...input, options: { ...input.options, category: 'missing' } }), null);
    for (const c of input.catalogue.categories) {
      const deal = dealCards({ ...input, options: { ...input.options, category: c.id } });
      assert.equal(deal?.card.category, c.id);
    }
  });
}

test('character roles come from the drawn category, respect the switch and avoid repeats', () => {
  const input = setup();
  const deal = dealCards(input, 0, () => 0)!;
  assert.equal(new Set(deal.players.filter((p) => !p.spy).map((p) => p.role)).size, 3);
  const noRoles = dealCards({ ...input, settings: { ...input.settings, rolesEnabled: false } })!;
  assert.ok(noRoles.players.every((p) => !p.role));
  input.catalogue = compileLibrary('spy', {
    ...emptyLibrary(),
    categories: [{ ...originals.spy.categories[0], useRoles: false }],
  });
  assert.ok(dealCards(input, 0, () => 0)!.players.every((p) => !p.role));
});

test('cooldown falls back to the oldest card, including one-card decks, and 0 disables it', () => {
  const cards = decks.spy.cards.slice(0, 3);
  const used = { [cards[0].id]: 850, [cards[1].id]: 700 };
  const now = 1000;
  assert.equal(
    draw(cards, used, 1, now, () => 0),
    cards[2],
  );
  assert.equal(
    draw(cards.slice(0, 2), used, 1, now, () => 0),
    cards[1],
  );
  assert.equal(
    draw(cards.slice(0, 1), used, 1, now, () => 0),
    cards[0],
  );
  assert.equal(
    draw(cards, used, 0, now, () => 0),
    cards[0],
  );
  assert.equal(
    draw([], used, 1, now, () => 0),
    null,
  );
});

test('only open cards advance, covering a private card stays on the same player, and discussion starts after the last card', () => {
  let round = beginRound(dealCards(setup())!);
  assert.equal(play(round, { type: 'pass', now: 0 }), round);
  assert.equal(play(round, { type: 'vote', now: 0 }), round);
  assert.equal(play(round, { type: 'skip' }), round);
  for (let i = 0; i < round.deal.players.length; i++) {
    round = run(round, { type: 'open' }, { type: 'cover' });
    assert.equal(round.turn, i);
    assert.equal(round.phase, 'handoff');
    assert.equal(round.clock.deadline, null);
    round = run(round, { type: 'open' }, { type: 'pass', now: 80000 });
  }
  assert.equal(round.phase, 'discuss');
  assert.equal(round.clock.deadline, 380000);
  assert.equal(play(round, { type: 'open' }), round);
});

test('deadline clock works through suspension, manual start, pause, voting and extension', () => {
  let clock = makeClock(5);
  assert.equal(remaining(clock, 80000), 300000);
  clock = startClock(clock, 1000);
  assert.equal(timeLabel(remaining(clock, 1150)), '5:00');
  clock = pauseClock(clock, 90000);
  assert.equal(remaining(clock, 3400000), 211000);
  clock = startClock(clock, 3500000);
  assert.equal(remaining(clock, 3800000), 0);
  assert.equal(remaining(extendClock(clock, 3800000), 3801000), 59000);
  assert.equal(startClock(makeClock(0), 1).deadline, null);
  const r = voting(3);
  assert.equal(r.clock.deadline, null);
  assert.equal(r.clock.remaining, 295802);
  const paused = play(r, { type: 'backToTalk' });
  assert.equal(play(paused, { type: 'timer', now: 10000 }).clock.deadline, 305802);
});

test('all and only spies must be picked to win, and replays reset the deal without resetting the score', () => {
  const r = voting(6, 2);
  const spies = r.deal.players.filter((p) => p.spy);
  const start = play(r, { type: 'pick', id: spies[0].id });
  assert.equal(play(start, { type: 'submit' }), start);
  const success = run(start, { type: 'pick', id: spies[1].id }, { type: 'submit' });
  assert.equal(winner(success), 'players');
  assert.deepEqual(success.score, { players: 1, spies: 0 });
  assert.equal(play(success, { type: 'submit' }), success);
  const miss = run(start, { type: 'pick', id: r.deal.players.find((p) => !p.spy)!.id }, { type: 'submit' });
  assert.equal(winner(miss), 'spies');
  const skip = play(start, { type: 'skip' });
  assert.equal(winner(skip), null);
  const next = beginRound(r.deal, success);
  assert.equal(next.number, 2);
  assert.equal(next.score.players, 1);
  assert.equal(next.phase, 'handoff');
  assert.equal(next.picks.length, 0);
});

test('private ballots reject self-votes, discard covered selections and reveal only after everyone votes', () => {
  let r = play(voting(3), { type: 'privateVote' });
  const [a, b] = r.deal.players;
  for (const [i, p] of r.deal.players.entries()) {
    assert.equal(r.phase, 'passVote');
    assert.deepEqual(r.picks, []);
    r = play(r, { type: 'open' });
    assert.equal(play(r, { type: 'pick', id: p.id }), r);
    const pick = { type: 'pick' as const, id: i === 0 ? b.id : a.id };
    r = run(r, pick, { type: 'cover' });
    assert.deepEqual(r.picks, []);
    r = run(r, { type: 'open' }, pick, { type: 'submit' });
  }
  assert.equal(r.phase, 'counted');
  assert.equal(r.tally[a.id], 2);
  assert.equal(play(r, { type: 'reveal' }).phase, 'results');
});

test('a tie for the last place keeps clear leaders and asks the table to decide only among tied suspects', () => {
  let r = play(voting(5, 2), { type: 'privateVote' });
  const [a, b, c, d, e] = r.deal.players.map((p) => p.id);
  for (const [x, y] of [
    [b, c],
    [a, c],
    [a, b],
    [a, e],
    [a, d],
  ]) {
    r = run(r, { type: 'open' }, { type: 'pick', id: x }, { type: 'pick', id: y }, { type: 'submit' });
  }
  assert.equal(r.phase, 'tie');
  assert.deepEqual(r.picks, [a]);
  assert.equal(play(r, { type: 'pick', id: a }), r);
  assert.equal(play(r, { type: 'pick', id: e }), r);
  assert.equal(run(r, { type: 'pick', id: b }, { type: 'submit' }).phase, 'results');
});

test('every supported table can resolve a full tie or use the group vote when ballots have no choice', () => {
  for (let size = 3; size <= maxPlayers; size++) {
    for (let count = 1; count < size; count++) {
      const group = voting(size, count);
      let round = play(group, { type: 'privateVote' });
      const players = group.deal.players;
      if (count === size - 1) {
        assert.equal(round, group);
      } else {
        // Each player accuses the next group of neighbours. Everyone ends with the same tally.
        for (let i = 0; i < size; i++) {
          round = play(round, { type: 'open' });
          for (let j = 1; j <= count; j++) {
            const id = players[(i + j) % size].id;
            round = play(round, { type: 'pick', id });
          }
          round = play(round, { type: 'submit' });
        }
        assert.equal(round.phase, 'tie');
        assert.deepEqual(round.picks, []);
        for (const player of players) assert.equal(round.tally[player.id], count);
      }
      assert.equal(play(round, { type: 'submit' }), round);
      for (const player of players) if (player.spy) round = play(round, { type: 'pick', id: player.id });
      round = play(round, { type: 'submit' });
      assert.equal(round.phase, 'results');
      assert.deepEqual(round.score, { players: 1, spies: 0 });
      assert.equal(play(round, { type: 'submit' }), round);
    }
  }
});
