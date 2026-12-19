import { useDeferredValue, useRef, useState } from 'react';
import { FlatList, Keyboard, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { ChevronRight, EyeOff, Pencil, Plus, RotateCcw, Search, X } from '@/components/icons';
import { actions, useGame } from '@/hooks/use-game';
import { useTheme } from '@/hooks/use-theme';
import { feedback } from '@/lib/feedback';
import { type Card, type Category, originals } from '@/lib/library';
import { keyFor, modeName, type Mode } from '@/lib/model';
import { CardEditor, CategoryEditor } from './editors';
import { back, Button, Field, frame, IconButton, line, Row, Screen, Segment, Txt } from './ui';

type Result = { category: Category; card?: Card; custom?: boolean };
type Editor = { type: 'category' } | ({ type: 'card' } & Result);
const modes = (['spy', 'range'] as const).map((value) => ({ value, label: modeName[value] }));

function ResultRow({
  category,
  count,
  card,
  custom,
  detail,
  open,
}: Result & { count: number; detail: boolean; open: () => void }) {
  const t = useTheme();
  let hint = count + (count === 1 ? ' card' : ' cards') + (custom ? ' · Custom' : '');
  if (card) {
    if (card.range) hint = 'Range · ' + card.range;
    else if (!category.useRoles) hint = 'Characters off';
    else if (!card.roles.length) hint = 'No character';
    else hint = card.roles.length === 1 ? '1 character' : card.roles.length + ' characters';
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={card ? 'Edit ' + card.text : category.name}
      accessibilityHint={hint}
      onPress={() => {
        feedback();
        open();
      }}
      style={({ pressed }) => [
        line,
        {
          padding: 16,
          minHeight: 70,
          borderRadius: 20,
          borderCurve: 'continuous',
          backgroundColor: pressed ? t.raised : t.surface,
          gap: 14,
        },
      ]}
    >
      {!detail && (
        <View
          style={{
            width: 44,
            minHeight: 44,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: t.raised,
            borderRadius: 14,
          }}
        >
          <Txt size={23} maxFontSizeMultiplier={1.15} numberOfLines={1}>
            {category.icon}
          </Txt>
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <Txt size={17} weight="bold">
          {card?.text ?? category.name}
        </Txt>
        <Txt size={14} color={t.muted}>
          {card && !detail ? category.name + ' · ' : ''}
          {hint}
        </Txt>
      </View>
      {card ? <Pencil size={17} color={t.dim} /> : <ChevronRight size={19} color={t.dim} />}
    </Pressable>
  );
}

export function LibraryScreen({ initialMode, categoryId }: { initialMode: Mode; categoryId?: string }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState(initialMode);
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const reference = useRef<FlatList<Result>>(null);
  const catalogue = useGame((s) => s.catalogue[mode]);
  const edits = useGame((s) => s.profile.libraries[mode]);
  const { categories, byCategory, cards, searchKeys, hidden } = catalogue;
  const category = categories.find((c) => c.id === categoryId);
  const query = keyFor(useDeferredValue(search));
  const spy = mode === 'spy';
  const label = spy ? 'word' : 'question';
  const title = category?.name ?? 'Topic library';

  const results: Result[] = [];
  if (category) {
    for (const card of byCategory.get(category.id) ?? []) {
      if (searchKeys.get(card.id)?.includes(query)) results.push({ category, card });
    }
  } else {
    const indexed = new Map(categories.map((c) => [c.id, c]));
    const builtin = new Set(originals[mode].categories.map((c) => c.id));
    const matches = categories.filter((c) => keyFor(c.name).includes(query));
    matches.sort((a, b) => Number(builtin.has(a.id)) - Number(builtin.has(b.id)));
    for (const c of matches) results.push({ category: c, custom: !builtin.has(c.id) });
    if (query) {
      for (const card of cards) {
        if (searchKeys.get(card.id)?.includes(query))
          results.push({ category: indexed.get(card.category)!, card });
      }
    }
  }
  const filter = (text: string) => {
    setSearch(text);
    reference.current?.scrollToOffset({ offset: 0, animated: false });
  };
  const open = (editor: Editor) => {
    Keyboard.dismiss();
    setEditor(editor);
  };
  const close = () => setEditor(null);
  const add = () => open(category ? { type: 'card', category } : { type: 'category' });
  const addLabel = category ? 'Add ' + label : 'Add category';

  if (categoryId !== undefined && !category) {
    return (
      <Screen centered>
        <Txt size={22} weight="bold" center>
          This category is unavailable.
        </Txt>
        <Button label="Back to library" onPress={back} />
      </Screen>
    );
  }
  return (
    <View style={{ flex: 1, paddingLeft: insets.left, paddingRight: insets.right }}>
      <Stack.Screen
        options={{ title, headerRight: () => <IconButton label={addLabel} icon={Plus} onPress={add} /> }}
      />
      <View style={[frame, { gap: 12, paddingTop: 8, paddingBottom: 13 }]}>
        {category ? (
          <Row
            leading={<Txt size={24}>{category.icon}</Txt>}
            title="Edit category"
            detail={modeName[mode]}
            right={<Pencil size={19} color={t.muted} />}
            onPress={() => open({ type: 'category' })}
          />
        ) : (
          <Segment
            items={modes}
            value={mode}
            color={spy ? t.accent : t.range}
            change={(m) => {
              setMode(m);
              filter('');
            }}
          />
        )}
        <View
          style={{ ...line, borderRadius: 17, backgroundColor: t.surface, paddingHorizontal: 15, gap: 6 }}
        >
          <Search color={t.dim} size={20} />
          <Field
            value={search}
            placeholder={category ? 'Search ' + label + 's' : 'Search categories and ' + label + 's'}
            autoCapitalize="none"
            returnKeyType="search"
            onChangeText={filter}
            style={{ flex: 1, paddingHorizontal: 4, backgroundColor: 'transparent' }}
          />
          {!!search && (
            <IconButton icon={X} size={19} plain label="Clear search" onPress={() => filter('')} />
          )}
        </View>
      </View>
      <FlatList
        ref={reference}
        automaticallyAdjustKeyboardInsets
        contentInsetAdjustmentBehavior="automatic"
        data={results}
        keyExtractor={({ category, card }) => (card ? 'item-' + card.id : 'section-' + category.id)}
        contentContainerStyle={[frame, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={12}
        windowSize={7}
        ItemSeparatorComponent={() => <View style={{ height: 9 }} />}
        renderItem={({ item }) => (
          <ResultRow
            {...item}
            count={byCategory.get(item.category.id)?.length ?? 0}
            detail={!!category}
            open={() =>
              item.card
                ? open({ type: 'card', ...item })
                : router.push({ pathname: '/category', params: { mode, id: item.category.id } })
            }
          />
        )}
        ListEmptyComponent={
          <View style={{ gap: 16, paddingVertical: 24 }}>
            <Txt weight="display" center size={27}>
              {query ? 'No matches' : category ? 'No cards yet' : 'No categories yet'}
            </Txt>
            <Button
              label={query ? 'Clear search' : addLabel}
              kind="secondary"
              onPress={() => (query ? filter('') : add())}
            />
          </View>
        }
        ListFooterComponent={
          !category && !query && hidden.length ? (
            <View style={{ gap: 9, paddingVertical: 24 }}>
              <View style={line}>
                <EyeOff size={18} color={t.muted} />
                <Txt weight="bold" color={t.muted}>
                  Hidden categories
                </Txt>
              </View>
              {hidden.map((c) => (
                <Row
                  key={c.id}
                  title={c.name}
                  label={'Restore ' + c.name}
                  right={<RotateCcw color={t.tint} size={19} />}
                  onPress={() =>
                    actions.editLibrary(mode, { ...edits, hidden: edits.hidden.filter((id) => id !== c.id) })
                  }
                />
              ))}
            </View>
          ) : undefined
        }
      />
      {editor?.type === 'category' && (
        <CategoryEditor mode={mode} category={category} close={close} removed={back} />
      )}
      {editor?.type === 'card' && (
        <CardEditor mode={mode} category={editor.category} card={editor.card} close={close} />
      )}
    </View>
  );
}
