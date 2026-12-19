import { useLocalSearchParams } from 'expo-router';
import { LibraryScreen } from '@/components/library';

export default function CategoryPage() {
  const { mode, id } = useLocalSearchParams<{ mode?: string; id?: string }>();
  return <LibraryScreen initialMode={mode === 'range' ? 'range' : 'spy'} categoryId={id ?? ''} />;
}
