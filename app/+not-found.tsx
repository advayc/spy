import { router } from 'expo-router';
import { Button, Screen, Txt } from '@/components/ui';

export default function NotFound() {
  return (
    <Screen centered>
      <Txt weight="display" size={32} center>
        This link has expired.
      </Txt>
      <Button label="Go home" onPress={() => router.replace('/')} />
    </Screen>
  );
}
