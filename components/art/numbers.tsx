import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { ink, useTheme } from '@/hooks/use-theme';
import { Star } from './agent';

const white = '#FFFEF2';

// The numbers are paths so the cards keep their lettering at every Dynamic Type size.
export function Numbers() {
  const t = useTheme();
  return (
    <Svg width="100%" height="100%" viewBox="0 0 252 260" preserveAspectRatio="xMaxYMax meet">
      <Path d="M-4 242 252 43v89L15 248ZM8 259l244-115v50Z" fill="white" opacity={0.19} />
      <Circle cx={163} cy={152} r={89} fill={white} opacity={0.18} />
      <Star x={47} y={91} r={11} fill={white} />
      <Star x={67} y={77} r={5} />
      <Star x={182} y={27} r={8} />
      <Star x={18} y={191} r={8} />
      <Circle cx={229} cy={153} r={3} fill={ink} />
      <Circle cx={65} cy={26} r={3} fill={white} />
      <G transform="rotate(-17 114 69)">
        <Rect x={86} y={33} width={65} height={86} rx={9} fill={ink} />
        <Rect x={81} y={28} width={65} height={86} rx={9} fill={white} stroke={ink} strokeWidth={4} />
        <Path
          fill={ink}
          d="M91 54q1-17 21-17 19 0 19 14 0 9-9 12 11 2 11 14 0 15-22 15-20 0-21-18l14-1q1 8 8 8 7 0 7-6 0-7-12-6V58q10 0 10-6 0-5-6-5-6 0-6 8Z"
        />
      </G>
      <G transform="rotate(18 212 93)">
        <Rect x={176} y={43} width={82} height={115} rx={12} fill={ink} />
        <Rect x={170} y={39} width={82} height={115} rx={12} fill={t.poster} stroke={ink} strokeWidth={4.5} />
        <Path d="M182 53h56v13q-20 22-21 52h-21q2-29 23-50h-37Z" fill={ink} />
        <Path d="m234 130 5-9 5 9-5 9Z" fill={white} />
      </G>
      <G transform="rotate(-26 79 200)">
        <Rect x={53} y={164} width={75} height={97} rx={9} fill={ink} />
        <Rect x={48} y={157} width={75} height={97} rx={9} fill={t.poster} stroke={ink} strokeWidth={4} />
        <Path
          d="M58 188q0-19 23-19 22 0 22 18 0 11-12 15 14 3 14 17 0 19-24 19-25 0-25-19 0-13 14-17-12-4-12-14Zm16 1q0 7 7 7 7 0 7-7t-7-7q-7 0-7 7Zm-1 28q0 8 8 8t8-8q0-8-8-8t-8 8Z"
          fillRule="evenodd"
          fill={ink}
        />
      </G>
      <G transform="rotate(-43 135 142)">
        <Rect x={122} y={193} width={26} height={37} fill={white} stroke={ink} strokeWidth={4} />
        <Rect x={113} y={218} width={44} height={114} rx={13} fill={ink} stroke={ink} strokeWidth={4} />
        <Rect x={116} y={219} width={26} height={105} rx={8} fill="#3D3E49" />
        <Path stroke="#747783" strokeWidth={4} strokeLinecap="round" d="M122 232v40" />
        <Path stroke={ink} strokeWidth={5} d="M113 241h44" />
      </G>
      <Circle cx={139} cy={146} r={73} fill={ink} />
      <Circle cx={134} cy={139} r={70} fill="#3E404B" stroke={ink} strokeWidth={5} />
      <Path
        d="M71 134a63 63 0 0 1 72-57"
        fill="none"
        stroke="#787B88"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Circle cx={134} cy={139} r={56.5} fill={white} stroke={ink} strokeWidth={4} />
      <Path d="M95 178c32-3 78-45 79-75 34 48-24 117-79 75Z" fill="#E9DFFF" />
      <Path d="M90 146q-3-24 16-42" stroke="#D9CBFF" strokeWidth={6} strokeLinecap="round" fill="none" />
      <G transform="rotate(12 134 139)" fill={ink}>
        <Path d="M104 128q0-29 31-29 29 0 29 23 0 14-16 22-7 4-7 11h-19q-1-14 9-21l9-6q5-4 3-9-1-4-9-4-9 0-9 13Z" />
        <Circle cx="131.5" cy="169" r="10.5" />
      </G>
      <Star x={188} y={99} r={18} fill={white} />
      <Star x={197} y={75} r={6} fill={white} />
      <Star x={155} y={233} r={11} fill={white} />
      <Star x={36} y={160} r={5} fill={ink} />
    </Svg>
  );
}

export function CardsIcon({ size = 48 }: { size?: number }) {
  const t = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 50 50">
      <G stroke={ink} strokeLinejoin="round" strokeWidth={1.8}>
        <Rect width={24} height={33} x={6} y={11} rx={4} transform="rotate(-21 18 27)" fill={t.poster} />
        <Rect width={24} height={33} x={13} y={6} rx={4} transform="rotate(-5 25 23)" fill={white} />
        <Rect width={24} height={33} x={20} y={10} rx={4} transform="rotate(15 32 27)" fill={t.range} />
      </G>
      <Path fill={ink} d="m34 17 4 11-9 8-4-11Z" />
    </Svg>
  );
}
