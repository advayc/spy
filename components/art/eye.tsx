import { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '@/hooks/use-theme';

// Match the single eye and blue gradient on the original Spy app icon.
export function EyeMark({ size = 48, color }: { size?: number; color?: string }) {
  const { scheme } = useTheme();
  const id = 'eye' + useId().replace(/[^a-z0-9]/gi, '');
  const stroke = color ?? 'url(#' + id + ')';
  return (
    <Svg width={size} height={size * 0.64} viewBox="0 0 100 64" fill="none">
      <Defs>
        <LinearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={scheme.accent} />
          <Stop offset="100%" stopColor={scheme.primary} />
        </LinearGradient>
      </Defs>
      <Path d="M5 32Q50 -20 95 32Q50 84 5 32Z" stroke={stroke} strokeWidth={8} strokeLinejoin="round" />
      <Circle cx={50} cy={32} r={13} stroke={stroke} strokeWidth={8} />
    </Svg>
  );
}
