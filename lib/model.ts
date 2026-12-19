export type Mode = 'spy' | 'range';
export const modeName = { spy: 'Guess the Spy', range: 'Range Game' };
export const minPlayers = 3;
export const maxPlayers = 15;

export interface Player {
  id: string;
  name: string;
}

export interface Group {
  id: string;
  name: string;
  players: Player[];
}

export interface Options {
  category: string | null;
  spies: number | 'random';
  minutes: number;
}

export interface Scheme {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
}

export const schemes: Scheme[] = [
  { name: 'Ocean Blue', primary: '#007AFF', secondary: '#2196F3', accent: '#5AC8FA' },
  { name: 'Lime', primary: '#D2F769', secondary: '#A4D94A', accent: '#EBFFAE' },
  { name: 'Lilac', primary: '#BDA3FF', secondary: '#9866EF', accent: '#E2D5FF' },
  { name: 'Forest Green', primary: '#4CAF50', secondary: '#2E7D32', accent: '#81C784' },
  { name: 'Sunset Orange', primary: '#FF9500', secondary: '#FF6F00', accent: '#FFB74D' },
  { name: 'Purple Magic', primary: '#9C27B0', secondary: '#6A1B9A', accent: '#BA68C8' },
  { name: 'Ruby Red', primary: '#F44336', secondary: '#C62828', accent: '#E57373' },
  { name: 'Golden Yellow', primary: '#FFC107', secondary: '#F57C00', accent: '#FFD54F' },
  { name: 'Midnight Dark', primary: '#37474F', secondary: '#263238', accent: '#607D8B' },
  { name: 'Pink Passion', primary: '#E91E63', secondary: '#AD1457', accent: '#F06292' },
];

export interface Settings {
  appearance: 'light' | 'dark' | 'system';
  colorScheme: Scheme;
  customSchemes: Scheme[];
  defaultGameMode: Mode;
  rolesEnabled: boolean;
  autoStartTimer: boolean;
  revealOtherSpies: boolean;
  playerPresetsEnabled: boolean;
  soundEnabled: boolean;
  vibrationsEnabled: boolean;
  minSpies: number;
  maxSpies: number;
  topicCooldownHours: number;
}

export const defaultSettings: Settings = {
  appearance: 'dark',
  colorScheme: schemes[0],
  customSchemes: [],
  defaultGameMode: 'spy',
  rolesEnabled: true,
  autoStartTimer: true,
  revealOtherSpies: false,
  playerPresetsEnabled: true,
  soundEnabled: true,
  vibrationsEnabled: true,
  minSpies: 1,
  maxSpies: 3,
  topicCooldownHours: 24,
};

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.floor(value)));
}

export function clean(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

export function keyFor(value: string) {
  return clean(value).normalize('NFC').toLowerCase();
}

export function newId() {
  return 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

export function playerError(players: Player[], name: string, editing?: string) {
  if (!clean(name)) return 'Enter a name.';
  if (!editing && players.length >= maxPlayers) return 'The group is full.';
  if (players.some((p) => p.id !== editing && keyFor(p.name) === keyFor(name))) {
    return 'That name is taken. Try a nickname.';
  }
  return null;
}

export function withPlayer(players: Player[], name: string, editing?: string): Player[] {
  if (playerError(players, name, editing)) return players;
  if (editing) return players.map((p) => (p.id === editing ? { ...p, name: clean(name) } : p));
  return [...players, { id: newId(), name: clean(name) }];
}

export function validRoster(players: Player[]) {
  return (
    players.length >= minPlayers &&
    players.length <= maxPlayers &&
    new Set(players.map((p) => p.id)).size === players.length &&
    new Set(players.map((p) => keyFor(p.name))).size === players.length &&
    players.every((p) => p.id && clean(p.name))
  );
}

export function addGuests(players: Player[], count: number) {
  const result = [...players];
  const taken = new Set(players.map((p) => keyFor(p.name)));
  for (let n = 1; result.length < Math.min(maxPlayers, players.length + count); n++) {
    const name = 'Player ' + n;
    if (!taken.has(keyFor(name))) result.push({ id: newId(), name });
  }
  return result;
}
