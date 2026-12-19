import { rangeIcons, wordCategories } from '@/data/categories';
import { defaultTopics } from '@/data/default-topics';
import { rangeQuestions } from '@/data/range-questions';
import { clean, keyFor, type Mode } from './model';

export interface Category {
  id: string;
  name: string;
  icon: string;
  useRoles: boolean;
}

export interface Card {
  id: string;
  category: string;
  text: string;
  roles: string[];
  range?: string;
}

// Only additions, edits and removal IDs go to disk. New bundled cards remain discoverable.
export interface Library {
  categories: Category[];
  cards: Card[];
  hidden: string[];
  removed: string[];
}

export function emptyLibrary(): Library {
  return { categories: [], cards: [], hidden: [], removed: [] };
}

export const originals: Record<Mode, { categories: Category[]; cards: Card[] }> = {
  spy: {
    categories: wordCategories,
    cards: defaultTopics.map(({ id, category, name, roles }) => ({ id, category, text: name, roles })),
  },
  range: {
    categories: [...new Set(rangeQuestions.map((q) => q.category))].map((id) => ({
      id,
      name: id,
      icon: rangeIcons[id] ?? '🎯',
      useRoles: false,
    })),
    cards: rangeQuestions.map(({ id, category, prompt, rangePrompt }) => ({
      id,
      category,
      text: prompt,
      range: rangePrompt.replace(/^Range:\s*/i, ''),
      roles: [],
    })),
  },
};

export function upsert<T extends { id: string }>(items: T[], item: T) {
  return items.some((x) => x.id === item.id)
    ? items.map((x) => (x.id === item.id ? item : x))
    : [...items, item];
}

function overlay<T extends { id: string }>(items: T[], changes: T[], deleted: string[]) {
  const map = new Map(items.map((item) => [item.id, item]));
  for (const item of changes) map.set(item.id, item);
  for (const id of deleted) map.delete(id);
  return [...map.values()];
}

export function compileLibrary(mode: Mode, edits: Library) {
  const base = originals[mode];
  const all = overlay(base.categories, edits.categories, []);
  const hidden = new Set(edits.hidden);
  const categories = all.filter((c) => !hidden.has(c.id));
  const byCategory = new Map(categories.map((c) => [c.id, [] as Card[]]));
  const searchKeys = new Map<string, string>();
  const cards = overlay(base.cards, edits.cards, edits.removed).filter((card) => {
    const group = byCategory.get(card.category);
    if (!group) return false;
    searchKeys.set(card.id, keyFor(card.text));
    group.push(card);
    return true;
  });
  return { categories, cards, byCategory, searchKeys, hidden: all.filter((c) => hidden.has(c.id)) };
}

export type Catalogue = ReturnType<typeof compileLibrary>;

export function removeCategory(mode: Mode, edits: Library, id: string): Library {
  if (originals[mode].categories.some((c) => c.id === id)) {
    return { ...edits, hidden: [...new Set([...edits.hidden, id])] };
  }
  return {
    ...edits,
    categories: edits.categories.filter((c) => c.id !== id),
    cards: edits.cards.filter((c) => c.category !== id),
  };
}

export function removeCard(mode: Mode, edits: Library, id: string): Library {
  return {
    ...edits,
    cards: edits.cards.filter((c) => c.id !== id),
    removed: originals[mode].cards.some((c) => c.id === id)
      ? [...new Set([...edits.removed, id])]
      : edits.removed,
  };
}

export function restoreCategory(mode: Mode, edits: Library, id: string): Library {
  const ids = new Set(originals[mode].cards.filter((c) => c.category === id).map((c) => c.id));
  return {
    ...edits,
    categories: edits.categories.filter((c) => c.id !== id),
    hidden: edits.hidden.filter((x) => x !== id),
    cards: edits.cards.filter((c) => !ids.has(c.id)),
    removed: edits.removed.filter((x) => !ids.has(x)),
  };
}

export function safeRoles(roles: string[]) {
  const seen = new Set<string>();
  return roles.map(clean).filter((role) => {
    const key = keyFor(role);
    if (!key || seen.has(key) || /^(spy|spies|impost[eo]r|player \d+)$/.test(key)) return false;
    seen.add(key);
    return true;
  });
}

function quantity(input: string) {
  const match = input.match(/^[£$€¥]?\s*([+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*([°%a-z/ ]*)$/i);
  if (!match) return null;
  const multiplier = /^k$/i.test(match[2]) ? 1000 : 1;
  return Number(match[1].replace(/,/g, '')) * multiplier;
}

function rangeError(value: string) {
  const range = value
    .replace(/^Range:\s*/i, '')
    .trim()
    .replace(/−/g, '-');
  const parts = range.match(/^(.+?)\s*(?:[-–—…]|\bto\b)\s*(.+)$/i);
  if (!parts) return 'Use two numbers, like 10–25.';
  const [, from, to] = parts;
  if (range.includes(':')) {
    // A time range can cross midnight.
    const clock = /^(?:[01]?\d|2[0-3]):[0-5]\d$/;
    if (!clock.test(from) || !clock.test(to)) return 'Use two 24-hour times, like 20:00–4:00.';
    return Number(from.replace(':', '')) === Number(to.replace(':', '')) ? 'Use two different times.' : null;
  }
  const low = quantity(from);
  const high = quantity(to);
  if (low == null || high == null) return 'Use two numbers, like 10–25.';
  return low < high ? null : 'Put the smaller number first.';
}

export function cardError(mode: Mode, card: Card, catalogue: Catalogue) {
  if (!clean(card.text)) return mode === 'spy' ? 'Enter a word.' : 'Enter a question.';
  const siblings = catalogue.byCategory.get(card.category);
  if (!siblings) return 'Choose an available category.';
  if (siblings.some((c) => c.id !== card.id && keyFor(c.text) === keyFor(card.text))) {
    return 'Already in this category.';
  }
  if (mode === 'range') return rangeError(card.range ?? '');
  return null;
}
