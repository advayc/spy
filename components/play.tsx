import { useEffect, useState } from 'react';
import { router, usePreventRemove } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { CircleHelp, House, X } from '@/components/icons';
import { actions, useGame } from '@/hooks/use-game';
import { cover, usePrivacy } from '@/hooks/use-privacy';
import { useTheme } from '@/hooks/use-theme';
import type { Round } from '@/lib/game';
import { modeName, type Mode } from '@/lib/model';
import { Discussion } from './discussion';
import { Results } from './results';
import { back, Button, confirmAction, IconButton, Screen, Txt } from './ui';
import { Votes } from './votes';

function Session({ round }: { round: Round }) {
  const t = useTheme();
  const [leaving, setLeaving] = useState(false);
  const { phase, deal } = round;
  const results = phase === 'results';
  usePrivacy();
  usePreventRemove(!leaving && !results, ({ repeat }) => {
    cover();
    confirmAction(
      'End this round?',
      'Your players and settings will stay. The current cards and votes will be lost.',
      'End round',
      () => {
        setLeaving(true);
        repeat();
      },
    );
  });
  useEffect(() => () => actions.exit(), []);
  return (
    <>
      <Stack.Screen
        options={{
          title: 'Round ' + round.number,
          headerLeft: () =>
            results ? (
              <IconButton label="Home" icon={House} onPress={() => router.dismissTo('/')} />
            ) : (
              <IconButton label="End round" icon={X} onPress={back} />
            ),
          headerRight:
            phase === 'discuss'
              ? () => (
                  <IconButton
                    label="How to play"
                    icon={CircleHelp}
                    color={t.tint}
                    onPress={() => router.push({ pathname: '/guide', params: { mode: deal.mode } })}
                  />
                )
              : undefined,
        }}
      />
      {phase === 'discuss' ? (
        <Discussion round={round} />
      ) : results ? (
        <Results round={round} />
      ) : (
        <Votes key={phase} round={round} />
      )}
    </>
  );
}

export function Play({ mode }: { mode: Mode }) {
  const round = useGame((s) => s.round);
  if (!round || round.deal.mode !== mode) {
    return (
      <Screen centered>
        <Txt center weight="display" size={32}>
          No active round
        </Txt>
        <Txt center>Private cards are cleared when Spy closes.</Txt>
        <Button
          label={'Set up ' + modeName[mode]}
          onPress={() => router.replace(mode === 'spy' ? '/create-game' : '/range-game')}
        />
      </Screen>
    );
  }
  return <Session round={round} />;
}
