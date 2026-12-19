import { useCallback } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Capture from 'expo-screen-capture';
import { actions } from './use-game';

export function cover() {
  actions.act({ type: 'cover' });
}

export function usePrivacy() {
  useFocusEffect(
    useCallback(() => {
      const subscription = AppState.addEventListener('change', (state) => {
        if (state !== 'active') cover();
      });
      const blur = process.env.EXPO_OS === 'android' ? AppState.addEventListener('blur', cover) : null;
      if (process.env.EXPO_OS === 'web') window.addEventListener('blur', cover);
      if (process.env.EXPO_OS === 'ios') void Capture.enableAppSwitcherProtectionAsync(1).catch(() => {});
      if (process.env.EXPO_OS === 'android')
        void Capture.preventScreenCaptureAsync('private-round').catch(() => {});
      return () => {
        cover();
        subscription.remove();
        blur?.remove();
        if (process.env.EXPO_OS === 'web') window.removeEventListener('blur', cover);
        if (process.env.EXPO_OS === 'ios') void Capture.disableAppSwitcherProtectionAsync().catch(() => {});
        if (process.env.EXPO_OS === 'android')
          void Capture.allowScreenCaptureAsync('private-round').catch(() => {});
      };
    }, []),
  );
}
