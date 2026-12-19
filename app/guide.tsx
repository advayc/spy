import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Agent } from '@/components/art/agent';
import { Numbers } from '@/components/art/numbers';
import { Caption, line, Panel, Screen, Segment, Txt } from '@/components/ui';
import { useGame } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { modeName, type Mode } from '@/lib/model';

const instructions = {
  spy: [
    [
      'Tap your name',
      'Look at your role in private. Everyone except the spies gets the same word. You may also get a character. Tap your name again anytime to check.',
    ],
    [
      'Ask someone a question',
      'For example, if the word is “beach”, try “What would you bring?” That player answers, then asks someone else. Keep the word secret.',
    ],
    [
      'Listen for a bluff',
      'Spies, use the clues in other answers to blend in. Everyone else, see who seems to be guessing.',
    ],
  ],
  range: [
    [
      'Tap your name',
      'Check your role in private. Most players see the same question. Spies only see a range. You can tap your name again anytime.',
    ],
    [
      'Say a number',
      'Go around the group once. Answer the question honestly. If you’re a spy, choose a believable number in your range.',
    ],
    [
      'Show the question',
      'Once everyone has answered, read the question aloud. Ask people to explain their answers and listen for a bluff.',
    ],
  ],
};

export default function Guide() {
  const t = useTheme();
  const first = useGame((s) => s.profile.settings.defaultGameMode);
  const params = useLocalSearchParams<{ mode?: Mode }>();
  const [mode, setMode] = useState<Mode>(
    params.mode === 'spy' || params.mode === 'range' ? params.mode : first,
  );
  const color = mode === 'spy' ? t.poster : t.range;
  const steps = [
    ...instructions[mode],
    [
      'Vote as a group',
      'Choose one suspect per spy. Find them all to score a point. If any spy escapes, the spies score instead. Play again to keep score.',
    ],
  ];
  return (
    <Screen style={{ gap: 22 }}>
      <Segment
        items={[
          { label: modeName.spy, value: 'spy' },
          { label: modeName.range, value: 'range' },
        ]}
        value={mode}
        change={setMode}
        color={color}
      />
      <Panel style={{ backgroundColor: color, minHeight: 160, overflow: 'hidden', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: '44%', height: '100%', bottom: 0, right: 0 }}>
          {mode === 'spy' ? <Agent color={t.range} /> : <Numbers />}
        </View>
        <View style={{ gap: 10, width: '60%' }}>
          <Caption color={ink}>3–15 players</Caption>
          <Txt color={ink} weight="display" size={27}>
            {mode === 'spy' ? 'Find who’s missing the word.' : 'Who’s faking an answer?'}
          </Txt>
        </View>
      </Panel>
      {steps.map(([title, text], i) => (
        <View key={title} style={[line, { alignItems: 'flex-start' }]}>
          <View
            style={{
              backgroundColor: color,
              width: 33,
              height: 33,
              borderRadius: 17,
              justifyContent: 'center',
            }}
          >
            <Txt center size={18} weight="display" color={ink} maxFontSizeMultiplier={1.2}>
              {i + 1}
            </Txt>
          </View>
          <View style={{ flex: 1, gap: 6, paddingTop: 4 }}>
            <Txt size={21} weight="display" accessibilityRole="header">
              {title}
            </Txt>
            <Txt color={t.muted}>{text}</Txt>
          </View>
        </View>
      ))}
      <Panel>
        <Txt size={20} weight="display">
          Prefer a secret vote?
        </Txt>
        <Txt color={t.muted}>
          Choose “Vote privately”, then tap your own name. Vote once each, in any order. You can’t vote for
          yourself. The players with the most votes are accused. Break any tie together.
        </Txt>
        <Txt color={t.muted}>
          Private voting needs at least two non-spies. You can also skip the vote to reveal the cards without
          scoring.
        </Txt>
      </Panel>
    </Screen>
  );
}
