import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';
import { createGameStore } from '@/stores/game-store';

export const game = createGameStore(AsyncStorage);
export const actions = game.getState();
export function useGame<T>(selector: (state: ReturnType<typeof game.getState>) => T) {
  return useStore(game, selector);
}
