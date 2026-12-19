import type { ReactNode } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useCanGoBack, type NativeStackHeaderProps } from 'expo-router';
import { ChevronLeft, ChevronRight, Minus, Plus, X, type LucideIcon } from '@/components/icons';
import { body, bold, display, ink, useTheme } from '@/hooks/use-theme';
import { feedback } from '@/lib/feedback';

export const line = { flexDirection: 'row', alignItems: 'center', gap: 12 } as const;
export const frame = {
  width: '100%',
  maxWidth: 660,
  alignSelf: 'center',
  paddingHorizontal: 20,
} as const;
export const corners = { borderRadius: 23, borderCurve: 'continuous' } as const;

export function Txt({
  children,
  size = 16,
  weight = 'body',
  color,
  center,
  style,
  ...props
}: TextProps & {
  size?: number;
  weight?: 'body' | 'bold' | 'display';
  color?: string;
  center?: boolean;
}) {
  const theme = useTheme();
  const title = weight === 'display';
  return (
    <Text
      {...props}
      style={[
        {
          // A single unbroken name or custom prompt can be wider than its
          // container. Allow it to wrap in both centered views and flex rows.
          minWidth: 0,
          maxWidth: '100%',
          fontFamily: title ? display : weight === 'bold' ? bold : body,
          fontSize: size,
          letterSpacing: title ? -size * 0.026 : -0.25,
          lineHeight: Math.round(size * (title ? 1.09 : 1.32)),
          color: color ?? theme.text,
          textAlign: center ? 'center' : 'auto',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Caption({
  children,
  center,
  color,
}: {
  children: ReactNode;
  center?: boolean;
  color?: string;
}) {
  const t = useTheme();
  return (
    <Txt
      center={center}
      size={12}
      weight="bold"
      color={color ?? t.muted}
      style={{ letterSpacing: 1.4, textTransform: 'uppercase' }}
    >
      {children}
    </Txt>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  const t = useTheme();
  return children ? (
    <Txt accessibilityRole="alert" selectable color={t.danger} size={14}>
      {children}
    </Txt>
  ) : null;
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = useTheme();
  return (
    <View style={[corners, { backgroundColor: t.surface, padding: 18, gap: 14 }, style]}>{children}</View>
  );
}

type IconProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  color?: string;
  bg?: string;
  disabled?: boolean;
  size?: number;
  plain?: boolean;
};

export function IconButton({ icon: Icon, onPress, label, disabled, color, bg, size = 22, plain }: IconProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={({ pressed }) => ({
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: bg ?? (plain ? 'transparent' : t.surface),
        opacity: disabled ? 0.32 : pressed ? 0.6 : 1,
      })}
    >
      <Icon color={color ?? t.text} size={size} strokeWidth={2.1} />
    </Pressable>
  );
}

export function Button({
  label,
  icon: Icon,
  trailing: Trailing,
  onPress,
  disabled,
  kind = 'primary',
  color,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  trailing?: LucideIcon;
  disabled?: boolean;
  kind?: 'primary' | 'secondary' | 'danger' | 'quiet' | 'dark';
  color?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const t = useTheme();
  const textColor = disabled
    ? t.dim
    : kind === 'primary'
      ? ink
      : kind === 'dark'
        ? '#FFFFFF'
        : kind === 'danger'
          ? t.danger
          : t.text;
  const backgroundColor = disabled
    ? t.raised
    : kind === 'primary'
      ? (color ?? t.accent)
      : kind === 'dark'
        ? ink
        : kind === 'secondary'
          ? t.raised
          : 'transparent';
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={() => {
        feedback(kind === 'primary' ? 'confirm' : 'tap');
        onPress();
      }}
      style={({ pressed }) => [
        line,
        {
          justifyContent: 'center',
          minHeight: kind === 'quiet' || kind === 'danger' ? 46 : 58,
          paddingHorizontal: 18,
          paddingVertical: 11,
          gap: 9,
          borderRadius: 30,
          backgroundColor,
          opacity: pressed ? 0.74 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {Icon && <Icon color={textColor} size={21} strokeWidth={2.25} />}
      <Txt
        weight="bold"
        center
        size={kind === 'quiet' || kind === 'danger' ? 16 : 18}
        color={textColor}
        style={{ flexShrink: 1 }}
      >
        {label}
      </Txt>
      {Trailing && <Trailing color={textColor} size={21} strokeWidth={2.3} />}
    </Pressable>
  );
}

export function Row({
  icon: Icon,
  leading,
  title,
  detail,
  onPress,
  right,
  color,
  label,
  value,
  disabled,
  selected,
}: {
  icon?: LucideIcon;
  leading?: ReactNode;
  title: string;
  detail?: string;
  onPress?: () => void;
  right?: ReactNode;
  color?: string;
  label?: string;
  value?: string;
  disabled?: boolean;
  selected?: boolean;
}) {
  const t = useTheme();
  const content = (
    <>
      {leading ?? (Icon && <Icon color={color ?? t.muted} size={21} />)}
      <View style={{ flex: 1, gap: 3 }}>
        <Txt size={16} weight="bold" color={color}>
          {title}
        </Txt>
        {!!detail && (
          <Txt size={14} color={t.muted}>
            {detail}
          </Txt>
        )}
      </View>
      {right ?? (onPress && <ChevronRight size={19} color={t.dim} />)}
    </>
  );
  const style: ViewStyle = { ...line, paddingVertical: 9, minHeight: 52 };
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityValue={value ? { text: value } : undefined}
      accessibilityHint={detail}
      accessibilityState={{ selected, disabled }}
      aria-pressed={selected}
      disabled={disabled}
      style={({ pressed }) => [style, { opacity: pressed || disabled ? 0.48 : 1 }]}
      onPress={() => {
        feedback();
        onPress();
      }}
    >
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.line }} />;
}

export function Toggle({
  title,
  detail,
  value,
  change,
  icon,
}: {
  title: string;
  detail?: string;
  icon?: LucideIcon;
  value: boolean;
  change: (value: boolean) => void;
}) {
  const t = useTheme();
  return (
    <Row
      icon={icon}
      title={title}
      detail={detail}
      right={
        <Switch
          accessibilityLabel={title}
          accessibilityHint={detail}
          value={value}
          onValueChange={change}
          trackColor={{ true: t.dark ? t.accent : t.tint, false: t.raised }}
          thumbColor="#FFFFFF"
          {...(process.env.EXPO_OS === 'web' && { activeThumbColor: '#FFFFFF' })}
        />
      }
    />
  );
}

export function Stepper({
  label,
  value,
  min,
  max,
  change,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  change: (value: number) => void;
}) {
  const t = useTheme();
  return (
    <View style={{ ...line, gap: 0, backgroundColor: t.raised, borderRadius: 23 }}>
      <IconButton
        icon={Minus}
        size={19}
        plain
        label={'Decrease ' + label}
        disabled={value <= min}
        onPress={() => change(value - 1)}
      />
      <Txt weight="bold" center style={{ minWidth: 32, fontVariant: ['tabular-nums'] }}>
        {value}
      </Txt>
      <IconButton
        icon={Plus}
        size={19}
        plain
        label={'Increase ' + label}
        disabled={value >= max}
        onPress={() => change(value + 1)}
      />
    </View>
  );
}

export function Segment<T extends number | string>({
  items,
  value,
  change,
  color,
}: {
  items: { label: string; value: T }[];
  value: T;
  change: (v: T) => void;
  color?: string;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        ...line,
        flexWrap: 'wrap',
        alignItems: 'stretch',
        backgroundColor: t.raised,
        padding: 4,
        gap: 3,
        borderRadius: 17,
      }}
    >
      {items.map((item) => {
        const active = value === item.value;
        return (
          <Pressable
            key={item.value}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            aria-pressed={active}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexBasis: 'auto',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 44,
              paddingVertical: 6,
              paddingHorizontal: 9,
              borderRadius: 14,
              backgroundColor: active ? (color ?? t.accent) : 'transparent',
              opacity: pressed ? 0.6 : 1,
            })}
            onPress={() => {
              feedback();
              change(item.value);
            }}
          >
            <Txt size={15} center weight="bold" color={active ? ink : t.muted}>
              {item.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ style, ...props }: TextInputProps) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.dim}
      selectionColor={t.tint}
      keyboardAppearance={t.dark ? 'dark' : 'light'}
      autoCorrect={false}
      accessibilityLabel={props.placeholder}
      {...props}
      style={[
        {
          color: t.text,
          fontSize: 17,
          fontFamily: body,
          minHeight: 52,
          paddingHorizontal: 15,
          paddingVertical: 12,
          backgroundColor: t.raised,
          borderRadius: 16,
          borderCurve: 'continuous',
        },
        style,
      ]}
    />
  );
}

export function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export function NavHeader({ options }: NativeStackHeaderProps) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const props = { tintColor: t.text, canGoBack: useCanGoBack() };
  return (
    <View
      style={{
        backgroundColor: t.bg,
        paddingTop: insets.top,
        paddingLeft: insets.left,
        paddingRight: insets.right,
      }}
    >
      <View style={[frame, line, { justifyContent: 'space-between', paddingVertical: 10 }]}>
        {options.headerLeft?.(props) ?? <IconButton label="Back" icon={ChevronLeft} onPress={back} />}
        <Txt weight="bold" center size={18} numberOfLines={2} accessibilityRole="header" style={{ flex: 1 }}>
          {options.title}
        </Txt>
        {options.headerRight?.(props) ?? <View style={{ width: 46 }} />}
      </View>
    </View>
  );
}

export function Screen({
  children,
  footer,
  style,
  centered = false,
}: {
  children: ReactNode;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  centered?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const compact = height < 470;
  return (
    <KeyboardAvoidingView
      behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top + 66}
      style={{ flex: 1, backgroundColor: t.bg, paddingLeft: insets.left, paddingRight: insets.right }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingBottom: footer && !compact ? 18 : insets.bottom + 24,
        }}
      >
        <View
          style={[
            frame,
            { flexGrow: 1, justifyContent: centered ? 'center' : 'flex-start', gap: 18, paddingTop: 12 },
            style,
          ]}
        >
          {children}
        </View>
        {compact && footer && <View style={[frame, { gap: 6, paddingTop: 18 }]}>{footer}</View>}
      </ScrollView>
      {!compact && !!footer && (
        <View style={[frame, { gap: 6, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 16) }]}>
          {footer}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export function Sheet({
  title,
  close,
  children,
  visible = true,
  instant = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  visible?: boolean;
  instant?: boolean;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tablet = width >= 700;
  return (
    <Modal
      visible={visible}
      animationType={instant ? 'none' : 'fade'}
      transparent
      onRequestClose={close}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          backgroundColor: '#04050A99',
          justifyContent: tablet ? 'center' : 'flex-end',
          paddingTop: insets.top + 18,
        }}
      >
        <Pressable accessible={false} onPress={close} style={{ position: 'absolute', inset: 0 }} />
        <View
          accessibilityViewIsModal
          style={{
            width: '100%',
            alignSelf: 'center',
            maxWidth: tablet ? 530 : undefined,
            maxHeight: '94%',
            backgroundColor: t.surface,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            borderCurve: 'continuous',
            borderRadius: tablet ? 30 : 0,
            paddingHorizontal: 22,
            paddingVertical: 14,
            paddingBottom: Math.max(22, insets.bottom),
          }}
        >
          <View style={[line, { marginBottom: 12 }]}>
            <Txt weight="display" accessibilityRole="header" size={26} style={{ flex: 1 }}>
              {title}
            </Txt>
            <IconButton icon={X} size={20} label="Close" bg={t.raised} onPress={close} />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={{ gap: 14, paddingBottom: 5 }}
          >
            {visible && children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function confirmAction(title: string, message: string, action: string, onConfirm: () => void) {
  Keyboard.dismiss();
  if (process.env.EXPO_OS === 'web') {
    if (window.confirm(title + '\n\n' + message)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
