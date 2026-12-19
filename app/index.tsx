import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowRight, ChevronRight, CircleHelp, Settings, Smartphone, UsersRound } from '@/components/icons';
import { IconButton, Txt, line } from '@/components/ui';
import { Agent } from '@/components/art/agent';
import { CardsIcon, Numbers } from '@/components/art/numbers';
import { EyeMark } from '@/components/art/eye';
import { ink, useTheme } from '@/hooks/use-theme';
import { useGame } from '@/hooks/use-game';
import { feedback } from '@/lib/feedback';
import { modeName, type Mode } from '@/lib/model';

function GamePoster({ mode, wide, short }: { mode: Mode; wide: boolean; short: boolean }) {
  const t = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const spy = mode === 'spy';
  const color = spy ? t.poster : t.range;
  const small = width < 365 || short;
  const stacked = fontScale > 1.25;
  const tallTablet = wide && height > 830;
  const titleSize = wide ? Math.min(47, Math.floor((width - 210) / 14)) : small ? 33 : width > 455 ? 46 : 39;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Play ' + modeName[mode]}
      accessibilityHint={
        spy ? 'Find the player without the secret word.' : 'Find the player who only sees a number range.'
      }
      onPress={() => {
        feedback('confirm');
        router.push(spy ? '/create-game' : '/range-game');
      }}
      style={({ pressed }) => ({
        backgroundColor: color,
        borderRadius: wide ? 36 : 30,
        borderCurve: 'continuous',
        overflow: 'hidden',
        flexGrow: 1,
        flexBasis: wide ? 0 : 'auto',
        minHeight: wide ? 390 : small ? 199 : 232,
        maxHeight: stacked ? undefined : wide ? 570 : 314,
        transform: [{ scale: pressed ? 0.976 : 1 }],
      })}
    >
      <View
        style={{
          position: 'absolute',
          right: 0,
          bottom: 0,
          width: tallTablet ? '97%' : wide ? (width >= 900 ? '80%' : '69%') : '57%',
          height: stacked ? 145 : tallTablet ? '62%' : wide ? '69%' : '96%',
        }}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {spy ? <Agent color={t.range} /> : <Numbers />}
      </View>
      <View
        style={{
          padding: wide ? 28 : small ? 18 : 22,
          gap: small ? 7 : 10,
          flexGrow: 1,
          alignItems: 'flex-start',
        }}
      >
        <Txt
          weight="display"
          color={ink}
          size={titleSize}
          style={{ letterSpacing: -titleSize * 0.03, lineHeight: Math.round(titleSize * 0.99) }}
        >
          {wide || stacked ? modeName[mode] : spy ? 'Guess\nthe Spy' : 'Range\nGame'}
        </Txt>
        <Txt
          color={ink}
          size={wide ? 18 : small ? 14 : 15}
          style={{ width: stacked ? '100%' : wide ? '86%' : '51%', lineHeight: wide ? 23 : small ? 18 : 20 }}
        >
          {spy ? 'Find the player without the secret word.' : 'Who got a range instead of a question?'}
        </Txt>
        <View
          style={{ flex: tallTablet ? 0 : 1, minHeight: stacked ? 80 : tallTablet ? 6 : wide ? 40 : 1 }}
        />
        <View
          style={[
            line,
            {
              backgroundColor: ink,
              borderRadius: 30,
              paddingHorizontal: 19,
              minHeight: 45,
              paddingVertical: 9,
              gap: 11,
            },
          ]}
        >
          <Txt color="#FFFFFF" weight="bold" size={17}>
            Play
          </Txt>
          <ArrowRight size={19} strokeWidth={2.6} color="#FFFFFF" />
        </View>
      </View>
    </Pressable>
  );
}

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height, fontScale } = useWindowDimensions();
  const wide = width >= 740 && fontScale < 1.3;
  const short = height - insets.top - insets.bottom < 695;
  const first = useGame((s) => s.profile.settings.defaultGameMode);
  const words = useGame((s) => s.catalogue.spy.cards.length);
  const questions = useGame((s) => s.catalogue.range.cards.length);
  const gap = short ? 12 : 16;
  return (
    <ScrollView
      // This full-screen route already pads all four edges using the safe area.
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: insets.top + (short ? 10 : 18),
        paddingBottom: Math.max(insets.bottom, 18),
        paddingLeft: insets.left + (wide ? 36 : 20),
        paddingRight: insets.right + (wide ? 36 : 20),
      }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: wide ? 980 : 540,
          flexGrow: 1,
          maxHeight: fontScale > 1.2 ? undefined : 910,
          gap,
          justifyContent: 'center',
        }}
      >
        <View style={{ gap: short ? 7 : 12, paddingBottom: short ? 1 : 6 }}>
          <View style={line}>
            <View style={{ ...line, flex: 1, gap: 8 }}>
              <EyeMark size={short ? 41 : 48} />
              <Txt
                weight="display"
                accessibilityRole="header"
                size={short ? 42 : 49}
                maxFontSizeMultiplier={1.15}
                style={{ letterSpacing: -2.2, paddingBottom: 4 }}
              >
                Spy
              </Txt>
            </View>
            <IconButton
              label="How to play"
              icon={CircleHelp}
              color={t.tint}
              onPress={() => router.push('/guide')}
            />
            <IconButton
              label="Settings"
              icon={Settings}
              color={t.tint}
              onPress={() => router.push('/settings')}
            />
          </View>
          <View style={{ ...line, gap: 12, flexWrap: 'wrap' }}>
            <View style={{ ...line, gap: 7 }}>
              <UsersRound size={17} color={t.muted} />
              <Txt size={15} color={t.muted}>
                3–15 players
              </Txt>
            </View>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.dim }} />
            <View style={{ ...line, gap: 6 }}>
              <Smartphone size={16} color={t.muted} />
              <Txt size={15} color={t.muted}>
                One phone
              </Txt>
            </View>
          </View>
        </View>
        <View
          style={{
            flexGrow: 1,
            flexDirection: wide ? 'row' : 'column',
            gap: wide ? 22 : gap,
            maxHeight: wide ? 560 : undefined,
          }}
        >
          <GamePoster mode={first} wide={wide} short={short} />
          <GamePoster mode={first === 'spy' ? 'range' : 'spy'} wide={wide} short={short} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Topic library"
          onPress={() => {
            feedback();
            router.push(first === 'spy' ? '/topics' : '/range-topics');
          }}
          style={({ pressed }) => [
            line,
            {
              gap: 15,
              backgroundColor: pressed ? t.raised : t.surface,
              borderRadius: 24,
              borderCurve: 'continuous',
              paddingHorizontal: 19,
              paddingVertical: short ? 12 : 17,
            },
          ]}
        >
          <CardsIcon size={short ? 43 : 48} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt size={20} weight="display">
              Topic library
            </Txt>
            <Txt size={14} color={t.muted}>
              {words === 1 ? '1 word' : words + ' words'} ·{' '}
              {questions === 1 ? '1 question' : questions + ' questions'}
            </Txt>
          </View>
          <ChevronRight size={21} color={t.muted} />
        </Pressable>
      </View>
    </ScrollView>
  );
}
