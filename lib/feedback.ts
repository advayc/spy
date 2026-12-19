import * as Haptics from 'expo-haptics';
import { game } from '@/hooks/use-game';

export function feedback(kind: 'tap' | 'confirm' | 'success' | 'alarm' = 'tap') {
  if (process.env.EXPO_OS === 'web' || !game.getState().profile.settings.vibrationsEnabled) return;
  const effect =
    kind === 'tap'
      ? Haptics.selectionAsync()
      : kind === 'confirm'
        ? Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
        : Haptics.notificationAsync(
            kind === 'success'
              ? Haptics.NotificationFeedbackType.Success
              : Haptics.NotificationFeedbackType.Warning,
          );
  void effect.catch(() => {});
}
