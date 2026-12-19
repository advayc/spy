import { useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { Eye, EyeOff, LockKeyhole, Vote } from '@/components/icons';
import { actions } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { privateCard, type Round } from '@/lib/game';
import { CardBack } from './art/card-back';
import { EyeMark } from './art/eye';
import { Button, Caption, confirmAction, Screen, Txt, line } from './ui';

// Never animate a secret out. Covering or leaving the app must remove it immediately.
const revealCard = FadeInDown.duration(180).reduceMotion(ReduceMotion.System);

function Secret({ round, color }: { round: Round; color: string }) {
  const { deal, turn } = round;
  const clue = privateCard(deal, turn);
  const word = deal.mode === 'spy';
  return (
    <Animated.View
      entering={revealCard}
      style={{
        width: '100%',
        maxWidth: 440,
        alignSelf: 'center',
        backgroundColor: color,
        padding: 22,
        gap: 20,
        minHeight: 306,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 30,
        borderCurve: 'continuous',
      }}
    >
      <EyeMark size={48} color={ink} />
      {clue.spy ? (
        <>
          <Txt center color={ink} weight="display" size={39}>
            You’re the spy
          </Txt>
          {!!clue.range && (
            <View style={{ gap: 5 }}>
              <Caption center color={ink}>
                Your range
              </Caption>
              <Txt center color={ink} weight="display" size={35}>
                {clue.range}
              </Txt>
            </View>
          )}
          <Txt center color={ink} size={17}>
            {word
              ? 'Listen for clues and bluff your way through.'
              : 'Give a number in this range. Try to blend in.'}
          </Txt>
          {!!clue.partners && (
            <Txt center color={ink} weight="bold">
              {clue.partners.length
                ? 'Also undercover · ' + clue.partners.join(', ')
                : 'You’re the only spy.'}
            </Txt>
          )}
        </>
      ) : (
        <>
          <Caption center color={ink}>
            {word ? 'Secret word' : 'Your question'}
          </Caption>
          <Txt center color={ink} weight="display" size={clue.text.length > 28 ? 29 : 38}>
            {clue.text}
          </Txt>
          {clue.role ? (
            <View style={{ gap: 5 }}>
              <Caption center color={ink}>
                Your character
              </Caption>
              <Txt center color={ink} size={21} weight="bold">
                {clue.role}
              </Txt>
            </View>
          ) : (
            <Txt center color={ink} size={17}>
              {word
                ? 'Give a clue without saying the word.'
                : 'Think of one number. Keep it to yourself for now.'}
            </Txt>
          )}
        </>
      )}
    </Animated.View>
  );
}

function TurnProgress({ round, color }: { round: Round; color: string }) {
  const t = useTheme();
  return (
    <View
      style={{ ...line, gap: 5 }}
      accessible
      accessibilityLabel={'Player ' + (round.turn + 1) + ' of ' + round.deal.players.length}
    >
      {round.deal.players.map((p, i) => (
        <View
          key={p.id}
          style={{ height: 5, flex: 1, backgroundColor: i <= round.turn ? color : t.raised, borderRadius: 3 }}
        />
      ))}
    </View>
  );
}

export function Handoff({ round }: { round: Round }) {
  const t = useTheme();
  const { height, width } = useWindowDimensions();
  const { deal, turn, phase } = round;
  const current = deal.players[turn];
  const color = deal.mode === 'spy' ? t.accent : t.range;
  const voting = phase === 'passVote';
  const revealed = phase === 'card';
  const last = turn === deal.players.length - 1;
  const small = height < 685;
  const cardWidth = Math.min(258, width * 0.58, Math.max(130, height * 0.29));
  // A rapid second tap on “Hide & pass” must not open the next player's secret.
  const [ready, setReady] = useState(revealed);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setReady(true), 300);
    return () => clearTimeout(timer);
  }, [ready]);
  const open = () => {
    if (ready) actions.act({ type: 'open' });
  };
  const label = voting ? 'Open my ballot' : 'Reveal my card';
  const footer = revealed ? (
    <Button
      icon={EyeOff}
      label={last ? 'Hide & discuss' : 'Hide & pass'}
      color={color}
      onPress={() => actions.act({ type: 'pass', now: Date.now() })}
    />
  ) : (
    <>
      <Button icon={voting ? Vote : Eye} label={label} color={color} onPress={open} disabled={!ready} />
      {voting && (
        <Button
          label="Cancel private vote"
          kind="quiet"
          onPress={() => {
            const cancel = () => actions.act({ type: 'backToTalk' });
            if (turn)
              confirmAction(
                'Discard all votes?',
                'Return to discussion and start a fresh vote.',
                'Discard',
                cancel,
              );
            else cancel();
          }}
        />
      )}
    </>
  );
  return (
    <Screen footer={footer} style={{ gap: small ? 14 : 22 }}>
      <TurnProgress round={round} color={t.dark ? color : t.tint} />
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Txt color={t.muted} size={17}>
          {revealed ? 'Private card for' : 'Pass the phone to'}
        </Txt>
        <Txt
          accessibilityRole="header"
          center
          weight="display"
          size={small ? 35 : 43}
          accessibilityLiveRegion="polite"
        >
          {current.name}
        </Txt>
      </View>
      <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
        {revealed ? (
          <Pressable
            style={{ width: '100%' }}
            accessibilityRole="button"
            accessibilityHint="Cover this card without moving to the next player."
            onPress={() => actions.act({ type: 'cover' })}
          >
            <Secret round={round} color={color} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={voting ? 'Show ballot' : 'Turn card over'}
            onPress={open}
            disabled={!ready}
            style={({ pressed }) => ({ opacity: pressed ? 0.78 : 1, paddingVertical: 14 })}
          >
            <CardBack color={color} width={cardWidth} />
          </Pressable>
        )}
      </View>
      <View style={{ ...line, justifyContent: 'center', gap: 7 }}>
        <LockKeyhole size={15} color={t.muted} />
        <Txt size={15} color={t.muted} center style={{ flexShrink: 1 }}>
          {revealed
            ? 'Tap the card to cover it without passing.'
            : voting
              ? 'Keep your vote private.'
              : 'Only look at your own card.'}
        </Txt>
      </View>
    </Screen>
  );
}
