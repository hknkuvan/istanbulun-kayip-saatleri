import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AudioCue,
  ChapterID,
  createInitialGameState,
  DialogueMessage,
  EndingID,
  GameState,
  getActiveEra,
  hasFlag,
  InteractableID,
  ItemID,
  PuzzleAnswer,
} from './models';
import {
  chooseEnding as engineChooseEnding,
  completeOnboarding as engineCompleteOnboarding,
  interact as engineInteract,
  markJournalRead as engineMarkJournalRead,
  prepareFinalChoiceReplay as enginePrepareFinalChoiceReplay,
  resetVoyage as engineResetVoyage,
  restartChapter as engineRestartChapter,
  selectChapter as engineSelectChapter,
  setEraBlend as engineSetEraBlend,
  toggleSelectedItem as engineToggleSelectedItem,
} from './gameEngine';
import { getChapterMetadata, ITEMS } from './storyContent';
import { loadSavedGameState, saveGameState } from './persistence';
import { playAudioCue } from '../audio/soundEngine';
import { Haptic } from '../ui/theme';

export interface GameStore {
  state: GameState;
  isHydrated: boolean;
  activeDialogue: DialogueMessage | null;
  toastBanner: string | null;
  focusedInteractable: InteractableID | null;
  cameraResetToken: number;
  setEraBlend: (blend: number) => void;
  snapEra: (era: 'present' | 'past') => void;
  interact: (id: InteractableID, answer?: PuzzleAnswer) => void;
  selectChapter: (chapter: ChapterID) => void;
  toggleSelectedItem: (item: ItemID) => void;
  chooseEnding: (ending: EndingID) => void;
  dismissDialogue: () => void;
  dismissFinalChoiceOverlay: () => void;
  openFinalChoiceIfReady: () => void;
  markJournalRead: () => void;
  completeOnboarding: () => void;
  markCameraInteracted: () => void;
  toggleSound: () => void;
  restartChapter: (chapter: ChapterID) => void;
  replayFinalChoice: () => void;
  resetVoyage: (keepDiscoveredEndings?: boolean) => void;
  resetCamera: () => void;
  clearToast: () => void;
}

export function useGameStore(): GameStore {
  const [state, setState] = useState<GameState>(createInitialGameState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<DialogueMessage | null>(null);
  const [toastBanner, setToastBanner] = useState<string | null>(null);
  const [focusedInteractable, setFocusedInteractable] =
    useState<InteractableID | null>(null);
  const [cameraResetToken, setCameraResetToken] = useState(0);

  const stateRef = useRef(state);
  stateRef.current = state;

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    loadSavedGameState().then((saved) => {
      if (!active) return;
      if (saved) {
        setState(saved);
        stateRef.current = saved;
      }
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastBanner(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastBanner(null);
    }, 3400);
  }, []);

  const emitAudio = useCallback((cue: AudioCue, soundEnabled?: boolean) => {
    const enabled = soundEnabled ?? stateRef.current.isSoundEnabled;
    if (!enabled) return;
    playAudioCue(cue);
  }, []);

  const persist = useCallback((next: GameState) => {
    stateRef.current = next;
    setState(next);
    void saveGameState(next);
  }, []);

  const setEraBlend = useCallback(
    (blend: number) => {
      const current = stateRef.current;
      const previousEra = getActiveEra(current);
      const updated = engineSetEraBlend(blend, current);
      if (updated === current) return;
      stateRef.current = updated;
      setState(updated);
      if (getActiveEra(updated) !== previousEra) {
        setActiveDialogue(null);
        Haptic.light();
        emitAudio('ticketSlide', updated.isSoundEnabled);
        void saveGameState(updated);
      }
    },
    [emitAudio]
  );

  const snapEra = useCallback(
    (era: 'present' | 'past') => {
      const current = stateRef.current;
      const updated = engineSetEraBlend(era === 'past' ? 1 : 0, current);
      if (updated === current) return;
      setActiveDialogue(null);
      Haptic.medium();
      emitAudio('ticketSlide', updated.isSoundEnabled);
      persist(updated);
    },
    [emitAudio, persist]
  );

  const interact = useCallback(
    (id: InteractableID, answer?: PuzzleAnswer) => {
      const current = stateRef.current;
      const outcome = engineInteract(id, current, answer);
      setActiveDialogue(outcome.dialogue);
      setFocusedInteractable(outcome.unlockedChapter ? null : id);
      emitAudio(outcome.audioCue, outcome.newState.isSoundEnabled);

      if (outcome.acquiredItem) {
        Haptic.success();
        showToast(`Eşya eklendi: ${ITEMS[outcome.acquiredItem].name}`);
      } else if (outcome.unlockedChapter) {
        Haptic.success();
        const ch = getChapterMetadata(outcome.unlockedChapter);
        showToast(`${ch.romanNumeral} açıldı: ${ch.title}`);
        setCameraResetToken((t) => t + 1);
      } else if (outcome.didTriggerFinalChoice) {
        Haptic.success();
      } else {
        Haptic.light();
      }

      persist(outcome.newState);
    },
    [emitAudio, persist, showToast]
  );

  const selectChapter = useCallback(
    (chapter: ChapterID) => {
      const current = stateRef.current;
      const updated = engineSelectChapter(chapter, current);
      if (updated === current) return;
      setActiveDialogue(null);
      setFocusedInteractable(null);
      setCameraResetToken((t) => t + 1);
      Haptic.medium();
      emitAudio('chime', updated.isSoundEnabled);
      persist(updated);
    },
    [emitAudio, persist]
  );

  const toggleSelectedItem = useCallback(
    (item: ItemID) => {
      const updated = engineToggleSelectedItem(item, stateRef.current);
      if (updated === stateRef.current) return;
      Haptic.light();
      emitAudio('tap', updated.isSoundEnabled);
      setState(updated);
      stateRef.current = updated;
    },
    [emitAudio]
  );

  const chooseEnding = useCallback(
    (ending: EndingID) => {
      const updated = engineChooseEnding(ending, stateRef.current);
      if (!updated) return;
      setActiveDialogue(null);
      Haptic.success();
      emitAudio('ending', updated.isSoundEnabled);
      persist(updated);
    },
    [emitAudio, persist]
  );

  const dismissDialogue = useCallback(() => {
    setActiveDialogue(null);
  }, []);

  const dismissFinalChoiceOverlay = useCallback(() => {
    const next: GameState = {
      ...stateRef.current,
      isPresentingFinalChoice: false,
    };
    persist(next);
  }, [persist]);

  const openFinalChoiceIfReady = useCallback(() => {
    const current = stateRef.current;
    if (
      !hasFlag(current, 'chronometer_unlocked') ||
      current.currentChapter !== 'kiz_kulesi_island'
    ) {
      return;
    }
    const next: GameState = { ...current, isPresentingFinalChoice: true };
    stateRef.current = next;
    setState(next);
  }, []);

  const markJournalRead = useCallback(() => {
    const updated = engineMarkJournalRead(stateRef.current);
    if (updated !== stateRef.current) {
      persist(updated);
    }
  }, [persist]);

  const completeOnboarding = useCallback(() => {
    const updated = engineCompleteOnboarding(stateRef.current);
    persist(updated);
  }, [persist]);

  const markCameraInteracted = useCallback(() => {
    if (stateRef.current.hasInteractedWithCamera) return;
    const next: GameState = {
      ...stateRef.current,
      hasInteractedWithCamera: true,
    };
    persist(next);
  }, [persist]);

  const toggleSound = useCallback(() => {
    const next: GameState = {
      ...stateRef.current,
      isSoundEnabled: !stateRef.current.isSoundEnabled,
    };
    if (next.isSoundEnabled) {
      playAudioCue('tap');
    }
    Haptic.light();
    persist(next);
  }, [persist]);

  const restartChapter = useCallback(
    (chapter: ChapterID) => {
      const updated = engineRestartChapter(chapter, stateRef.current);
      setActiveDialogue(null);
      setFocusedInteractable(null);
      setCameraResetToken((t) => t + 1);
      Haptic.medium();
      persist(updated);
    },
    [persist]
  );

  const replayFinalChoice = useCallback(() => {
    const updated = enginePrepareFinalChoiceReplay(stateRef.current);
    setActiveDialogue(null);
    Haptic.medium();
    persist(updated);
  }, [persist]);

  const resetVoyage = useCallback(
    (keepDiscoveredEndings = true) => {
      const updated = engineResetVoyage(stateRef.current, keepDiscoveredEndings);
      setActiveDialogue(null);
      setFocusedInteractable(null);
      setCameraResetToken((t) => t + 1);
      Haptic.medium();
      persist(updated);
    },
    [persist]
  );

  const resetCamera = useCallback(() => {
    setFocusedInteractable(null);
    setCameraResetToken((t) => t + 1);
    Haptic.light();
  }, []);

  const clearToast = useCallback(() => {
    setToastBanner(null);
  }, []);

  return {
    state,
    isHydrated,
    activeDialogue,
    toastBanner,
    focusedInteractable,
    cameraResetToken,
    setEraBlend,
    snapEra,
    interact,
    selectChapter,
    toggleSelectedItem,
    chooseEnding,
    dismissDialogue,
    dismissFinalChoiceOverlay,
    openFinalChoiceIfReady,
    markJournalRead,
    completeOnboarding,
    markCameraInteracted,
    toggleSound,
    restartChapter,
    replayFinalChoice,
    resetVoyage,
    resetCamera,
    clearToast,
  };
}
