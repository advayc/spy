import { useState } from 'react';
import { Keyboard, View } from 'react-native';
import { router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Drama,
  Layers3,
  Shuffle,
  UserRoundSearch,
  VenetianMask,
} from '@/components/icons';
import { actions, useGame } from '@/hooks/use-game';
import { useTheme } from '@/hooks/use-theme';
import { randomBounds } from '@/lib/game';
import { clean, keyFor, minPlayers, playerError, withPlayer, type Mode } from '@/lib/model';
import { Players } from './players';
import {
  Button,
  Caption,
  Divider,
  ErrorText,
  Field,
  IconButton,
  line,
  Panel,
  Row,
  Screen,
  Segment,
  Sheet,
  Stepper,
  Toggle,
  Txt,
} from './ui';

function CategoryPicker({ mode, close }: { mode: Mode; close: () => void }) {
  const t = useTheme();
  const [query, setQuery] = useState('');
  const { cards, categories, byCategory } = useGame((s) => s.catalogue[mode]);
  const selected = useGame((s) => s.profile.options[mode].category);
  const filtered = categories.filter((c) => keyFor(c.name).includes(keyFor(query)));
  const choose = (category: string | null) => {
    actions.configure(mode, { category });
    close();
  };
  const mark = (active: boolean) => (active ? <Check color={t.tint} size={22} /> : <View />);
  return (
    <Sheet title="Choose a category" close={close}>
      <Field
        placeholder="Search categories"
        value={query}
        onChangeText={setQuery}
        clearButtonMode="while-editing"
      />
      <Row
        icon={Layers3}
        title="Edit topic library"
        onPress={() => {
          close();
          router.push(mode === 'spy' ? '/topics' : '/range-topics');
        }}
      />
      {!query && (
        <Row
          icon={Shuffle}
          title="All categories"
          detail={cards.length === 1 ? '1 card' : cards.length + ' cards'}
          onPress={() => choose(null)}
          selected={selected === null}
          disabled={!cards.length}
          right={mark(selected === null)}
        />
      )}
      {filtered.map((c) => {
        const count = byCategory.get(c.id)?.length ?? 0;
        return (
          <Row
            key={c.id}
            leading={<Txt size={22}>{c.icon}</Txt>}
            title={c.name}
            detail={count ? count + (count === 1 ? ' card' : ' cards') : 'Add cards in the library'}
            selected={c.id === selected}
            onPress={() => choose(c.id)}
            disabled={!count}
            right={mark(c.id === selected)}
          />
        );
      })}
      {!filtered.length && <Txt color={t.muted}>No categories found.</Txt>}
    </Sheet>
  );
}

function CountPicker({ mode, close }: { mode: Mode; close: () => void }) {
  const settings = useGame((s) => s.profile.settings);
  const count = useGame((s) => Math.max(minPlayers, s.profile.players.length));
  const spies = useGame((s) => s.profile.options[mode].spies);
  const bounds = randomBounds(count, settings);
  const t = useTheme();
  const choose = (spies: number | 'random') => actions.configure(mode, { spies });
  return (
    <Sheet title="Spies" close={close}>
      <Segment
        items={[
          { label: 'Choose', value: 'fixed' },
          { label: 'Random', value: 'random' },
        ]}
        value={spies === 'random' ? 'random' : 'fixed'}
        change={(v) => choose(v === 'random' ? v : 1)}
      />
      {spies === 'random' ? (
        <Txt color={t.muted}>
          {bounds.min === bounds.max
            ? 'This group can have ' + countLabel(bounds.min) + ' with your current limits.'
            : 'The game will secretly pick between ' +
              bounds.min +
              ' and ' +
              bounds.max +
              ' spies. Set the limits in Settings.'}
        </Txt>
      ) : (
        <>
          <Row
            title="Number of spies"
            right={<Stepper label="spies" value={spies} min={1} max={count - 1} change={choose} />}
          />
          <Txt color={t.muted} size={15}>
            {spies * 2 >= count
              ? 'Half or more of the group will be spies. Try fewer for a closer vote.'
              : 'One spy works well with smaller groups.'}
          </Txt>
        </>
      )}
      <Toggle
        title="Reveal other spies"
        detail="Let spies see their teammates on their cards."
        value={settings.revealOtherSpies}
        change={(revealOtherSpies) => actions.settings({ revealOtherSpies })}
      />
      <Button label="Done" onPress={close} />
    </Sheet>
  );
}

function TimerPicker({ mode, close }: { mode: Mode; close: () => void }) {
  const minutes = useGame((s) => s.profile.options[mode].minutes);
  const auto = useGame((s) => s.profile.settings.autoStartTimer);
  const choose = (minutes: number) => actions.configure(mode, { minutes });
  return (
    <Sheet title="Discussion timer" close={close}>
      <Segment
        items={[0, 3, 5, 8, 10, 15].map((m) => ({ label: m ? m + 'm' : 'Off', value: m }))}
        value={minutes}
        change={choose}
      />
      <Row
        title="Minutes"
        right={<Stepper label="minutes" value={minutes} min={0} max={60} change={choose} />}
      />
      {minutes > 0 && (
        <Toggle
          title="Auto-start"
          detail="Start timing when the last player hides their card."
          value={auto}
          change={(autoStartTimer) => actions.settings({ autoStartTimer })}
        />
      )}
      <Button label="Done" onPress={close} />
    </Sheet>
  );
}

export function countLabel(count: number) {
  return count + (count === 1 ? ' spy' : ' spies');
}

export function Setup({ mode }: { mode: Mode }) {
  const t = useTheme();
  const [sheet, setSheet] = useState<'category' | 'spies' | 'timer' | null>(null);
  const [name, setName] = useState('');
  const [failed, setFailed] = useState(false);
  const options = useGame((s) => s.profile.options[mode]);
  const players = useGame((s) => s.profile.players);
  const roles = useGame((s) => s.profile.settings.rolesEnabled);
  const { categories, cards, byCategory } = useGame((s) => s.catalogue[mode]);
  const category = categories.find((c) => c.id === options.category);
  const available = category ? byCategory.get(category.id)!.length : cards.length;
  const categoryLabel = category ? category.icon + '  ' + category.name : 'All categories';
  const spyLabel = options.spies === 'random' ? 'Random' : countLabel(options.spies);
  const timerLabel = options.minutes ? options.minutes + ' min' : 'Off';
  const pending = !!clean(name);
  const needed = minPlayers - players.length - (pending ? 1 : 0);
  const disabled = needed > 0 || !available || (pending && !!playerError(players, name));
  const close = () => setSheet(null);
  const deal = () => {
    Keyboard.dismiss();
    if (disabled) return;
    if (pending) {
      actions.update({ players: withPlayer(players, name) });
      setName('');
    }
    if (actions.start(mode)) {
      setFailed(false);
      router.push(mode === 'spy' ? '/game' : '/range-play');
    } else {
      setFailed(true);
    }
  };
  const open = (type: typeof sheet) => {
    Keyboard.dismiss();
    setSheet(type);
  };
  const footer = (
    <>
      <ErrorText>
        {!available
          ? 'This category is empty. Choose another or add a card.'
          : failed
            ? 'Couldn’t deal. Check the players and category.'
            : null}
      </ErrorText>
      <Button
        label={
          needed > 0
            ? 'Add ' + needed + ' more ' + (needed === 1 ? 'player' : 'players')
            : pending
              ? 'Add player & deal'
              : 'Deal cards'
        }
        disabled={disabled}
        onPress={deal}
        color={mode === 'spy' ? t.accent : t.range}
        trailing={disabled ? undefined : ArrowRight}
      />
    </>
  );
  return (
    <Screen footer={footer} style={{ gap: 14 }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              label="How to play"
              icon={CircleHelp}
              onPress={() => router.push({ pathname: '/guide', params: { mode } })}
            />
          ),
        }}
      />
      <Players name={name} setName={setName} />
      <View style={{ gap: 10 }}>
        <View style={[line, { justifyContent: 'space-between' }]}>
          <Txt accessibilityRole="header" size={26} weight="display">
            Round rules
          </Txt>
          <Caption>{mode === 'spy' ? 'Words' : 'Numbers'}</Caption>
        </View>
        <Panel style={{ gap: 2, paddingVertical: 8 }}>
          <Row
            title="Category"
            icon={Layers3}
            onPress={() => open('category')}
            value={categoryLabel}
            right={<Choice value={categoryLabel} />}
          />
          <Divider />
          <Row
            title="Spies"
            icon={mode === 'spy' ? VenetianMask : UserRoundSearch}
            onPress={() => open('spies')}
            value={spyLabel}
            right={<Choice value={spyLabel} />}
          />
          <Divider />
          <Row
            title="Timer"
            icon={Clock3}
            onPress={() => open('timer')}
            value={timerLabel}
            right={<Choice value={timerLabel} />}
          />
          {mode === 'spy' && category?.useRoles !== false && (
            <>
              <Divider />
              <Toggle
                title="Character roles"
                icon={Drama}
                value={roles}
                change={(rolesEnabled) => actions.settings({ rolesEnabled })}
              />
            </>
          )}
        </Panel>
      </View>
      {sheet === 'category' && <CategoryPicker mode={mode} close={close} />}
      {sheet === 'spies' && <CountPicker mode={mode} close={close} />}
      {sheet === 'timer' && <TimerPicker mode={mode} close={close} />}
    </Screen>
  );
}

function Choice({ value }: { value: string }) {
  const t = useTheme();
  return (
    <View style={{ ...line, maxWidth: '55%', gap: 6 }}>
      <Txt weight="bold" size={15} color={t.tint} numberOfLines={2} style={{ flexShrink: 1 }}>
        {value}
      </Txt>
      <ChevronRight size={17} color={t.dim} />
    </View>
  );
}
