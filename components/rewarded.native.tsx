import { lazy, Suspense } from 'react';
import { TurboModuleRegistry } from 'react-native';
import { useTheme } from '@/hooks/use-theme';
import { Txt } from './ui';

// Expo Go doesn't contain AdMob. Keep the module out of startup and gameplay.
const Video = lazy(() => import('./video'));
export function Rewarded() {
  const t = useTheme();
  if (
    !TurboModuleRegistry.get('RNGoogleMobileAdsModule') ||
    !TurboModuleRegistry.get('RNGoogleMobileAdsConsentModule')
  ) {
    return (
      <Txt color={t.muted} size={15}>
        Support videos are available in the installed app.
      </Txt>
    );
  }
  return (
    <Suspense fallback={<Txt color={t.muted}>Loading video controls…</Txt>}>
      <Video />
    </Suspense>
  );
}
