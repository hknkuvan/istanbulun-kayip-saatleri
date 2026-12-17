import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  canSlideEra,
  getActiveEra,
  getEraDisplayClock,
  hasFlag,
} from '../engine/models';
import { getChapterMetadata, ITEMS } from '../engine/storyContent';
import type { GameStore } from '../engine/useGameStore';
import { DioramaViewport } from '../scene3d/DioramaViewport';
import { TicketEraSlider } from './TicketEraSlider';
import {
  ChapterSelectModal,
  DialogueCard,
  FinalChoiceModal,
  HintModal,
  InteractablesModal,
  JournalModal,
} from './OverlaysAndSheets';
import { GameTheme, Haptic } from './theme';

interface GameplayScreenProps {
  store: GameStore;
  onReturnToMenu: () => void;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  store,
  onReturnToMenu,
}) => {
  const { state } = store;
  const [showJournal, setShowJournal] = useState(false);
  const [showInteractables, setShowInteractables] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showChapters, setShowChapters] = useState(false);

  const chapterMeta = getChapterMetadata(state.currentChapter);
  const activeEra = getActiveEra(state);
  const eraClock = getEraDisplayClock(activeEra);
  const sliderEnabled = canSlideEra(state);
  const finalChoiceReady =
    state.currentChapter === 'kiz_kulesi_island' &&
    hasFlag(state, 'chronometer_unlocked');

  const selectedItemMeta = state.selectedItem ? ITEMS[state.selectedItem] : null;

  return (
    <View style={styles.root}>
      {/* Full-bleed interactive 3D Diorama */}
      <DioramaViewport
        state={state}
        focusedInteractable={store.focusedInteractable}
        cameraResetToken={store.cameraResetToken}
        onTapInteractable={(id) => store.interact(id)}
        onCameraInteract={store.markCameraInteracted}
      />

      {/* Floating Glass HUD Overlay */}
      <SafeAreaView style={styles.hudOverlay} pointerEvents="box-none">
        {/* TOP BAR */}
        <View style={styles.topSection} pointerEvents="box-none">
          <View style={styles.topBar}>
            <Pressable
              style={styles.hudIconBtn}
              onPress={() => {
                Haptic.light();
                onReturnToMenu();
              }}
              accessibilityLabel="Ana Menü"
            >
              <Ionicons name="home-outline" size={19} color={GameTheme.parchment} />
            </Pressable>

            <View style={styles.chapterPill}>
              <Text style={styles.chapterPillTitle} numberOfLines={1}>
                {chapterMeta.title}
              </Text>
              <View style={styles.eraRow}>
                <View
                  style={[
                    styles.eraDot,
                    {
                      backgroundColor:
                        activeEra === 'past'
                          ? GameTheme.amberGlow
                          : GameTheme.frostCyan,
                    },
                  ]}
                />
                <Text style={styles.chapterPillSub}>
                  {eraClock} •{' '}
                  {activeEra === 'past' ? '1987 Yazı' : 'Donmuş Gece'}
                </Text>
              </View>
            </View>

            <View style={styles.topRightBtns}>
              <Pressable
                style={styles.hudIconBtn}
                onPress={store.resetCamera}
                accessibilityLabel="Kamerayı Sıfırla"
              >
                <Ionicons
                  name="scan-outline"
                  size={19}
                  color={GameTheme.parchment}
                />
              </Pressable>
              <Pressable
                style={styles.hudIconBtn}
                onPress={store.toggleSound}
                accessibilityLabel="Ses"
              >
                <Ionicons
                  name={
                    state.isSoundEnabled
                      ? 'volume-high-outline'
                      : 'volume-mute-outline'
                  }
                  size={19}
                  color={GameTheme.parchment}
                />
              </Pressable>
              <Pressable
                style={[styles.hudIconBtn, styles.hintIconBtn]}
                onPress={() => {
                  Haptic.light();
                  setShowHint(true);
                }}
                accessibilityLabel="İpucu"
              >
                <Ionicons
                  name="bulb-outline"
                  size={19}
                  color={GameTheme.brightGold}
                />
              </Pressable>
            </View>
          </View>

          {/* Toast Banner */}
          {store.toastBanner ? (
            <Pressable style={styles.toastBanner} onPress={store.clearToast}>
              <Ionicons
                name="sparkles"
                size={15}
                color={GameTheme.midnightDeep}
              />
              <Text style={styles.toastText}>{store.toastBanner}</Text>
            </Pressable>
          ) : null}

          {/* First-time camera orbit tip */}
          {!state.hasInteractedWithCamera && !store.activeDialogue ? (
            <View style={styles.gestureTipPill} pointerEvents="none">
              <Ionicons
                name="hand-left-outline"
                size={14}
                color={GameTheme.frostCyan}
              />
              <Text style={styles.gestureTipText}>
                Dioramayı parmağınla çevir • Parlayan noktalara dokun
              </Text>
            </View>
          ) : null}
        </View>

        {/* BOTTOM DOCK */}
        <View style={styles.bottomSection} pointerEvents="box-none">
          {/* Selected Inventory Item Tooltip */}
          {selectedItemMeta && !store.activeDialogue ? (
            <Pressable
              style={styles.itemDetailBanner}
              onPress={() => store.toggleSelectedItem(selectedItemMeta.id)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.itemDetailName}>
                  {selectedItemMeta.name} • {selectedItemMeta.eraOrigin}
                </Text>
                <Text style={styles.itemDetailDesc}>
                  {selectedItemMeta.description}
                </Text>
              </View>
              <Ionicons
                name="close-circle-outline"
                size={20}
                color={GameTheme.mutedCream}
              />
            </Pressable>
          ) : null}

          {/* Active Dialogue / Interactive Mechanism */}
          {store.activeDialogue ? (
            <DialogueCard
              dialogue={store.activeDialogue}
              onSubmitAnswer={(id, answer) => store.interact(id, answer)}
              onDismiss={store.dismissDialogue}
            />
          ) : null}

          {/* Inventory Strip */}
          {state.inventory.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.inventoryScroll}
            >
              {state.inventory.map((itemId) => {
                const meta = ITEMS[itemId];
                const isSelected = state.selectedItem === itemId;
                return (
                  <Pressable
                    key={itemId}
                    style={[
                      styles.inventoryChip,
                      isSelected && styles.inventoryChipSelected,
                    ]}
                    onPress={() => store.toggleSelectedItem(itemId)}
                  >
                    <Ionicons
                      name={meta.icon as keyof typeof Ionicons.glyphMap}
                      size={15}
                      color={
                        isSelected
                          ? GameTheme.midnightDeep
                          : GameTheme.brightGold
                      }
                    />
                    <Text
                      style={[
                        styles.inventoryChipText,
                        isSelected && styles.inventoryChipTextSelected,
                      ]}
                    >
                      {meta.shortName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Vintage Ferry Ticket Era Slider */}
          <TicketEraSlider
            eraBlend={state.eraBlend}
            enabled={sliderEnabled}
            onChangeBlend={store.setEraBlend}
            onSnapEra={store.snapEra}
          />

          {/* Quick Action Dock */}
          <View style={styles.dockRow}>
            <Pressable
              style={styles.dockBtn}
              onPress={() => {
                Haptic.light();
                setShowInteractables(true);
              }}
            >
              <Ionicons
                name="compass-outline"
                size={18}
                color={GameTheme.brightGold}
              />
              <Text style={styles.dockBtnText}>Noktalar</Text>
            </Pressable>

            <Pressable
              style={styles.dockBtn}
              onPress={() => {
                Haptic.light();
                store.markJournalRead();
                setShowJournal(true);
              }}
            >
              <View>
                <Ionicons
                  name="book-outline"
                  size={18}
                  color={GameTheme.brightGold}
                />
                {state.unreadJournalCount > 0 ? (
                  <View style={styles.badgeDot} />
                ) : null}
              </View>
              <Text style={styles.dockBtnText}>Defter</Text>
            </Pressable>

            <Pressable
              style={styles.dockBtn}
              onPress={() => {
                Haptic.light();
                setShowChapters(true);
              }}
            >
              <Ionicons
                name="map-outline"
                size={18}
                color={GameTheme.brightGold}
              />
              <Text style={styles.dockBtnText}>Bölümler</Text>
            </Pressable>

            {finalChoiceReady ? (
              <Pressable
                style={[styles.dockBtn, styles.dockBtnFinal]}
                onPress={() => {
                  Haptic.medium();
                  store.openFinalChoiceIfReady();
                }}
              >
                <Ionicons
                  name="aperture-outline"
                  size={18}
                  color={GameTheme.midnightDeep}
                />
                <Text style={styles.dockBtnFinalText}>Son Karar</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </SafeAreaView>

      {/* MODALS */}
      <JournalModal
        visible={showJournal}
        state={state}
        onClose={() => setShowJournal(false)}
      />
      <InteractablesModal
        visible={showInteractables}
        state={state}
        onSelect={(id) => store.interact(id)}
        onClose={() => setShowInteractables(false)}
      />
      <HintModal
        visible={showHint}
        state={state}
        onFocusTarget={(id) => store.interact(id)}
        onClose={() => setShowHint(false)}
      />
      <ChapterSelectModal
        visible={showChapters}
        state={state}
        onSelectChapter={store.selectChapter}
        onRestartChapter={store.restartChapter}
        onResetVoyage={() => store.resetVoyage(true)}
        onClose={() => setShowChapters(false)}
      />
      <FinalChoiceModal
        visible={state.isPresentingFinalChoice}
        onChoose={store.chooseEnding}
        onDismiss={store.dismissFinalChoiceOverlay}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: GameTheme.midnightDeep,
  },
  hudOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  topSection: {
    gap: 8,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hudIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: GameTheme.glassPanel,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintIconBtn: {
    borderColor: 'rgba(243, 208, 131, 0.65)',
  },
  topRightBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  chapterPill: {
    flex: 1,
    backgroundColor: GameTheme.glassPanel,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.32)',
    alignItems: 'center',
  },
  chapterPillTitle: {
    fontFamily: GameTheme.displayFont,
    color: GameTheme.parchment,
    fontSize: 14.5,
    fontWeight: '700',
  },
  eraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 1,
  },
  eraDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  chapterPillSub: {
    color: GameTheme.mutedCream,
    fontSize: 11,
    fontWeight: '600',
  },
  toastBanner: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: GameTheme.brightGold,
  },
  toastText: {
    color: GameTheme.midnightDeep,
    fontSize: 12.5,
    fontWeight: '800',
  },
  gestureTipPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(7, 20, 28, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(126, 200, 220, 0.3)',
  },
  gestureTipText: {
    color: GameTheme.frostCyan,
    fontSize: 11.5,
    fontWeight: '600',
  },
  bottomSection: {
    gap: 8,
    paddingBottom: 2,
  },
  itemDetailBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: GameTheme.glassPanelStrong,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(243, 208, 131, 0.45)',
  },
  itemDetailName: {
    color: GameTheme.brightGold,
    fontSize: 12.5,
    fontWeight: '700',
  },
  itemDetailDesc: {
    color: GameTheme.mutedCream,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  inventoryScroll: {
    gap: 7,
    paddingVertical: 2,
  },
  inventoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 99,
    backgroundColor: GameTheme.glassPanel,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.4)',
  },
  inventoryChipSelected: {
    backgroundColor: GameTheme.brightGold,
    borderColor: GameTheme.brightGold,
  },
  inventoryChipText: {
    color: GameTheme.parchment,
    fontSize: 12,
    fontWeight: '600',
  },
  inventoryChipTextSelected: {
    color: GameTheme.midnightDeep,
    fontWeight: '800',
  },
  dockRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dockBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: GameTheme.glassPanel,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.35)',
  },
  dockBtnText: {
    color: GameTheme.parchment,
    fontSize: 13,
    fontWeight: '600',
  },
  dockBtnFinal: {
    backgroundColor: GameTheme.brightGold,
    borderColor: GameTheme.brightGold,
  },
  dockBtnFinalText: {
    color: GameTheme.midnightDeep,
    fontSize: 13,
    fontWeight: '800',
  },
  badgeDot: {
    position: 'absolute',
    top: -2,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: GameTheme.danger,
  },
});
