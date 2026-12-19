import Svg, { Circle, G, Path } from 'react-native-svg';
import { ink, useTheme } from '@/hooks/use-theme';

const shade = '#33343E';
const highlight = '#555763';
const black = '#101116';

export function Star({ x, y, r, fill = ink }: { x: number; y: number; r: number; fill?: string }) {
  return (
    <Path
      transform={'translate(' + x + ' ' + y + ') scale(' + r / 12 + ')'}
      d="M0-14C1-4 3-2 12 0 3 1 1 4 0 14-1 4-3 1-12 0-3-2-1-4 0-14"
      fill={fill}
    />
  );
}

// An original cut-paper detective. The hat ribbon and rim light follow the chosen theme.
export function Agent({ color }: { color: string }) {
  const { scheme } = useTheme();
  return (
    <Svg width="100%" height="100%" viewBox="0 0 252 260" preserveAspectRatio="xMaxYMax meet">
      <Path d="M0 211 252 21V156L0 245Z" fill={scheme.accent} opacity={0.55} />
      <Path d="M0 213 252 86v80L0 245Z" fill="white" opacity={0.19} />
      <Path
        d="M20 257v-32h15v-19h10v-8h1v8h14v-21h7v-7h3v-10h2v10h4v7h8v21h30v54H20ZM196 260V107h22V90h10V75h6v-7h2v7h16v185Z"
        fill={ink}
        opacity={0.085}
      />
      <Path
        d="M39 214h6v6h-6zm10 0h6v6h-6zm-10 11h6v6h-6zm10 0h6v6h-6zm16-32h6v6h-6zm10 0h6v6h-6z"
        fill="white"
        opacity={0.5}
      />
      <Star x={50} y={74} r={10} />
      <Star x={68} y={43} r={5} />
      <Star x={219} y={40} r={14} fill="white" />
      <Star x={20} y={155} r={6} fill="white" />
      <Circle cx="114" cy="19" r="2.3" fill={ink} />
      <Circle cx="48" cy="177" r="2.4" fill={ink} />
      <G stroke={black} strokeWidth={4.2} strokeLinejoin="round" strokeLinecap="round">
        <Path fill={shade} d="M119 180Q51 219 26 274H265L255 144Z" />
        <Path fill={highlight} d="M27 272q19-39 60-71l15 7-32 58Z" />
        <Path fill={black} d="m82 210 53-39 43 19-51 80H66Z" />
        <Path fill={shade} d="m126 207-52-61 96 4-27 111-71-48 38-5-22-5-27-55 24-2Z" />
        <Path fill={highlight} d="m64 148 46 6 31 64-51-16Z" />
        <Path fill={black} d="M100 87q-25 37-11 76c11 32 34 53 61 55 40 2 77-32 78-86q-2-48-44-65Z" />
        <Path fill={shade} stroke="none" d="M220 113c8 41-20 80-71 95 41-24 43-52 46-86Z" />
        <Path fill={black} d="M222 133q24-11 21 8t-28 27Z" />
      </G>
      <G transform="rotate(-11 144 140)">
        <Path
          fill="#FFFEF2"
          d="M94 122 131 135C130 151 123 160 113 160 99 160 91 144 94 122ZM189 121 140 135C141 152 150 161 165 161 182 161 191 141 189 121Z"
        />
        <Circle cx={105} cy={138} r={7.9} fill={black} />
        <Circle cx={154} cy={141} r={8.5} fill={black} />
      </G>
      <G
        transform="rotate(-13 141 100)"
        stroke={black}
        strokeWidth={4.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <Path fill={shade} d="M79 96q2-32 19-68 6-12 21-6l32 12 35-5q14-2 19 11l11 57-62 13Z" />
        <Path fill={highlight} stroke="none" d="M86 79q11-38 19-51 3-6 12-3l31 12-23 8-20-6-11 38Z" />
        <Path fill={black} stroke="none" d="M187 32q11-1 15 10l11 54-53-4 14-13 10-31-29-10Z" />
        <Path fill={black} d="M23 102q26-17 113-20 99-3 123 19-30 22-130 22-93-1-106-21Z" />
        <Path fill={color} d="M82 74q66-15 129 3l5 23Q159 88 78 99Z" />
        <Path fill={scheme.primary} stroke="none" opacity={0.85} d="M171 70q21 2 40 6l5 24-70-6Z" />
        <Path fill={shade} d="M20 104q21-8 69-10 95-6 158 12 8 2 14-4-39 37-176 15-50-8-65-13Z" />
        <Path fill="none" stroke={highlight} strokeWidth={3.5} d="M36 104q72-10 150-4" />
      </G>
      <G stroke={black} strokeWidth={4.4} strokeLinejoin="round" strokeLinecap="round">
        <Path fill={shade} d="M89 267q39-75 99-96l76-38-8 64-23 13 26 11 3 49Z" />
        <Path fill={highlight} stroke="none" d="M98 263q40-74 158-122l-3 8q-94 51-140 114Z" />
        <Path fill={black} d="M136 266q53-60 119-71l-25 16 30 11-4 44Z" />
        <Path fill={shade} d="M171 266q37-58 88-52l5 55Z" />
        <Path fill="none" stroke={highlight} strokeWidth={3} d="M195 246q20-21 44-24" />
        <Path fill={shade} d="m190 216 54-31 6 15-49 27Z" />
        <Circle cx={204} cy={217} r={5.9} fill={color} />
        <Circle cx={145} cy={246} r={7} fill={highlight} />
      </G>
      <Path d="m103 198 19 18-19-7-11-7Z" fill={black} />
      <Path d="M70 225q-18 20-23 33" fill="none" stroke={color} strokeWidth={2.7} strokeLinecap="round" />
      <Star x={203} y={162} r={9} fill="#FFFEEF" />
    </Svg>
  );
}
