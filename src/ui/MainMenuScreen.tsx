import React from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { GameState } from '../engine/models';
import { getChapterMetadata } from '../engine/storyContent';
import { GameTheme, Haptic } from './theme';

const ICON_IMAGE = require('../../assets/icon.png');

interface MainMenuScreenProps {
  state: GameState;
  onStartOrContinue: () => void;
  onOpenChapters: () => void;
  onToggleSound: () => void;
  onReplayIntro: () => void;
}

export const MainMenuScreen: React.FC<MainMenuScreenProps> = ({
  state,
  onStartOrContinue,
  onOpenChapters,
  onToggleSound,
  onReplayIntro,
}) => {
  const hasProgress =
    state.hasSeenOnboarding ||
    state.flags.length > 0 ||
    state.unlockedChapters.length > 1;
  const activeChapter = getChapterMetadata(state.currentChapter);

  return (
    <LinearGradient
      colors={['#06131C', '#0C2432', '#17252B', '#211B16']}
      locations={[0, 0.42, 0.78, 1]}
      style={styles.root}
    >
      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          {/* Top badge */}
          <View style={styles.topPill}>
            <Ionicons name="time-outline" size={14} color={GameTheme.frostCyan} />
            <Text style={styles.topPillText}>00:00  •  BOĞAZ’DA ZAMAN DURDU</Text>
          </View>

          {/* Emblem artwork */}
          <View style={styles.emblemWrap}>
            <View style={styles.emblemGlow} />
            <Image source={ICON_IMAGE} style={styles.emblemImage} />
          </View>

          {/* Title & literary tagline */}
          <Text style={styles.title}>İstanbul’un{'\n'}Kayıp Saatleri</Text>
          <Text style={styles.subtitle}>
            Kadıköy’den Kız Kulesi’ne uzanan, iki zaman arasında geçen 3D bulmaca
            ve keşif hikâyesi.
          </Text>

          {/* Current progress pill */}
          {hasProgress && (
            <View style={styles.progressCard}>
              <View style={styles.progressRow}>
                <Ionicons
                  name="compass-outline"
                  size={18}
                  color={GameTheme.brightGold}
                />
                <View style={styles.progressTextWrap}>
                  <Text style={styles.progressLabel}>
                    {activeChapter.romanNumeral} • {activeChapter.title}
                  </Text>
                  <Text style={styles.progressSub}>
                    Keşfedilen Final: {state.discoveredEndings.length}/2  •  Notlar:{' '}
                    {state.journalEntryIDs.length}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Primary & secondary CTAs */}
          <View style={styles.actions}>
            <Pressable
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.btnPressed,
              ]}
              onPress={() => {
                Haptic.medium();
                onStartOrContinue();
              }}
            >
              <LinearGradient
                colors={['#F3D083', '#D4A857', '#B98735']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.primaryGrad}
              >
                <Ionicons
                  name={hasProgress ? 'play' : 'boat'}
                  size={20}
                  color={GameTheme.midnightDeep}
                />
                <Text style={styles.primaryBtnText}>
                  {hasProgress ? 'Yolculuğa Devam Et' : 'Son Sefere Başla'}
                </Text>
              </LinearGradient>
            </Pressable>

            <View style={styles.secondaryRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.btnPressed,
                ]}
                onPress={() => {
                  Haptic.light();
                  onOpenChapters();
                }}
              >
                <Ionicons
                  name="map-outline"
                  size={18}
                  color={GameTheme.brightGold}
                />
                <Text style={styles.secondaryBtnText}>Bölümler</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.btnPressed,
                ]}
                onPress={onToggleSound}
              >
                <Ionicons
                  name={
                    state.isSoundEnabled
                      ? 'volume-high-outline'
                      : 'volume-mute-outline'
                  }
                  size={18}
                  color={GameTheme.brightGold}
                />
                <Text style={styles.secondaryBtnText}>
                  {state.isSoundEnabled ? 'Ses Açık' : 'Ses Kapalı'}
                </Text>
              </Pressable>
            </View>

            {hasProgress && (
              <Pressable
                onPress={() => {
                  Haptic.light();
                  onReplayIntro();
                }}
                style={styles.ghostLink}
              >
                <Text style={styles.ghostLinkText}>Açılış Hikâyesini Tekrar İzle</Text>
              </Pressable>
            )}
          </View>

          {/* 100% Free App Store promise footer */}
          <View style={styles.freeBadge}>
            <Ionicons
              name="sparkles-outline"
              size={14}
              color={GameTheme.antiqueGold}
            />
            <Text style={styles.freeBadgeText}>
              Tamamen Ücretsiz • Tüm Bölümler ve İki Final Açık • Reklam ve Satın
              Alma Yoktur
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 24,
  },
  topPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(18, 46, 61, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(126, 200, 220, 0.32)',
    marginBottom: 22,
  },
  topPillText: {
    color: GameTheme.frostCyan,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
  },
  emblemWrap: {
    width: 152,
    height: 152,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emblemGlow: {
    position: 'absolute',
    width: 164,
    height: 164,
    borderRadius: 42,
    backgroundColor: 'rgba(212, 168, 87, 0.16)',
  },
  emblemImage: {
    width: 144,
    height: 144,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: 'rgba(243, 208, 131, 0.72)',
  },
  title: {
    fontFamily: GameTheme.displayFont,
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '700',
    color: GameTheme.parchment,
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: GameTheme.mutedCream,
    textAlign: 'center',
    maxWidth: 320,
    marginBottom: 22,
  },
  progressCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 16,
    padding: 14,
    backgroundColor: 'rgba(13, 36, 48, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.35)',
    marginBottom: 20,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressTextWrap: {
    flex: 1,
  },
  progressLabel: {
    color: GameTheme.parchment,
    fontSize: 14,
    fontWeight: '700',
  },
  progressSub: {
    color: GameTheme.mutedCream,
    fontSize: 12,
    marginTop: 2,
  },
  actions: {
    width: '100%',
    maxWidth: 360,
    gap: 12,
  },
  primaryBtn: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  primaryGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    color: GameTheme.midnightDeep,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: 'rgba(18, 46, 61, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.42)',
  },
  secondaryBtnText: {
    color: GameTheme.parchment,
    fontSize: 14,
    fontWeight: '600',
  },
  btnPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  ghostLink: {
    alignSelf: 'center',
    paddingVertical: 8,
  },
  ghostLinkText: {
    color: GameTheme.mutedCream,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 26,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(10, 26, 36, 0.65)',
  },
  freeBadgeText: {
    color: GameTheme.mutedCream,
    fontSize: 11.5,
    textAlign: 'center',
    flexShrink: 1,
  },
});
