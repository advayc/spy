import { Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { Check } from '@/components/icons';
import { actions } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { feedback } from '@/lib/feedback';
import type { Round } from '@/lib/game';
import { Avatar } from './players';
import { line, Txt } from './ui';

const markSeen = ZoomIn.duration(160).reduceMotion(ReduceMotion.System);

export function gridRows(count: number, width: number, fontScale: number) {
  const across = fontScale > 1.45 ? 2 : width >= 640 ? 5 : 3;
  return Math.ceil(count / across);
}

// Names stay in the same place throughout the round. Finishing a role never
// disables it. Only an already submitted ballot is locked.
export function PlayerGrid({ round }: { round: Round }) {
  const t = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const voting = round.phase === 'voters';
  const done = voting ? round.voted : round.seen;
  const { players, mode } = round.deal;
  const count = players.length;
  const dense = height < 690 || (count > 9 && width < 640);
  const rows = gridRows(count, width, fontScale);
  const columns = Math.ceil(count / rows);
  const gap = dense || width < 360 ? 8 : 12;
  const size = dense ? 38 : count > 6 ? 44 : 52;
  const accent = mode === 'spy' ? t.accent : t.range;

  return (
    <View style={{ gap }}>
      <View style={[line, { flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 }]}>
        <Txt accessibilityRole="header" weight="display" size={width < 360 ? 23 : 27}>
          Tap your name
        </Txt>
        <Txt size={15} weight="bold" color={t.muted} accessibilityLiveRegion="polite">
          {done.length}/{count} {voting ? 'voted' : 'seen'}
        </Txt>
      </View>
      {Array.from({ length: rows }, (_, row) => (
        <View key={row} style={{ flexDirection: 'row', gap }}>
          {Array.from({ length: columns }, (_, col) => {
            const index = row * columns + col;
            const player = players[index];
            if (!player) return <View key={col} style={{ flex: 1 }} />;
            const checked = done.includes(player.id);
            const disabled = voting && checked;
            return (
              <Pressable
                key={player.id}
                accessibilityRole="button"
                accessibilityLabel={(voting ? 'Vote as ' : 'View role for ') + player.name}
                accessibilityHint={
                  voting
                    ? checked
                      ? 'Vote submitted'
                      : 'Open a private ballot.'
                    : checked
                      ? 'Already viewed. Tap to check again.'
                      : 'Show your private role.'
                }
                accessibilityState={{ disabled }}
                disabled={disabled}
                onPress={() => {
                  feedback();
                  actions.act({ type: voting ? 'ballot' : 'role', id: player.id });
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  gap: dense ? 5 : 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: pressed ? t.raised : t.surface,
                  borderRadius: dense ? 18 : 23,
                  borderCurve: 'continuous',
                  paddingHorizontal: 6,
                  paddingVertical: dense ? 10 : 16,
                  opacity: disabled ? 0.65 : 1,
                })}
              >
                <View>
                  <Avatar name={player.name} index={index} size={size} />
                  {checked && (
                    <Animated.View
                      entering={markSeen}
                      style={{
                        position: 'absolute',
                        right: -5,
                        bottom: -2,
                        borderRadius: 12,
                        padding: 3,
                        backgroundColor: accent,
                        borderWidth: 2,
                        borderColor: t.surface,
                      }}
                    >
                      <Check size={12} color={ink} strokeWidth={3.5} />
                    </Animated.View>
                  )}
                </View>
                <Txt weight="bold" center size={dense || player.name.length > 15 ? 14 : 16}>
                  {player.name}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
