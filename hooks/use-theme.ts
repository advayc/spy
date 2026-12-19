import { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useGame } from './use-game';

export const ink = '#080F1A';
export const display = 'Bricolage';
export const body = 'DM Sans Medium';
export const bold = 'DM Sans Bold';

function channels(color: string) {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
}

function blend(base: string, tint: string, amount: number) {
  const b = channels(tint);
  return (
    '#' +
    channels(base)
      .map((v, i) =>
        Math.round(v * (1 - amount) + b[i] * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

function lightness(color: string) {
  const [r, g, b] = channels(color)
    .map((v) => v / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function paper(color: string) {
  return lightness(color) > 0.207 ? color : blend(color, '#FFFFFF', 0.55);
}

export function useAppTheme() {
  const system = useColorScheme();
  const appearance = useGame((s) => s.profile.settings.appearance);
  const scheme = useGame((s) => s.profile.settings.colorScheme);
  const dark = appearance === 'system' ? system === 'dark' : appearance === 'dark';
  return useMemo(() => {
    const accent = paper(scheme.primary);
    const range = blend(paper(scheme.accent), '#FFFFFF', 0.32);
    const poster = paper(scheme.secondary);
    const surface = dark ? '#181A20' : '#FFFFFF';
    return {
      dark,
      accent,
      range,
      scheme,
      surface,
      poster,
      bg: dark ? '#08090B' : '#F2F5F9',
      text: dark ? '#F8F8F4' : ink,
      muted: dark ? '#B1B2BB' : '#60616B',
      dim: dark ? '#91929E' : '#686A76',
      raised: dark ? '#292D35' : '#ECECF0',
      line: dark ? '#333740' : '#E2E1E4',
      tint: dark ? paper(scheme.accent) : blend(scheme.primary, '#090A10', 0.5),
      danger: dark ? '#FF958A' : '#AC2D29',
      success: dark ? '#9FE7B8' : '#1D6B4C',
    };
  }, [dark, scheme]);
}

// Only the root subscribes to system appearance and settings. Card text, list
// rows and icons share the same computed colors until the palette changes.
export const SpyTheme = createContext<ReturnType<typeof useAppTheme> | null>(null);

export function useTheme() {
  const theme = useContext(SpyTheme);
  if (!theme) throw new Error('SpyTheme is missing from the root layout.');
  return theme;
}
