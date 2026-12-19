import { View } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { ink } from '@/hooks/use-theme';
import { EyeMark } from './eye';
import { Star } from './agent';

export function CardBack({ color, width }: { color: string; width: number }) {
  return (
    <View style={{ width, aspectRatio: 0.76, transform: [{ rotate: '-6deg' }] }} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 220 290">
        <Rect x={6} y={6} width={208} height={278} rx={23} fill={ink} stroke={color} strokeWidth={3} />
        <Rect x={12} y={12} width={196} height={266} rx={18} stroke={color} strokeWidth={1.7} fill={ink} />
        <G stroke={color} strokeWidth={1.7} fill="none">
          {Array.from({ length: 13 }, (_, i) => (
            <Rect
              key={i}
              x={17 + i * 5}
              y={17 + i * 6}
              width={186 - i * 10}
              height={256 - i * 12}
              rx={15 + i * 1.7}
              transform={'rotate(' + i * 6 + ' 110 145)'}
            />
          ))}
        </G>
        <Rect x={32} y={95} width={156} height={100} rx={50} fill={ink} />
        <Star x={110} y={72} r={9} fill={color} />
        <Star x={110} y={218} r={9} fill={color} />
      </Svg>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
        <EyeMark color={color} size={width * 0.56} />
      </View>
    </View>
  );
}
