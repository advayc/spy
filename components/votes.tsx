import { Pressable, View } from 'react-native';
import { Check, Circle, LockKeyhole, Vote } from '@/components/icons';
import { actions } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { ballotResult, type Round } from '@/lib/game';
import { feedback } from '@/lib/feedback';
import { Avatar } from './players';
import { PlayerGrid } from './player-grid';
import { Button, Caption, confirmAction, line, Panel, Screen, Txt } from './ui';

export function Votes({ round }: { round: Round }) {
  const { deal, phase, picks, voterId, tally } = round;
  const { spies } = deal.options;
  const t = useTheme();
  const color = deal.mode === 'range' ? t.range : t.accent;
  const voter = deal.players.find((p) => p.id === voterId);
  const privateVote = phase === 'ballot';
  const canVotePrivately = phase === 'vote' && deal.spyCount < deal.players.length - 1;
  const tie = phase === 'tie';
  const needed = deal.spyCount - picks.length;
  const { tied, fixed } = ballotResult(deal, tally);
  const count = deal.spyCount - (tie ? fixed.length : 0);
  const title = voter
    ? voter.name + '’s vote'
    : tie
      ? 'Break the tie'
      : deal.spyCount === 1
        ? 'Who’s the spy?'
        : 'Who are the spies?';
  const instruction = count === 1 ? 'Choose one suspect.' : 'Choose ' + count + ' suspects.';
  if (phase === 'voters') {
    const cancel = () => actions.act({ type: 'backToTalk' });
    return (
      <Screen
        centered
        footer={
          <Button
            label="Cancel private vote"
            kind="quiet"
            onPress={() => {
              if (round.voted.length) {
                confirmAction(
                  'Discard all votes?',
                  'Return to discussion and start a fresh vote.',
                  'Discard',
                  cancel,
                );
              } else cancel();
            }}
          />
        }
      >
        <Caption>Private vote</Caption>
        <PlayerGrid round={round} />
        <Txt color={t.muted}>Vote in any order. A checkmark means the vote is in.</Txt>
      </Screen>
    );
  }
  if (phase === 'counted') {
    return (
      <Screen
        centered
        footer={
          <Button label="Reveal results" color={color} onPress={() => actions.act({ type: 'reveal' })} />
        }
      >
        <View style={{ alignItems: 'center', gap: 20 }}>
          <Vote color={t.tint} size={65} />
          <Txt weight="display" size={35} center>
            Votes are in
          </Txt>
          <Txt size={17} color={t.muted} center>
            Put the phone where everyone can see it.
          </Txt>
        </View>
      </Screen>
    );
  }
  return (
    <Screen
      footer={
        <>
          {count > 1 && (
            <Txt center size={14} weight="bold" color={t.muted} accessibilityLiveRegion="polite">
              {count - needed} of {count} selected
            </Txt>
          )}
          <Button
            label={privateVote ? 'Cast vote' : 'Reveal results'}
            disabled={needed !== 0}
            color={color}
            onPress={() => actions.act({ type: 'submit' })}
          />
          {privateVote && (
            <Button label="Hide ballot" kind="quiet" onPress={() => actions.act({ type: 'cover' })} />
          )}
          {!privateVote && !tie && (
            <Button
              label="Keep discussing"
              kind="quiet"
              onPress={() => actions.act({ type: 'backToTalk' })}
            />
          )}
        </>
      }
    >
      <View style={{ gap: 7 }}>
        <View style={[line, { justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }]}>
          <Caption>{privateVote ? 'Private ballot' : tie ? 'Group tiebreaker' : 'Group vote'}</Caption>
          {canVotePrivately && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Vote privately"
              onPress={() => {
                feedback();
                actions.act({ type: 'privateVote' });
              }}
              style={({ pressed }) => [line, { minHeight: 44, gap: 6, opacity: pressed ? 0.6 : 1 }]}
            >
              <LockKeyhole size={17} color={t.tint} />
              <Txt color={t.tint} weight="bold" size={15}>
                Vote privately
              </Txt>
            </Pressable>
          )}
        </View>
        <Txt accessibilityRole="header" weight="display" size={privateVote && title.length > 23 ? 26 : 33}>
          {title}
        </Txt>
        <Txt color={t.muted}>
          {tie
            ? 'These players have the same number of votes. '
            : privateVote
              ? 'Keep your vote secret. '
              : spies === 'random'
                ? 'The spy count is now public. '
                : 'Decide together. '}
          {instruction}
        </Txt>
      </View>
      <Panel style={{ paddingVertical: 10, paddingHorizontal: 12, gap: 4 }}>
        {deal.players.map((p, i) => {
          if ((tie && !tied.includes(p.id)) || (privateVote && p.id === voterId)) return null;
          const active = picks.includes(p.id);
          const disabled = !active && !needed && count > 1;
          return (
            <Pressable
              key={p.id}
              testID={'suspect-' + (i + 1)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active, disabled }}
              aria-checked={active}
              accessibilityLabel={p.name}
              disabled={disabled}
              onPress={() => {
                feedback();
                actions.act({ type: 'pick', id: p.id });
              }}
              style={({ pressed }) => [
                line,
                {
                  padding: 10,
                  minHeight: 56,
                  opacity: disabled ? 0.56 : 1,
                  backgroundColor: active || pressed ? t.raised : 'transparent',
                  borderRadius: 16,
                },
              ]}
            >
              <Avatar name={p.name} index={i} />
              <Txt weight="bold" size={17} style={{ flex: 1 }}>
                {p.name}
              </Txt>
              {active ? (
                <View
                  style={{
                    backgroundColor: color,
                    height: 23,
                    width: 23,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 12,
                  }}
                >
                  <Check size={16} color={ink} strokeWidth={3} />
                </View>
              ) : (
                <Circle color={t.dim} size={23} strokeWidth={1.6} />
              )}
            </Pressable>
          );
        })}
      </Panel>
      {phase === 'vote' && (
        <Button
          label="Reveal without voting"
          kind="quiet"
          onPress={() =>
            confirmAction('Skip the vote?', 'Show all roles without scoring this round.', 'Reveal', () =>
              actions.act({ type: 'skip' }),
            )
          }
        />
      )}
    </Screen>
  );
}
