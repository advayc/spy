import { useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { Bookmark, Check, Pencil, Plus, Trash2, UsersRound } from '@/components/icons';
import { actions, useGame } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import { feedback } from '@/lib/feedback';
import {
  addGuests,
  clean,
  keyFor,
  maxPlayers,
  minPlayers,
  newId,
  playerError,
  withPlayer,
  type Player,
} from '@/lib/model';
import {
  Button,
  Caption,
  confirmAction,
  Divider,
  ErrorText,
  Field,
  IconButton,
  line,
  Row,
  Sheet,
  Txt,
} from './ui';

const paints = ['#8BD6FF', '#A7B9FF', '#8DE5DF', '#FFBA9E', '#FFE58C', '#DBB4FF', '#FBAFD4'];

export function Avatar({ name, index, size = 34 }: { name: string; index: number; size?: number }) {
  const guest = /^Player (\d{1,2})$/.exec(name);
  const initial = guest?.[1] ?? Array.from(name)[0]?.toUpperCase() ?? '?';
  return (
    <View
      style={{
        backgroundColor: paints[index % paints.length],
        width: size,
        height: size,
        borderRadius: size / 2,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Txt weight="display" color={ink} size={size * 0.52} maxFontSizeMultiplier={1.12} numberOfLines={1}>
        {initial}
      </Txt>
    </View>
  );
}

function Groups({ close, onLoad }: { close: () => void; onLoad: () => void }) {
  const t = useTheme();
  const players = useGame((s) => s.profile.players);
  const groups = useGame((s) => s.profile.groups);
  const [name, setName] = useState('');
  const duplicate = groups.find((g) => keyFor(g.name) === keyFor(name));
  const save = () => {
    if (!clean(name) || !players.length) return;
    if (duplicate) {
      confirmAction(
        'Replace this group?',
        'This will update the saved names in ' + duplicate.name + '.',
        'Replace',
        () => {
          actions.update({ groups: groups.map((g) => (g.id === duplicate.id ? { ...g, players } : g)) });
          close();
        },
      );
      return;
    }
    actions.update({ groups: [...groups, { id: newId(), name: clean(name), players }] });
    close();
  };
  return (
    <Sheet title="Player groups" close={close}>
      {!!players.length && (
        <>
          <Caption>
            {players.length === 1 ? 'Save this player' : 'Save these ' + players.length + ' players'}
          </Caption>
          <Field
            placeholder="Group name"
            value={name}
            onChangeText={setName}
            maxLength={40}
            onSubmitEditing={save}
            returnKeyType="done"
          />
          <Button
            label={duplicate ? 'Update group' : 'Save group'}
            disabled={!clean(name)}
            onPress={save}
            icon={Bookmark}
          />
          <Divider />
        </>
      )}
      {groups.length ? (
        <Caption>Saved groups</Caption>
      ) : (
        <Txt color={t.muted}>
          {players.length
            ? 'Save a group once to play again in either game.'
            : 'Add players first. You can save a group and use it in either game.'}
        </Txt>
      )}
      {groups.map((g) => {
        const selected =
          players.length === g.players.length && players.every((p, i) => p.name === g.players[i].name);
        return (
          <View key={g.id} style={line}>
            <View style={{ flex: 1 }}>
              <Row
                title={g.name}
                label={'Load ' + g.name}
                detail={g.players.map((p) => p.name).join(', ')}
                icon={selected ? Check : UsersRound}
                selected={selected}
                onPress={() => {
                  const load = () => {
                    actions.update({ players: g.players });
                    onLoad();
                    close();
                  };
                  if (players.length && !selected)
                    confirmAction(
                      'Load ' + g.name + '?',
                      'This replaces the current player list.',
                      'Load',
                      load,
                    );
                  else load();
                }}
              />
            </View>
            <IconButton
              icon={Trash2}
              label={'Delete ' + g.name}
              size={19}
              color={t.danger}
              plain
              onPress={() =>
                confirmAction('Delete group?', g.name + ' will be removed from saved groups.', 'Delete', () =>
                  actions.update({ groups: groups.filter((group) => group.id !== g.id) }),
                )
              }
            />
          </View>
        );
      })}
    </Sheet>
  );
}

function EditPlayer({ player, close }: { player: Player; close: () => void }) {
  const players = useGame((s) => s.profile.players);
  const [name, setName] = useState(player.name);
  const error = playerError(players, name, player.id);
  const save = () => {
    if (error) return;
    actions.update({ players: withPlayer(players, name, player.id) });
    close();
  };
  return (
    <Sheet title="Edit player" close={close}>
      <Field
        accessibilityLabel="Player name"
        value={name}
        onChangeText={setName}
        maxLength={32}
        onSubmitEditing={save}
        returnKeyType="done"
        autoFocus
        selectTextOnFocus
      />
      <ErrorText>{error}</ErrorText>
      <Button label="Save name" onPress={save} disabled={!!error} />
      <Button
        label="Remove player"
        kind="danger"
        icon={Trash2}
        onPress={() => {
          actions.update({ players: players.filter((p) => p.id !== player.id) });
          close();
        }}
      />
    </Sheet>
  );
}

export function Players({ name, setName }: { name: string; setName: (name: string) => void }) {
  const t = useTheme();
  const players = useGame((s) => s.profile.players);
  const presets = useGame((s) => s.profile.settings.playerPresetsEnabled);
  const [editing, setEditing] = useState<Player | null>(null);
  const [groups, setGroups] = useState(false);
  const full = players.length >= maxPlayers;
  const error = playerError(players, name);
  const add = () => {
    if (error) return;
    const next = withPlayer(players, name);
    actions.update({ players: next });
    setName('');
    if (next.length === maxPlayers) Keyboard.dismiss();
  };
  const count = Math.max(1, minPlayers - players.length);
  return (
    <View style={{ gap: 10 }}>
      <View style={[line, { gap: 8, flexWrap: 'wrap' }]}>
        <Txt weight="display" size={29} accessibilityRole="header">
          Players
        </Txt>
        <Txt color={t.muted} size={16} weight="bold">
          {players.length}/{maxPlayers}
        </Txt>
        <View style={{ flex: 1 }} />
        {presets && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              Keyboard.dismiss();
              setGroups(true);
            }}
            style={({ pressed }) => [line, { gap: 5, minHeight: 44, opacity: pressed ? 0.65 : 1 }]}
          >
            <Bookmark size={17} color={t.tint} />
            <Txt size={15} color={t.tint} weight="bold">
              Groups
            </Txt>
          </Pressable>
        )}
      </View>
      {!full && (
        <View style={{ ...line, gap: 10 }}>
          <Field
            placeholder="Enter a name"
            style={{ flex: 1, backgroundColor: t.surface, borderRadius: 18, minHeight: 54 }}
            autoCapitalize="words"
            returnKeyType="next"
            submitBehavior="submit"
            value={name}
            onChangeText={setName}
            onSubmitEditing={add}
            maxLength={32}
          />
          <IconButton
            icon={Plus}
            size={26}
            label="Add player"
            onPress={add}
            disabled={!!error}
            bg={t.accent}
            color={ink}
          />
        </View>
      )}
      <ErrorText>{clean(name) && error}</ErrorText>
      {!!players.length && (
        <View style={{ ...line, gap: 8, flexWrap: 'wrap' }}>
          {players.map((p, i) => (
            <Pressable
              key={p.id}
              accessibilityLabel={'Edit ' + p.name}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                setEditing(p);
              }}
              style={({ pressed }) => [
                line,
                {
                  gap: 6,
                  padding: 6,
                  paddingRight: 10,
                  backgroundColor: pressed ? t.raised : t.surface,
                  borderRadius: 26,
                  maxWidth: '100%',
                },
              ]}
            >
              <Avatar name={p.name} index={i} size={32} />
              <Txt weight="bold" size={15} style={{ flexShrink: 1 }}>
                {p.name}
              </Txt>
              <Pencil size={13} color={t.dim} style={{ flexShrink: 0 }} />
            </Pressable>
          ))}
        </View>
      )}
      <View style={{ ...line, justifyContent: 'space-between', flexWrap: 'wrap', gap: 0 }}>
        {!full && !name.trim() && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={count === 1 ? 'Add guest' : 'Add ' + count + ' guests'}
            onPress={() => {
              feedback();
              Keyboard.dismiss();
              actions.update({ players: addGuests(players, count) });
            }}
            style={({ pressed }) => [line, { minHeight: 44, gap: 8, opacity: pressed ? 0.6 : 1 }]}
          >
            {!players.length ? (
              <View style={{ ...line, gap: 0 }}>
                {[0, 1, 2].map((i) => (
                  <View
                    key={i}
                    style={{
                      marginLeft: i ? -8 : 0,
                      borderColor: t.bg,
                      borderWidth: 2,
                      borderRadius: 20,
                    }}
                  >
                    <Avatar name={String(i + 1)} index={i} size={26} />
                  </View>
                ))}
              </View>
            ) : (
              <Plus size={18} color={t.tint} />
            )}
            <Txt color={t.tint} size={15} weight="bold">
              {count === 1 ? 'Add guest' : 'Add ' + count + ' guests'}
            </Txt>
          </Pressable>
        )}
        {full && (
          <Txt color={t.muted} size={14}>
            Group full
          </Txt>
        )}
        {!!players.length && (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              confirmAction('Clear players?', 'Your saved groups will stay available.', 'Clear', () =>
                actions.update({ players: [] }),
              )
            }
            style={{ minHeight: 44, justifyContent: 'center', paddingLeft: 10 }}
          >
            <Txt color={t.muted} size={15} weight="bold">
              Clear
            </Txt>
          </Pressable>
        )}
      </View>
      {editing && <EditPlayer player={editing} close={() => setEditing(null)} />}
      {groups && <Groups close={() => setGroups(false)} onLoad={() => setName('')} />}
    </View>
  );
}
