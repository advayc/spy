import { useEffect, useRef, useState } from 'react';
import { AppState, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useAudioPlayer } from 'expo-audio';
import { ArrowRight, Eye, Pause, Play, Plus, UsersRound } from '@/components/icons';
import Svg, { Circle, Path } from 'react-native-svg';
import { actions, useGame } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { remaining, timeLabel, type Clock } from '@/lib/clock';
import { feedback } from '@/lib/feedback';
import type { Round } from '@/lib/game';
import { EyeMark } from './art/eye';
import { Button, Caption, line, Screen, Sheet, Txt } from './ui';

function Timer({ clock, color, space }: { clock: Clock; color: string; space: number }) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const sound = useGame((s) => s.profile.settings.soundEnabled);
  const audio = useAudioPlayer(require('@/assets/sounds/chime.wav'));
  const [now, setNow] = useState(Date.now);
  const sounded = useRef<number | null>(null);
  const left = remaining(clock, now);
  const expired = left <= 0;
  const running = clock.deadline !== null && !expired;
  const compact = space < 690;
  const diameter = Math.min(width - 68, 330, Math.max(144, Math.min(space * 0.37, space - 402)));
  const control = { minHeight: compact ? 44 : 49, paddingHorizontal: width < 375 ? 13 : 18 };
  const ring = expired ? t.danger : color;
  const ratio = left / clock.duration;

  useEffect(() => {
    if (clock.deadline == null) return;
    let timeout: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timeout);
      const time = Date.now();
      const ms = remaining(clock, time);
      setNow(time);
      if (ms > 0) timeout = setTimeout(tick, (ms % 1000 || 1000) + 8);
    }
    tick();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
      else clearTimeout(timeout);
    });
    return () => {
      clearTimeout(timeout);
      listener?.remove();
    };
  }, [clock]);

  useEffect(() => {
    if (!running) return;
    const tag = 'discussion';
    void activateKeepAwakeAsync(tag).catch(() => {});
    return () => {
      void deactivateKeepAwake(tag).catch(() => {});
    };
  }, [running]);

  useEffect(() => {
    if (!expired || !clock.deadline || sounded.current === clock.deadline) return;
    sounded.current = clock.deadline;
    feedback('alarm');
    if (sound)
      void audio
        .seekTo(0)
        .then(() => audio.play())
        .catch(() => {});
  }, [expired, clock.deadline, sound, audio]);

  return (
    <View style={{ alignItems: 'center', gap: compact ? 8 : 15 }}>
      <View
        style={{ width: diameter, height: diameter, alignItems: 'center', justifyContent: 'center', gap: 5 }}
      >
        <View style={{ position: 'absolute', inset: 0 }} pointerEvents="none">
          <Svg viewBox="0 0 260 260" width="100%" height="100%">
            <Circle cx={130} cy={130} r={121} fill={t.surface} stroke={t.raised} strokeWidth={10} />
            {ratio > 0 && (
              <Circle
                cx={130}
                cy={130}
                r={121}
                fill="none"
                stroke={ring}
                strokeWidth={10}
                strokeLinecap="round"
                strokeDasharray={[760.27, 760.27]}
                strokeDashoffset={760.27 * (1 - ratio)}
                transform="rotate(-90 130 130)"
              />
            )}
            {Array.from({ length: 60 }, (_, i) => (
              <Path
                key={i}
                d={i % 5 === 0 ? 'M130 22v9' : 'M130 22v3'}
                strokeWidth={i % 5 === 0 ? 2.5 : 1.5}
                stroke={i % 5 === 0 ? t.muted : t.dim}
                opacity={i % 5 === 0 ? 0.95 : 0.52}
                transform={'rotate(' + i * 6 + ' 130 130)'}
              />
            ))}
          </Svg>
        </View>
        <Txt
          size={(diameter * 0.216) / fontScale}
          weight="display"
          color={expired ? t.danger : t.text}
          style={{ fontVariant: ['tabular-nums'] }}
          accessibilityRole="timer"
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {timeLabel(left)}
        </Txt>
        <Txt size={14} maxFontSizeMultiplier={1.35} color={t.muted} accessibilityLiveRegion="polite">
          {expired ? 'Time’s up' : running ? 'Remaining' : clock.duration === left ? 'Ready' : 'Paused'}
        </Txt>
      </View>
      <View style={{ ...line, flexWrap: 'wrap', justifyContent: 'center' }}>
        {!expired && (
          <Button
            label={running ? 'Pause' : left === clock.duration ? 'Start timer' : 'Resume'}
            icon={running ? Pause : Play}
            kind="secondary"
            style={control}
            onPress={() => actions.act({ type: 'timer', now: Date.now() })}
          />
        )}
        <Button
          label="1 min"
          accessibilityLabel="Add a minute"
          kind="secondary"
          icon={Plus}
          style={control}
          onPress={() => actions.act({ type: 'extraMinute', now: Date.now() })}
        />
      </View>
    </View>
  );
}

export function Discussion({ round }: { round: Round }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const space = height - insets.top - insets.bottom;
  const compact = space < 690;
  const [question, setQuestion] = useState(false);
  const { deal, clock } = round;
  const range = deal.mode === 'range';
  const color = range ? t.range : t.accent;
  return (
    <Screen
      centered
      style={{ gap: compact ? 12 : 22 }}
      footer={
        <>
          {range && (
            <Button label="Show question" icon={Eye} kind="quiet" onPress={() => setQuestion(true)} />
          )}
          <Button
            label="Vote"
            color={color}
            trailing={ArrowRight}
            onPress={() => actions.act({ type: 'vote', now: Date.now() })}
          />
        </>
      }
    >
      <View style={{ gap: 7 }}>
        {!compact && <Caption center>{range ? 'Range Game' : 'Guess the Spy'}</Caption>}
        <Txt center weight="display" size={width < 360 ? 25 : compact ? 29 : 34} accessibilityRole="header">
          {range ? 'Share your numbers' : 'Question time'}
        </Txt>
      </View>
      {clock.duration ? (
        <Timer clock={clock} color={t.dark ? color : t.tint} space={space} />
      ) : (
        <View style={{ alignSelf: 'center', backgroundColor: color, padding: 34, borderRadius: 120 }}>
          <EyeMark color={ink} size={125} />
        </View>
      )}
      <View style={{ gap: 7, alignItems: 'center' }}>
        <View style={[line, { gap: 8 }]}>
          <UsersRound color={t.muted} size={19} />
          <Txt weight="bold" center size={19} style={{ flexShrink: 1 }}>
            {deal.starter} goes first
          </Txt>
        </View>
        <Txt size={compact ? 15 : 16} center color={t.muted} style={{ maxWidth: 380 }}>
          {range
            ? 'Say one number each. Show the question once everyone has answered.'
            : 'Ask about the word without saying it. Whoever answers asks the next question.'}
        </Txt>
      </View>
      {question && (
        <Sheet title="The question" close={() => setQuestion(false)}>
          <Txt size={26} weight="display" selectable>
            {deal.card.text}
          </Txt>
          <Txt color={t.muted}>Which answer sounds like a guess?</Txt>
          <Button label="Hide question" onPress={() => setQuestion(false)} />
        </Sheet>
      )}
    </Screen>
  );
}
