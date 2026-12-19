import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { BookOpen, CircleHelp, ExternalLink, Heart, History, RotateCcw, Shuffle } from '@/components/icons';
import { Colors, Swatch } from '@/components/colors';
import {
  Button,
  Caption,
  confirmAction,
  Divider,
  ErrorText,
  Field,
  Panel,
  Row,
  Screen,
  Segment,
  Sheet,
  Stepper,
  Toggle,
  Txt,
} from '@/components/ui';
import { actions, useGame } from '@/hooks/use-game';
import { useTheme } from '@/hooks/use-theme';
import { emptyLibrary } from '@/lib/library';
import { defaultSettings, maxPlayers, modeName } from '@/lib/model';
import { freshProfile } from '@/lib/profile';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Caption>{title}</Caption>
      <Panel style={{ paddingVertical: 10, gap: 3 }}>{children}</Panel>
    </View>
  );
}

function Limits({ close }: { close: () => void }) {
  const t = useTheme();
  const { minSpies, maxSpies } = useGame((s) => s.profile.settings);
  return (
    <Sheet title="Random spy count" close={close}>
      <Txt color={t.muted}>
        Choose the limits for Random. Each round keeps at least one non-spy, even with a small group.
      </Txt>
      <Row
        title="Minimum"
        right={
          <Stepper
            label="minimum"
            value={minSpies}
            min={1}
            max={maxSpies}
            change={(minSpies) => actions.settings({ minSpies })}
          />
        }
      />
      <Row
        title="Maximum"
        right={
          <Stepper
            label="maximum"
            value={maxSpies}
            min={minSpies}
            max={maxPlayers - 1}
            change={(maxSpies) => actions.settings({ maxSpies })}
          />
        }
      />
      <Button label="Done" onPress={close} />
    </Sheet>
  );
}

function Cooldown({ close }: { close: () => void }) {
  const t = useTheme();
  const current = useGame((s) => s.profile.settings.topicCooldownHours);
  const [value, setValue] = useState(String(current));
  const valid = /^\d{1,3}$/.test(value) && Number(value) <= 168;
  const save = () => {
    if (valid) {
      actions.settings({ topicCooldownHours: Number(value) });
      close();
    }
  };
  return (
    <Sheet title="Avoid repeats" close={close}>
      <Txt color={t.muted}>
        Avoid recently played words and questions. If you’ve seen every card, the oldest one comes back first.
      </Txt>
      <Segment
        items={[
          { label: 'Off', value: '0' },
          { label: '1 hr', value: '1' },
          { label: '1 day', value: '24' },
          { label: '1 week', value: '168' },
        ]}
        value={value}
        change={setValue}
      />
      <Caption>Hours between repeats</Caption>
      <Field
        value={value}
        accessibilityLabel="Hours between repeats"
        onChangeText={setValue}
        selectTextOnFocus
        keyboardType="number-pad"
        maxLength={3}
        returnKeyType="done"
        onSubmitEditing={save}
      />
      <ErrorText>{!valid && 'Enter 0 to 168 hours.'}</ErrorText>
      <Button label="Save" disabled={!valid} onPress={save} />
    </Sheet>
  );
}

export default function Settings() {
  const t = useTheme();
  const [sheet, setSheet] = useState<'colors' | 'limits' | 'cooldown' | null>(null);
  const [linkError, setError] = useState(false);
  const close = () => setSheet(null);
  const settings = useGame((s) => s.profile.settings);
  const { appearance, colorScheme, defaultGameMode, topicCooldownHours, minSpies, maxSpies } = settings;
  const reset = () =>
    confirmAction(
      'Reset preferences?',
      'Round options and preferences will return to their defaults. You’ll keep players, groups, saved palettes and library edits.',
      'Reset',
      () =>
        actions.update({
          settings: { ...defaultSettings, customSchemes: settings.customSchemes },
          options: freshProfile().options,
        }),
    );
  const resetLibrary = () =>
    confirmAction(
      'Reset both libraries?',
      'This permanently deletes your custom categories, words and questions. It restores every original card and clears recent plays.',
      'Reset both',
      () =>
        actions.update({
          libraries: { spy: emptyLibrary(), range: emptyLibrary() },
          history: { spy: {}, range: {} },
        }),
    );
  return (
    <Screen style={{ gap: 24 }}>
      <View style={{ gap: 12 }}>
        <Caption>Appearance</Caption>
        <Segment
          items={[
            { label: 'Light', value: 'light' },
            { label: 'Dark', value: 'dark' },
            { label: 'System', value: 'system' },
          ]}
          value={appearance}
          change={(appearance) => actions.settings({ appearance })}
        />
        <Panel style={{ paddingVertical: 6 }}>
          <Row
            title="Color palette"
            leading={<Swatch scheme={colorScheme} />}
            detail={colorScheme.name}
            onPress={() => setSheet('colors')}
          />
        </Panel>
      </View>
      <View style={{ gap: 12 }}>
        <Caption>First game on home</Caption>
        <Segment
          items={[
            { label: modeName.spy, value: 'spy' },
            { label: modeName.range, value: 'range' },
          ]}
          value={defaultGameMode}
          change={(defaultGameMode) => actions.settings({ defaultGameMode })}
        />
      </View>
      <Group title="House rules">
        <Toggle
          title="Character roles"
          value={settings.rolesEnabled}
          change={(rolesEnabled) => actions.settings({ rolesEnabled })}
          detail="Give players characters when a word has them."
        />
        <Divider />
        <Toggle
          title="Reveal other spies"
          value={settings.revealOtherSpies}
          change={(revealOtherSpies) => actions.settings({ revealOtherSpies })}
          detail="Show spies who’s on their team."
        />
        <Divider />
        <Toggle
          title="Auto-start timer"
          value={settings.autoStartTimer}
          change={(autoStartTimer) => actions.settings({ autoStartTimer })}
          detail="Start after everyone checks their role."
        />
        <Divider />
        <Row
          title="Random spy count"
          icon={Shuffle}
          detail={minSpies === maxSpies ? 'Always ' + minSpies : minSpies + ' to ' + maxSpies + ' spies'}
          onPress={() => setSheet('limits')}
        />
        <Divider />
        <Row
          title="Avoid repeats"
          icon={History}
          detail={
            topicCooldownHours
              ? 'For ' + topicCooldownHours + (topicCooldownHours === 1 ? ' hour' : ' hours')
              : 'Off'
          }
          onPress={() => setSheet('cooldown')}
        />
      </Group>
      <Group title="On this device">
        <Toggle
          title="Show saved groups"
          value={settings.playerPresetsEnabled}
          change={(playerPresetsEnabled) => actions.settings({ playerPresetsEnabled })}
        />
        <Divider />
        <Toggle
          title="Timer chime"
          value={settings.soundEnabled}
          change={(soundEnabled) => actions.settings({ soundEnabled })}
        />
        <Divider />
        <Toggle
          title="Haptic feedback"
          value={settings.vibrationsEnabled}
          change={(vibrationsEnabled) => actions.settings({ vibrationsEnabled })}
        />
      </Group>
      <Group title="About Spy">
        <Row title="How to play" icon={CircleHelp} onPress={() => router.push('/guide')} />
        <Divider />
        <Row
          title="Topic library"
          icon={BookOpen}
          onPress={() => router.push(defaultGameMode === 'spy' ? '/topics' : '/range-topics')}
        />
        <Divider />
        <Row title="Support Spy" icon={Heart} onPress={() => router.push('/ad-stats')} />
        <Divider />
        <Row
          title="Advay Chandorkar"
          detail="advay.ca"
          icon={ExternalLink}
          onPress={() => {
            setError(false);
            Linking.openURL('https://advay.ca').catch(() => setError(true));
          }}
        />
        <ErrorText>{linkError && 'Couldn’t open the site. Visit advay.ca in your browser.'}</ErrorText>
      </Group>
      <Group title="Reset">
        <Row title="Reset preferences" icon={RotateCcw} onPress={reset} color={t.danger} />
        <Divider />
        <Row title="Reset both libraries" icon={RotateCcw} onPress={resetLibrary} color={t.danger} />
      </Group>
      <Txt center color={t.dim} size={14}>
        Spy · Version {Constants.expoConfig?.version}
      </Txt>
      {sheet === 'colors' && <Colors close={close} />}
      {sheet === 'limits' && <Limits close={close} />}
      {sheet === 'cooldown' && <Cooldown close={close} />}
    </Screen>
  );
}
