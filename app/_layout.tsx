import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { actions, useGame } from '@/hooks/use-game';
import { body, bold, display, SpyTheme, useAppTheme } from '@/hooks/use-theme';
import { NavHeader, Txt } from '@/components/ui';

export const unstable_settings = { anchor: 'index' };
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const t = useAppTheme();
  const [loaded, fontError] = useFonts({
    [display]: BricolageGrotesque_800ExtraBold,
    [body]: DMSans_500Medium,
    [bold]: DMSans_700Bold,
  });
  const ready = useGame((s) => s.ready);
  const issue = useGame((s) => s.storageIssue);
  useEffect(() => {
    void actions.hydrate();
  }, []);
  if (!ready || (!loaded && !fontError)) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: t.bg }} onLayout={() => SplashScreen.hide()}>
      <SpyTheme.Provider value={t}>
        <ThemeProvider value={t.dark ? DarkTheme : DefaultTheme}>
          <StatusBar style={t.dark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              header: (props) => <NavHeader {...props} />,
              contentStyle: { backgroundColor: t.bg },
            }}
          >
            <Stack.Screen name="index" options={{ title: 'Spy', headerShown: false }} />
            <Stack.Screen name="create-game" options={{ title: 'Guess the Spy' }} />
            <Stack.Screen name="range-game" options={{ title: 'Range Game' }} />
            <Stack.Screen name="game" options={{ title: 'Guess the Spy', gestureEnabled: false }} />
            <Stack.Screen name="range-play" options={{ title: 'Range Game', gestureEnabled: false }} />
            <Stack.Screen name="topics" options={{ title: 'Topic library' }} />
            <Stack.Screen name="range-topics" options={{ title: 'Topic library' }} />
            <Stack.Screen name="category" options={{ title: 'Category' }} />
            <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            <Stack.Screen name="ad-stats" options={{ title: 'Support Spy' }} />
            <Stack.Screen name="guide" options={{ title: 'How to play' }} />
            <Stack.Screen name="+not-found" options={{ title: 'Page not found' }} />
          </Stack>
          {issue && (
            <View style={{ backgroundColor: t.surface, padding: 10 }}>
              <Txt size={14} center color={t.danger} accessibilityRole="alert">
                {issue === 'legacy'
                  ? 'Some old data couldn’t be imported. Your original saves are still on this device.'
                  : issue === 'read'
                    ? 'Couldn’t load saved data. Changes will last until you quit.'
                    : 'Couldn’t save changes. Check your device storage.'}
              </Txt>
            </View>
          )}
        </ThemeProvider>
      </SpyTheme.Provider>
    </GestureHandlerRootView>
  );
}
