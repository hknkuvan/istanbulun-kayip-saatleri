import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ONBOARDING_PAGES } from '../engine/storyContent';
import { GameTheme, Haptic } from './theme';

interface OnboardingScreenProps {
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onComplete,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const page = ONBOARDING_PAGES[pageIdx];
  const isLast = pageIdx === ONBOARDING_PAGES.length - 1;

  return (
    <LinearGradient
      colors={['#06141E', '#0D2636', '#1B2528']}
      style={styles.root}
    >
      <SafeAreaView style={styles.safe}>
        <View style={styles.topRow}>
          <Text style={styles.stepCounter}>
            {pageIdx + 1} / {ONBOARDING_PAGES.length}
          </Text>
          <Pressable
            onPress={() => {
              Haptic.light();
              onComplete();
            }}
            hitSlop={10}
          >
            <Text style={styles.skipText}>Atla</Text>
          </Pressable>
        </View>

        <View style={styles.center}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={page.icon as keyof typeof Ionicons.glyphMap}
              size={44}
              color={GameTheme.brightGold}
            />
          </View>

          <Text style={styles.eyebrow}>{page.eyebrow}</Text>
          <Text style={styles.title}>{page.title}</Text>
          <Text style={styles.body}>{page.body}</Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {ONBOARDING_PAGES.map((p) => (
              <View
                key={p.id}
                style={[styles.dot, p.id === pageIdx && styles.dotActive]}
              />
            ))}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.nextBtn,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
            ]}
            onPress={() => {
              Haptic.medium();
              if (!isLast) {
                setPageIdx((i) => i + 1);
              } else {
                onComplete();
              }
            }}
          >
            <LinearGradient
              colors={['#F3D083', '#D4A857']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.nextGrad}
            >
              <Text style={styles.nextText}>
                {isLast ? 'Kadıköy İskelesi’ne İn' : 'Devam Et'}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={18}
                color={GameTheme.midnightDeep}
              />
            </LinearGradient>
          </Pressable>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: {
    flex: 1,
    paddingHorizontal: 26,
    paddingVertical: 18,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stepCounter: {
    color: GameTheme.mutedCream,
    fontSize: 13,
    fontWeight: '600',
    fontFamily: GameTheme.monoFont,
  },
  skipText: {
    color: GameTheme.antiqueGold,
    fontSize: 14,
    fontWeight: '600',
  },
  center: {
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  iconCircle: {
    width: 102,
    height: 102,
    borderRadius: 51,
    backgroundColor: 'rgba(18, 46, 61, 0.9)',
    borderWidth: 1.5,
    borderColor: 'rgba(243, 208, 131, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  eyebrow: {
    color: GameTheme.frostCyan,
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.6,
    marginBottom: 10,
  },
  title: {
    fontFamily: GameTheme.displayFont,
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '700',
    color: GameTheme.parchment,
    textAlign: 'center',
    marginBottom: 16,
  },
  body: {
    fontSize: 16,
    lineHeight: 25,
    color: GameTheme.mutedCream,
    textAlign: 'center',
    maxWidth: 340,
  },
  footer: {
    gap: 20,
    paddingBottom: 12,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(212, 168, 87, 0.3)',
  },
  dotActive: {
    width: 28,
    backgroundColor: GameTheme.brightGold,
  },
  nextBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  nextGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  nextText: {
    color: GameTheme.midnightDeep,
    fontSize: 16,
    fontWeight: '800',
  },
});
