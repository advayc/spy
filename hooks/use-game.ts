import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';
import { createGameStore } from '@/stores/game-store';

export const game = createGameStore(AsyncStorage);
// Keep event handlers stable without exposing a stale copy of game state.
type State = ReturnType<typeof game.getState>;
type Commands = {
  [K in keyof State as State[K] extends (...args: never[]) => unknown ? K : never]: State[K];
};
export const actions: Commands = game.getState();
export function useGame<T>(selector: (state: State) => T) {
  return useStore(game, selector);
}
