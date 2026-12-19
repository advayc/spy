import { useTheme } from '@/hooks/use-theme';
import { Txt } from './ui';

export function Rewarded() {
  const t = useTheme();
  return (
    <Txt color={t.muted} size={15}>
      Support videos are available in the installed app.
    </Txt>
  );
}
