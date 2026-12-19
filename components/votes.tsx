import { Pressable, View } from 'react-native';
import { Check, Circle, LockKeyhole, Vote } from '@/components/icons';
import { actions } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { ballotResult, type Round } from '@/lib/game';
import { feedback } from '@/lib/feedback';
import { Avatar } from './players';
import { Button, Caption, confirmAction, line, Panel, Screen, Txt } from './ui';

export function Votes({ round }: { round: Round }) {
  const { deal, phase, picks, turn, tally } = round;
  const { spies } = deal.options;
  const t = useTheme();
  const color = deal.mode === 'range' ? t.range : t.accent;
  const privateVote = phase === 'ballot';
  const tie = phase === 'tie';
  const needed = deal.spyCount - picks.length;
  const { tied, fixed } = ballotResult(deal, tally);
  const count = deal.spyCount - (tie ? fixed.length : 0);
  const title = privateVote
    ? deal.players[turn].name + '’s vote'
    : tie
      ? 'Break the tie'
      : deal.spyCount === 1
        ? 'Who’s the spy?'
        : 'Who are the spies?';
  const instruction = count === 1 ? 'Choose one suspect.' : 'Choose ' + count + ' suspects.';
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
        <Caption>{privateVote ? 'Private ballot' : tie ? 'Group tiebreaker' : 'Group vote'}</Caption>
        <Txt accessibilityRole="header" weight="display" size={33}>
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
          if ((tie && !tied.includes(p.id)) || (privateVote && i === turn)) return null;
          const active = picks.includes(p.id);
          const disabled = !active && !needed && count > 1;
          return (
            <Pressable
              key={p.id}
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
        <View style={{ gap: 3 }}>
          {deal.spyCount < deal.players.length - 1 && (
            <Button
              label="Vote privately"
              kind="secondary"
              icon={LockKeyhole}
              onPress={() => actions.act({ type: 'privateVote' })}
            />
          )}
          <Button
            label="Reveal without voting"
            kind="quiet"
            onPress={() =>
              confirmAction('Skip the vote?', 'Show all roles without scoring this round.', 'Reveal', () =>
                actions.act({ type: 'skip' }),
              )
            }
          />
        </View>
      )}
    </Screen>
  );
}
