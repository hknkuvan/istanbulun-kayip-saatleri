import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useGameStore } from './src/engine/useGameStore';
import { MainMenuScreen } from './src/ui/MainMenuScreen';
import { OnboardingScreen } from './src/ui/OnboardingScreen';
import { GameplayScreen } from './src/ui/GameplayScreen';
import { ChapterSelectModal, EndingScreen } from './src/ui/OverlaysAndSheets';
import { GameTheme } from './src/ui/theme';

void SplashScreen.preventAutoHideAsync().catch(() => {});

type ScreenMode = 'menu' | 'onboarding' | 'gameplay';

export default function App() {
  const store = useGameStore();
  const [screen, setScreen] = useState<ScreenMode>('menu');
  const [showMenuChapters, setShowMenuChapters] = useState(false);

  useEffect(() => {
    if (store.isHydrated) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [store.isHydrated]);

  if (!store.isHydrated) {
    return <View style={styles.splashBg} />;
  }

  // If the player just triggered an ending epilogue while playing, show EndingScreen
  if (screen === 'gameplay' && store.state.activeEnding) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <EndingScreen
          endingId={store.state.activeEnding}
          discoveredCount={store.state.discoveredEndings.length}
          onTryOtherEnding={() => store.replayFinalChoice()}
          onReturnToMenu={() => {
            store.dismissFinalChoiceOverlay();
            setScreen('menu');
          }}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />

      {screen === 'menu' && (
        <>
          <MainMenuScreen
            state={store.state}
            onStartOrContinue={() => {
              if (!store.state.hasSeenOnboarding) {
                setScreen('onboarding');
              } else {
                setScreen('gameplay');
              }
            }}
            onOpenChapters={() => setShowMenuChapters(true)}
            onToggleSound={store.toggleSound}
            onReplayIntro={() => setScreen('onboarding')}
          />

          <ChapterSelectModal
            visible={showMenuChapters}
            state={store.state}
            onSelectChapter={(ch) => {
              store.selectChapter(ch);
              store.completeOnboarding();
              setScreen('gameplay');
            }}
            onRestartChapter={(ch) => {
              store.restartChapter(ch);
              store.completeOnboarding();
              setScreen('gameplay');
            }}
            onResetVoyage={() => store.resetVoyage(true)}
            onClose={() => setShowMenuChapters(false)}
          />
        </>
      )}

      {screen === 'onboarding' && (
        <OnboardingScreen
          onComplete={() => {
            store.completeOnboarding();
            setScreen('gameplay');
          }}
        />
      )}

      {screen === 'gameplay' && (
        <GameplayScreen
          store={store}
          onReturnToMenu={() => setScreen('menu')}
        />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splashBg: {
    flex: 1,
    backgroundColor: GameTheme.midnightDeep,
  },
});
