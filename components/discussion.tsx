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
import { gridRows, PlayerGrid } from './player-grid';
import { RoleSheet } from './role-sheet';
import { Button, IconButton, line, Screen, Sheet, Txt } from './ui';

function Timer({ clock, color, diameter }: { clock: Clock; color: string; diameter: number }) {
  const t = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const sound = useGame((s) => s.profile.settings.soundEnabled);
  const audio = useAudioPlayer(require('@/assets/sounds/chime.wav'));
  const [now, setNow] = useState(Date.now);
  const sounded = useRef<number | null>(null);
  const left = remaining(clock, now);
  const expired = left <= 0;
  const running = clock.deadline !== null && !expired;
  const control = { minHeight: 46, paddingHorizontal: width < 375 ? 13 : 18 };
  const label = running ? 'Pause' : left === clock.duration ? 'Start timer' : 'Resume';
  const status = expired ? 'Time’s up' : running ? 'Remaining' : clock.duration === left ? 'Ready' : 'Paused';
  const toggle = () => actions.act({ type: 'timer', now: Date.now() });
  const add = () => actions.act({ type: 'extraMinute', now: Date.now() });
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

  // Leave room for the roster on a small screen or at a large table.
  if (!diameter) {
    return (
      <View style={[line, { flexWrap: 'wrap', gap: 9 }]}>
        <View style={{ flex: 1, minWidth: 98 }}>
          <Txt
            size={35}
            weight="display"
            color={ring}
            style={{ fontVariant: ['tabular-nums'] }}
            accessibilityRole="timer"
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {timeLabel(left)}
          </Txt>
          <Txt size={14} color={t.muted} accessibilityLiveRegion="polite">
            {status}
          </Txt>
        </View>
        {!expired && (
          <IconButton icon={running ? Pause : Play} color={t.tint} label={label} onPress={toggle} />
        )}
        <Button
          label="1 min"
          accessibilityLabel="Add a minute"
          kind="secondary"
          icon={Plus}
          style={control}
          onPress={add}
        />
      </View>
    );
  }

  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View
        style={{
          width: diameter,
          height: diameter,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
        }}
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
          {status}
        </Txt>
      </View>
      <View style={{ ...line, flexWrap: 'wrap', justifyContent: 'center' }}>
        {!expired && (
          <Button
            label={label}
            icon={running ? Pause : Play}
            kind="secondary"
            style={control}
            onPress={toggle}
          />
        )}
        <Button
          label="1 min"
          accessibilityLabel="Add a minute"
          kind="secondary"
          icon={Plus}
          style={control}
          onPress={add}
        />
      </View>
    </View>
  );
}

export function Discussion({ round }: { round: Round }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width, fontScale } = useWindowDimensions();
  const space = height - insets.top - insets.bottom;
  const [question, setQuestion] = useState(false);
  const [closing, setClosing] = useState(false);
  // Hide the secret immediately, then absorb a second touch that would otherwise
  // hit a different player's tile or the Vote button beneath the dismissed sheet.
  const close = () => {
    setClosing(true);
    if (question) setQuestion(false);
    else actions.act({ type: 'hideRole', now: Date.now() });
  };
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setClosing(false), 250);
    return () => clearTimeout(timer);
  }, [closing]);
  const { deal, clock } = round;
  const range = deal.mode === 'range';
  const color = range ? t.range : t.accent;
  const allSeen = round.seen.length === deal.players.length;
  const rows = gridRows(deal.players.length, width, fontScale);
  const compact = space < 685 || (width < 640 && rows > 2) || fontScale > 1.25;
  const available = space - (range ? 596 : 544) - (rows - 1) * 124;
  const diameter = compact || available < 146 ? 0 : Math.min(248, available);
  return (
    <>
      <Screen
        centered
        style={{ gap: compact ? 16 : 23 }}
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
        {clock.duration > 0 ? (
          <Timer clock={clock} color={t.dark ? color : t.tint} diameter={diameter} />
        ) : (
          <View
            style={{
              alignSelf: 'center',
              backgroundColor: color,
              padding: compact ? 14 : 24,
              borderRadius: 120,
            }}
          >
            <EyeMark color={ink} size={compact ? 45 : 92} />
          </View>
        )}
        <PlayerGrid round={round} />
        <View style={{ gap: 7, alignItems: 'center' }}>
          <View style={[line, { gap: 8 }]}>
            <UsersRound color={t.muted} size={19} />
            <Txt weight="bold" center size={19} style={{ flexShrink: 1 }}>
              {deal.starter} goes first
            </Txt>
          </View>
          <Txt size={compact ? 15 : 16} center color={t.muted} style={{ maxWidth: 380 }}>
            {!allSeen
              ? 'Only look at your own role. You can check it again anytime.'
              : range
                ? 'Say one number each. Show the question once everyone has answered.'
                : 'Ask about the word without saying it. Whoever answers asks the next question.'}
          </Txt>
        </View>
        {round.roleId !== null && <RoleSheet round={round} close={close} />}
        {question && (
          <Sheet title="The question" close={close}>
            <Txt size={26} weight="display" selectable>
              {deal.card.text}
            </Txt>
            <Txt color={t.muted}>Which answer sounds like a guess?</Txt>
            <Button label="Hide question" onPress={close} />
          </Sheet>
        )}
      </Screen>
      {closing && (
        <View
          collapsable={false}
          style={{ position: 'absolute', inset: 0 }}
          onStartShouldSetResponder={() => true}
        />
      )}
    </>
  );
}
