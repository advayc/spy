import { useState } from 'react';
import { View } from 'react-native';
import { Check, Plus, Trash2 } from '@/components/icons';
import { actions, useGame } from '@/hooks/use-game';
import { useTheme } from '@/hooks/use-theme';
import { clean, keyFor, schemes, type Scheme } from '@/lib/model';
import { hex } from '@/lib/profile';
import {
  Button,
  Caption,
  confirmAction,
  Divider,
  ErrorText,
  Field,
  IconButton,
  line,
  Row,
  Sheet,
  Txt,
} from './ui';

export function Swatch({ scheme }: { scheme: Scheme }) {
  const t = useTheme();
  return (
    <View
      style={[line, { gap: 0, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: t.line }]}
    >
      {[scheme.primary, scheme.secondary, scheme.accent].map((color, i) => (
        <View key={i} style={{ width: i ? 12 : 23, height: 26, backgroundColor: hex(color) || t.raised }} />
      ))}
    </View>
  );
}

export function Colors({ close }: { close: () => void }) {
  const t = useTheme();
  const { colorScheme, customSchemes } = useGame((s) => s.profile.settings);
  const [editing, setEditing] = useState(false);
  const [draft, change] = useState({ ...colorScheme, name: '' });
  const choices = [...customSchemes, ...schemes];
  const name = clean(draft.name);
  const fields = ['primary', 'secondary', 'accent'] as const;
  const invalid = fields.some((key) => !hex(draft[key]));
  const error = invalid
    ? 'Use a hex color like #58C9B9.'
    : choices.some((c) => keyFor(c.name) === keyFor(name))
      ? 'That name is already in use.'
      : null;
  const save = () => {
    if (error || !name) return;
    const next = {
      name,
      primary: hex(draft.primary),
      secondary: hex(draft.secondary),
      accent: hex(draft.accent),
    };
    actions.settings({ colorScheme: next, customSchemes: [...customSchemes, next] });
    close();
  };
  return (
    <Sheet title={editing ? 'New palette' : 'Color palette'} close={close}>
      {editing ? (
        <>
          <Field
            placeholder="Palette name"
            value={draft.name}
            maxLength={32}
            onChangeText={(name) => change({ ...draft, name })}
          />
          {fields.map((key) => (
            <View key={key} style={line}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  backgroundColor: hex(draft[key]) || t.raised,
                  borderRadius: 13,
                }}
              />
              <Txt style={{ flex: 1, textTransform: 'capitalize' }} weight="bold">
                {key}
              </Txt>
              <Field
                accessibilityLabel={key + ' color'}
                style={{ width: '47%' }}
                placeholder="#FFFFFF"
                value={draft[key]}
                selectTextOnFocus
                maxLength={7}
                autoCapitalize="characters"
                onChangeText={(v) => change({ ...draft, [key]: v.startsWith('#') ? v : '#' + v })}
              />
            </View>
          ))}
          <ErrorText>{error}</ErrorText>
          <Txt size={14} color={t.muted}>
            We adjust the brightness of buttons and text to keep them readable.
          </Txt>
          <Button label="Save & use" disabled={!!error || !name} onPress={save} />
          <Button label="Back to palettes" kind="quiet" onPress={() => setEditing(false)} />
        </>
      ) : (
        <>
          <Button label="Create palette" icon={Plus} kind="secondary" onPress={() => setEditing(true)} />
          <Divider />
          <Caption>Available colors</Caption>
          {choices.map((scheme, i) => {
            const selected = colorScheme.name === scheme.name && colorScheme.primary === scheme.primary;
            return (
              <View key={scheme.name + i} style={line}>
                <View style={{ flex: 1 }}>
                  <Row
                    title={scheme.name}
                    selected={selected}
                    leading={<Swatch scheme={scheme} />}
                    right={selected ? <Check color={t.tint} size={21} /> : <View />}
                    onPress={() => {
                      actions.settings({ colorScheme: scheme });
                      close();
                    }}
                  />
                </View>
                {i < customSchemes.length && (
                  <IconButton
                    plain
                    icon={Trash2}
                    color={t.danger}
                    size={19}
                    label={'Delete ' + scheme.name}
                    onPress={() =>
                      confirmAction(
                        'Delete palette?',
                        'Remove ' + scheme.name + ' from your saved palettes.',
                        'Delete',
                        () => {
                          actions.settings({
                            customSchemes: customSchemes.filter((_, index) => i !== index),
                            colorScheme: selected ? schemes[0] : colorScheme,
                          });
                        },
                      )
                    }
                  />
                )}
              </View>
            );
          })}
        </>
      )}
    </Sheet>
  );
}
