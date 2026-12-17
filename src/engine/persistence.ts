import AsyncStorage from '@react-native-async-storage/async-storage';
import { createInitialGameState, GameState } from './models';

const STORAGE_KEY = 'istanbulun_kayip_saatleri_save_v1';

export async function loadSavedGameState(): Promise<GameState | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialGameState();
    return {
      ...base,
      ...parsed,
      unlockedChapters: Array.isArray(parsed.unlockedChapters) && parsed.unlockedChapters.length > 0
        ? parsed.unlockedChapters
        : base.unlockedChapters,
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : base.inventory,
      flags: Array.isArray(parsed.flags) ? parsed.flags : base.flags,
      journalEntryIDs: Array.isArray(parsed.journalEntryIDs) && parsed.journalEntryIDs.length > 0
        ? parsed.journalEntryIDs
        : base.journalEntryIDs,
      discoveredEndings: Array.isArray(parsed.discoveredEndings)
        ? parsed.discoveredEndings
        : base.discoveredEndings,
      eraBlend: typeof parsed.eraBlend === 'number'
        ? Math.min(Math.max(parsed.eraBlend, 0), 1)
        : 0,
    };
  } catch {
    return null;
  }
}

export async function saveGameState(state: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Graceful degradation if storage is unavailable
  }
}

export async function clearSavedGameState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Graceful degradation
  }
}
