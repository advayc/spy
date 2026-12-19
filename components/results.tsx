import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Check, RotateCcw, SlidersHorizontal, X } from '@/components/icons';
import { actions } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { feedback } from '@/lib/feedback';
import { winner, type Round } from '@/lib/game';
import { EyeMark } from './art/eye';
import { Avatar } from './players';
import { back, Button, Caption, ErrorText, line, Panel, Screen, Txt } from './ui';

export function Results({ round }: { round: Round }) {
  const t = useTheme();
  const [failed, setFailed] = useState(false);
  const { deal, picks, tally, score } = round;
  const team = winner(round);
  const spies = deal.players.filter((p) => p.spy);
  const hasVotes = Object.keys(tally).length > 0;
  const color = deal.mode === 'range' ? t.range : t.accent;
  const title = !team
    ? 'Roles revealed'
    : team === 'players'
      ? 'Players win!'
      : deal.spyCount === 1
        ? 'Spy wins!'
        : 'Spies win!';
  useEffect(() => {
    feedback('success');
  }, []);
  return (
    <Screen
      style={{ gap: 15 }}
      footer={
        <>
          <ErrorText>{failed ? 'Change the category to play again.' : null}</ErrorText>
          <Button
            label="Play again"
            icon={RotateCcw}
            color={color}
            onPress={() => setFailed(!actions.start(deal.mode, true))}
          />
          <Button label="Change setup" kind="quiet" icon={SlidersHorizontal} onPress={back} />
        </>
      }
    >
      <View style={{ gap: 7 }}>
        <Txt center accessibilityRole="header" weight="display" size={38}>
          {title}
        </Txt>
        <Txt center color={t.muted} weight="bold">
          Players {score.players} · Spies {score.spies}
        </Txt>
      </View>
      <Panel style={{ backgroundColor: color, alignItems: 'center', gap: 7, padding: 21 }}>
        <EyeMark size={45} color={ink} />
        <Caption center color={ink}>
          {spies.length === 1 ? 'The spy' : 'The spies'}
        </Caption>
        <Txt center color={ink} weight="display" size={30}>
          {spies.map((p) => p.name).join(', ')}
        </Txt>
        <View
          style={{ height: 1, backgroundColor: ink, opacity: 0.2, alignSelf: 'stretch', marginVertical: 7 }}
        />
        <Caption center color={ink}>
          {deal.mode === 'spy' ? 'Secret word' : 'The question'}
        </Caption>
        <Txt center color={ink} weight="bold" size={20}>
          {deal.card.text}
        </Txt>
        {!!deal.card.range && (
          <Txt color={ink} size={16} center>
            Spy range · {deal.card.range}
          </Txt>
        )}
      </Panel>
      <Caption>{!team ? 'All players' : hasVotes ? 'Final tally' : 'The group’s vote'}</Caption>
      <Panel style={{ paddingVertical: 12, gap: 13 }}>
        {deal.players.map((p, i) => {
          const picked = picks.includes(p.id);
          const Mark = p.spy ? Check : X;
          const label = p.spy ? 'Spy' : p.role || 'Player';
          const votes = tally[p.id] ?? 0;
          return (
            <View key={p.id} style={line}>
              <Avatar name={p.name} index={i} />
              <View style={{ flex: 1, gap: 1 }}>
                <Txt weight="bold">{p.name}</Txt>
                <Txt size={14} color={t.muted}>
                  {label}
                  {hasVotes ? ' · ' + votes + (votes === 1 ? ' vote' : ' votes') : ''}
                </Txt>
              </View>
              {picked && (
                <View style={{ ...line, gap: 4 }}>
                  <Mark size={17} color={p.spy ? t.success : t.danger} strokeWidth={2.5} />
                  <Txt weight="bold" color={p.spy ? t.success : t.danger} size={14}>
                    {p.spy ? 'Caught' : 'Innocent'}
                  </Txt>
                </View>
              )}
              {!picked && p.spy && team && (
                <Txt color={t.danger} weight="bold" size={14}>
                  Escaped
                </Txt>
              )}
            </View>
          );
        })}
      </Panel>
    </Screen>
  );
}
