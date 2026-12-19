import { Pressable, View } from 'react-native';
import { EyeOff } from '@/components/icons';
import { ink, useTheme } from '@/hooks/use-theme';
import { privateCard, type Round } from '@/lib/game';
import { EyeMark } from './art/eye';
import { Button, Caption, Sheet, Txt } from './ui';

function Secret({ round, index, color }: { round: Round; index: number; color: string }) {
  const { deal } = round;
  const clue = privateCard(deal, index);
  const word = deal.mode === 'spy';
  return (
    <View
      style={{
        width: '100%',
        alignSelf: 'center',
        backgroundColor: color,
        padding: 22,
        gap: 16,
        minHeight: 236,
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
    </View>
  );
}

export function RoleSheet({ round, close }: { round: Round; close: () => void }) {
  const t = useTheme();
  const index = round.deal.players.findIndex((p) => p.id === round.roleId);
  if (index < 0) return null;
  const color = round.deal.mode === 'spy' ? t.accent : t.range;
  return (
    <Sheet title={round.deal.players[index].name} close={close} instant>
      <Pressable accessibilityRole="button" accessibilityHint="Tap to hide this role." onPress={close}>
        <Secret round={round} index={index} color={color} />
      </Pressable>
      <Button label="Hide role" icon={EyeOff} kind="secondary" onPress={close} />
    </Sheet>
  );
}
