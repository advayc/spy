import { View } from 'react-native';
import { Heart } from '@/components/icons';
import { Rewarded } from '@/components/rewarded';
import { Button, Caption, confirmAction, Divider, line, Panel, Row, Screen, Txt } from '@/components/ui';
import { actions, useGame } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';

export default function Support() {
  const t = useTheme();
  const { total, last, views } = useGame((s) => s.profile.ads);
  const level =
    total >= 100
      ? 'Legend'
      : total >= 50
        ? 'Champion'
        : total >= 25
          ? 'Supporter'
          : total >= 10
            ? 'Helper'
            : 'Beginner';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const count = (since: number) => views.filter((time) => time >= since && time <= now.getTime()).length;

  return (
    <Screen>
      <Panel style={{ backgroundColor: t.range, gap: 20, paddingVertical: 24 }}>
        <View style={line}>
          <Heart color={ink} size={42} fill={ink} />
          <Caption color={ink}>{level}</Caption>
        </View>
        <Txt color={ink} weight="display" size={32}>
          {total} {total === 1 ? 'video' : 'videos'} watched
        </Txt>
      </Panel>
      <Panel>
        <Txt weight="display" size={23}>
          Enjoying game night?
        </Txt>
        <Txt color={t.muted}>
          Watching a video ad helps support development and adds one to your total. Every game is free to
          play, with or without ads.
        </Txt>
        <Rewarded />
      </Panel>
      <View style={{ gap: 10 }}>
        <Caption>On this device</Caption>
        <Panel style={{ gap: 0, paddingVertical: 6 }}>
          <Row title="Today" right={<Txt>{count(today.getTime())}</Txt>} />
          <Divider />
          <Row title="Past 7 days" right={<Txt>{count(now.getTime() - 7 * 86400000)}</Txt>} />
          <Divider />
          <Row
            title="Last watched"
            right={<Txt>{last ? new Date(last).toLocaleDateString() : 'Never'}</Txt>}
          />
        </Panel>
      </View>
      {total > 0 && (
        <Button
          label="Reset video history"
          kind="danger"
          onPress={() =>
            confirmAction(
              'Reset video history?',
              'Your video total and level will return to zero.',
              'Reset',
              () => actions.update({ ads: { total: 0, last: null, views: [] } }),
            )
          }
        />
      )}
    </Screen>
  );
}
