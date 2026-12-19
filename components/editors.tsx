import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { EyeOff, Plus, RotateCcw, Trash2 } from '@/components/icons';
import { actions, useGame } from '@/hooks/use-game';
import { ink, useTheme } from '@/hooks/use-theme';
import {
  cardError,
  originals,
  removeCard,
  removeCategory,
  restoreCategory,
  safeRoles,
  upsert,
  type Card,
  type Category,
} from '@/lib/library';
import { clean, keyFor, newId, type Mode } from '@/lib/model';
import { Button, Caption, confirmAction, ErrorText, Field, line, Sheet, Toggle, Txt } from './ui';

type EditorProps = { mode: Mode; close: () => void };
const icons = ['🎲', '👻', '🍿', '🪩', '🪐', '🛸', '💎', '⚡', '🐙', '🌈', '🎮', '🚀'];

export function CategoryEditor({
  mode,
  category,
  close,
  removed,
}: EditorProps & {
  category?: Category;
  removed?: () => void;
}) {
  const t = useTheme();
  const library = useGame((s) => s.profile.libraries[mode]);
  const catalogue = useGame((s) => s.catalogue[mode]);
  const [name, setName] = useState(category?.name ?? '');
  const [icon, setIcon] = useState(category?.icon ?? icons[0]);
  const [roles, setRoles] = useState(category?.useRoles ?? mode === 'spy');
  const builtIn = originals[mode].categories.some((c) => c.id === category?.id);
  const duplicate = [...catalogue.categories, ...catalogue.hidden].some(
    (c) => c.id !== category?.id && keyFor(name) === keyFor(c.name),
  );
  const save = () => {
    if (!clean(name) || duplicate) return;
    const item = {
      id: category?.id ?? newId(),
      name: clean(name),
      icon: clean(icon) || '🎲',
      useRoles: roles,
    };
    actions.editLibrary(mode, { ...library, categories: upsert(library.categories, item) });
    close();
  };

  return (
    <Sheet title={category ? 'Edit category' : 'New category'} close={close}>
      <Caption>Name</Caption>
      <Field
        placeholder="Category name"
        value={name}
        onChangeText={setName}
        autoCapitalize="words"
        maxLength={48}
      />
      <ErrorText>{duplicate && 'That name is already used, including hidden categories.'}</ErrorText>
      <Caption>Icon</Caption>
      <View style={{ ...line, flexWrap: 'wrap', gap: 5 }}>
        {icons.map((emoji) => (
          <Pressable
            key={emoji}
            accessibilityRole="button"
            accessibilityLabel={'Choose ' + emoji}
            accessibilityState={{ selected: emoji === icon }}
            aria-pressed={emoji === icon}
            onPress={() => setIcon(emoji)}
            style={{
              width: 46,
              height: 46,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: emoji === icon ? t.accent : t.raised,
              borderRadius: 14,
            }}
          >
            <Txt size={23} color={ink}>
              {emoji}
            </Txt>
          </Pressable>
        ))}
      </View>
      <Field
        accessibilityLabel="Custom icon"
        value={icon}
        onChangeText={setIcon}
        selectTextOnFocus
        maxLength={12}
        placeholder="Type an emoji"
      />
      {mode === 'spy' && (
        <Toggle
          title="Character roles"
          detail="Use characters when roles are on for the game."
          value={roles}
          change={setRoles}
        />
      )}
      <Button
        label={category ? 'Save category' : 'Create category'}
        disabled={!clean(name) || duplicate}
        onPress={save}
      />
      {category && builtIn && (
        <Button
          label="Restore original cards"
          kind="quiet"
          icon={RotateCcw}
          onPress={() =>
            confirmAction(
              'Restore ' + category.name + '?',
              'Undo changes to its built-in cards, name and icon. Your own cards will stay.',
              'Restore',
              () => {
                actions.editLibrary(mode, restoreCategory(mode, library, category.id));
                close();
              },
            )
          }
        />
      )}
      {category && (
        <Button
          label={builtIn ? 'Hide category' : 'Delete category'}
          kind="danger"
          icon={builtIn ? EyeOff : Trash2}
          onPress={() =>
            confirmAction(
              (builtIn ? 'Hide ' : 'Delete ') + category.name + '?',
              builtIn
                ? 'Exclude this category from all rounds. You can restore it in the library.'
                : 'This will permanently delete all cards in the category.',
              builtIn ? 'Hide' : 'Delete',
              () => {
                actions.editLibrary(mode, removeCategory(mode, library, category.id));
                close();
                removed?.();
              },
            )
          }
        />
      )}
    </Sheet>
  );
}

export function CardEditor({
  mode,
  category,
  card,
  close,
}: EditorProps & { category: Category; card?: Card }) {
  const t = useTheme();
  const library = useGame((s) => s.profile.libraries[mode]);
  const catalogue = useGame((s) => s.catalogue[mode]);
  const [text, setText] = useState(card?.text ?? '');
  const [extra, setExtra] = useState(card?.range ?? card?.roles.join(', ') ?? '');
  const [added, setAdded] = useState('');
  const spy = mode === 'spy';
  const label = spy ? 'word' : 'question';
  const roles = extra.split(',').map(clean).filter(Boolean);
  const entry: Card = { id: card?.id ?? '', text: clean(text), category: category.id, roles: [] };
  if (spy) entry.roles = category.useRoles ? safeRoles(roles) : (card?.roles ?? []);
  else entry.range = clean(extra).replace(/^Range:\s*/i, '');
  const error =
    spy && category.useRoles && roles.length !== entry.roles.length
      ? 'Use distinct characters. Spy and numbered players are reserved.'
      : cardError(mode, entry, catalogue);
  const save = (another: boolean) => {
    if (error) return;
    const next = { ...entry, id: entry.id || newId() };
    actions.editLibrary(mode, { ...library, cards: upsert(library.cards, next) });
    if (!another) return close();
    setAdded(entry.text);
    setText('');
    setExtra('');
  };

  return (
    <Sheet title={(card ? 'Edit ' : 'New ') + label} close={close}>
      <Txt color={t.muted}>
        {category.icon} {category.name}
      </Txt>
      {!!added && (
        <Txt color={t.success} size={14} accessibilityLiveRegion="polite">
          Added “{added}”
        </Txt>
      )}
      <Caption>{spy ? 'Secret word' : 'Question'}</Caption>
      <Field
        value={text}
        onChangeText={setText}
        placeholder={spy ? 'Word or phrase' : 'Ask for a number'}
        multiline={!spy}
        maxLength={spy ? 90 : 240}
        autoCapitalize="sentences"
      />
      {spy && category.useRoles && (
        <>
          <Caption>Characters · Optional</Caption>
          <Field
            value={extra}
            onChangeText={setExtra}
            placeholder="Chef, server, customer"
            maxLength={500}
            multiline
          />
          <Txt size={14} color={t.muted}>
            Separate characters with commas. Only people who get the word see one.
          </Txt>
        </>
      )}
      {!spy && (
        <>
          <Caption>Spy range</Caption>
          <Field value={extra} onChangeText={setExtra} placeholder="10–25" maxLength={50} />
          <Txt size={14} color={t.muted}>
            Spies get these numbers instead of the question.
          </Txt>
        </>
      )}
      <ErrorText>{text.trim() && (spy || extra.trim()) && error}</ErrorText>
      <Button label={'Save ' + label} disabled={!!error} onPress={() => save(false)} />
      {!card && (
        <Button
          label="Save & add another"
          kind="quiet"
          disabled={!!error}
          icon={Plus}
          onPress={() => save(true)}
        />
      )}
      {card && (
        <Button
          label={'Delete ' + label}
          icon={Trash2}
          kind="danger"
          onPress={() =>
            confirmAction(
              'Delete ' + label + '?',
              '“' + card.text + '” will no longer appear in games.',
              'Delete',
              () => {
                actions.editLibrary(mode, removeCard(mode, library, card.id));
                close();
              },
            )
          }
        />
      )}
    </Sheet>
  );
}
