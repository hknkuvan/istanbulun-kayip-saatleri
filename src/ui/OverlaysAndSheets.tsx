import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  CHAPTERS,
  ENDINGS,
  JOURNAL_ENTRIES,
} from '../engine/storyContent';
import {
  accessibleInteractables,
  currentHint,
} from '../engine/gameEngine';
import {
  ChapterID,
  DialogueMessage,
  EndingID,
  ENGINE_ORDERS,
  EngineOrder,
  GameState,
  InteractableID,
  PuzzleAnswer,
} from '../engine/models';
import { GameTheme, Haptic } from './theme';

// ============================================================================
// 1. DIALOGUE & INTERACTIVE PUZZLE MECHANISM CARD
// ============================================================================

interface DialogueCardProps {
  dialogue: DialogueMessage;
  onSubmitAnswer: (id: InteractableID, answer: PuzzleAnswer) => void;
  onDismiss: () => void;
}

export const DialogueCard: React.FC<DialogueCardProps> = ({
  dialogue,
  onSubmitAnswer,
  onDismiss,
}) => {
  const [hour, setHour] = useState(21);
  const [minute, setMinute] = useState(0);

  useEffect(() => {
    if (dialogue.mechanism === 'lantern_lock') {
      setHour((h) => h);
    }
  }, [dialogue.id, dialogue.mechanism]);

  const stepHour = (delta: number) => {
    Haptic.light();
    setHour((h) => (h + delta + 24) % 24);
  };

  const stepMinute = (delta: number) => {
    Haptic.light();
    setMinute((m) => (m + delta + 60) % 60);
  };

  const format2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  return (
    <View style={styles.dialogueCard}>
      <View style={styles.dialogueTopRow}>
        <Text style={styles.dialogueSpeaker}>{dialogue.speaker}</Text>
        <Pressable onPress={onDismiss} hitSlop={12}>
          <Ionicons name="close-circle" size={22} color={GameTheme.mutedCream} />
        </Pressable>
      </View>

      <Text style={styles.dialogueHeadline}>{dialogue.headline}</Text>
      <Text style={styles.dialogueBody}>{dialogue.body}</Text>

      {dialogue.footnote ? (
        <View style={styles.footnoteBox}>
          <Ionicons
            name="sparkles-outline"
            size={14}
            color={GameTheme.brightGold}
          />
          <Text style={styles.footnoteText}>{dialogue.footnote}</Text>
        </View>
      ) : null}

      {/* Chapter 1 Interactive Mechanism: Brass Clock Dial Lock */}
      {dialogue.mechanism === 'lantern_lock' && dialogue.interactableId && (
        <View style={styles.mechanismBox}>
          <Text style={styles.mechanismLabel}>SAATLİ KİLİT KADRANI</Text>
          <View style={styles.dialRow}>
            <View style={styles.dialCol}>
              <Pressable
                style={styles.dialStepBtn}
                onPress={() => stepHour(1)}
              >
                <Ionicons name="chevron-up" size={18} color={GameTheme.brightGold} />
              </Pressable>
              <Text style={styles.dialNumber}>{format2(hour)}</Text>
              <Pressable
                style={styles.dialStepBtn}
                onPress={() => stepHour(-1)}
              >
                <Ionicons name="chevron-down" size={18} color={GameTheme.brightGold} />
              </Pressable>
            </View>

            <Text style={styles.dialColon}>:</Text>

            <View style={styles.dialCol}>
              <Pressable
                style={styles.dialStepBtn}
                onPress={() => stepMinute(15)}
              >
                <Ionicons name="chevron-up" size={18} color={GameTheme.brightGold} />
              </Pressable>
              <Text style={styles.dialNumber}>{format2(minute)}</Text>
              <Pressable
                style={styles.dialStepBtn}
                onPress={() => stepMinute(-15)}
              >
                <Ionicons name="chevron-down" size={18} color={GameTheme.brightGold} />
              </Pressable>
            </View>

            <Pressable
              style={styles.goldActionBtn}
              onPress={() => {
                Haptic.medium();
                onSubmitAnswer(dialogue.interactableId!, {
                  type: 'departure',
                  hour,
                  minute,
                });
              }}
            >
              <Text style={styles.goldActionBtnText}>Kilidi Dene</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Chapter 2 Interactive Mechanism: Bridge Engine Telegraph */}
      {dialogue.mechanism === 'telegraph' && dialogue.interactableId && (
        <View style={styles.mechanismBox}>
          <Text style={styles.mechanismLabel}>MAKİNE TELGRAFI EMRİ</Text>
          <View style={styles.telegraphRow}>
            {ENGINE_ORDERS.map((order: EngineOrder) => (
              <Pressable
                key={order}
                style={({ pressed }) => [
                  styles.telegraphBtn,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => {
                  Haptic.medium();
                  onSubmitAnswer(dialogue.interactableId!, {
                    type: 'command',
                    order,
                  });
                }}
              >
                <Text style={styles.telegraphBtnText}>{order}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

// ============================================================================
// 2. JOURNAL MODAL
// ============================================================================

interface JournalModalProps {
  visible: boolean;
  state: GameState;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  visible,
  state,
  onClose,
}) => {
  const entries = [...state.journalEntryIDs]
    .reverse()
    .map((id) => JOURNAL_ENTRIES[id])
    .filter(Boolean);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalBackdrop}>
        <SafeAreaView style={styles.sheetContainer}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetEyebrow}>DEFNE’NİN SEYİR DEFTERİ</Text>
              <Text style={styles.sheetTitle}>İpuçları ve Notlar</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeIconBtn}>
              <Ionicons name="close" size={22} color={GameTheme.parchment} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.sheetScroll}>
            {entries.map((entry) => (
              <View key={entry.id} style={styles.journalCard}>
                <Text style={styles.journalStamp}>{entry.timestampLabel}</Text>
                <Text style={styles.journalTitle}>{entry.title}</Text>
                <Text style={styles.journalBody}>{entry.body}</Text>
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// ============================================================================
// 3. ACCESSIBLE INTERACTABLES SHEET
// ============================================================================

interface InteractablesModalProps {
  visible: boolean;
  state: GameState;
  onSelect: (id: InteractableID) => void;
  onClose: () => void;
}

export const InteractablesModal: React.FC<InteractablesModalProps> = ({
  visible,
  state,
  onSelect,
  onClose,
}) => {
  const rows = accessibleInteractables(state);

  const badgeColor = (status: string) => {
    switch (status) {
      case 'available':
        return GameTheme.brightGold;
      case 'switchEraSuggested':
        return GameTheme.frostCyan;
      case 'completed':
        return GameTheme.success;
      default:
        return GameTheme.mutedCream;
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalBackdrop}>
        <SafeAreaView style={styles.sheetContainer}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetEyebrow}>ERİŞİLEBİLİR KEŞİF LİSTESİ</Text>
              <Text style={styles.sheetTitle}>İskele Noktaları</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeIconBtn}>
              <Ionicons name="close" size={22} color={GameTheme.parchment} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.sheetScroll}>
            {rows.map((row) => (
              <Pressable
                key={row.id}
                style={({ pressed }) => [
                  styles.listCard,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => {
                  onClose();
                  onSelect(row.id);
                }}
              >
                <View style={styles.listIconCircle}>
                  <Ionicons
                    name={row.metadata.icon as keyof typeof Ionicons.glyphMap}
                    size={20}
                    color={badgeColor(row.status)}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.listTitleRow}>
                    <Text style={styles.listTitle}>{row.metadata.title}</Text>
                    <Text
                      style={[
                        styles.statusBadge,
                        { color: badgeColor(row.status) },
                      ]}
                    >
                      {row.badgeText}
                    </Text>
                  </View>
                  <Text style={styles.listSub}>{row.guidanceText}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={GameTheme.mutedCream}
                />
              </Pressable>
            ))}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// ============================================================================
// 4. PROGRESSIVE HINT MODAL
// ============================================================================

interface HintModalProps {
  visible: boolean;
  state: GameState;
  onFocusTarget: (id: InteractableID) => void;
  onClose: () => void;
}

export const HintModal: React.FC<HintModalProps> = ({
  visible,
  state,
  onFocusTarget,
  onClose,
}) => {
  const [revealDirect, setRevealDirect] = useState(false);
  const hint = currentHint(state);

  useEffect(() => {
    if (!visible) setRevealDirect(false);
  }, [visible]);

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.centerModalBackdrop}>
        <View style={styles.hintCard}>
          <View style={styles.dialogueTopRow}>
            <Text style={styles.sheetEyebrow}>FENER REHBERİ • İPUCU</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close-circle" size={22} color={GameTheme.mutedCream} />
            </Pressable>
          </View>

          <Text style={styles.dialogueHeadline}>{hint.title}</Text>
          <Text style={styles.dialogueBody}>{hint.gentleNudge}</Text>

          {revealDirect ? (
            <View style={styles.directClueBox}>
              <Text style={styles.directClueText}>{hint.directClue}</Text>
            </View>
          ) : (
            <Pressable
              style={styles.secondaryOutlineBtn}
              onPress={() => {
                Haptic.light();
                setRevealDirect(true);
              }}
            >
              <Text style={styles.secondaryOutlineText}>
                Doğrudan İpucunu Göster
              </Text>
            </Pressable>
          )}

          {hint.targetInteractable && (
            <Pressable
              style={styles.goldFullBtn}
              onPress={() => {
                Haptic.medium();
                onClose();
                onFocusTarget(hint.targetInteractable!);
              }}
            >
              <Text style={styles.goldActionBtnText}>
                Bu Noktaya Odaklan ve İncele
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
};

// ============================================================================
// 5. CHAPTER SELECT MODAL
// ============================================================================

interface ChapterSelectModalProps {
  visible: boolean;
  state: GameState;
  onSelectChapter: (chapter: ChapterID) => void;
  onRestartChapter: (chapter: ChapterID) => void;
  onResetVoyage: () => void;
  onClose: () => void;
}

export const ChapterSelectModal: React.FC<ChapterSelectModalProps> = ({
  visible,
  state,
  onSelectChapter,
  onRestartChapter,
  onResetVoyage,
  onClose,
}) => {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalBackdrop}>
        <SafeAreaView style={styles.sheetContainer}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetEyebrow}>ÜÇ İSKELE • TAMAMEN ÜCRETSİZ</Text>
              <Text style={styles.sheetTitle}>Bölüm Seçimi</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeIconBtn}>
              <Ionicons name="close" size={22} color={GameTheme.parchment} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.sheetScroll}>
            {CHAPTERS.map((ch) => {
              const unlocked = state.unlockedChapters.includes(ch.id);
              const isCurrent = state.currentChapter === ch.id;
              return (
                <View
                  key={ch.id}
                  style={[
                    styles.chapterCard,
                    !unlocked && styles.chapterCardLocked,
                    isCurrent && styles.chapterCardActive,
                  ]}
                >
                  <View style={styles.chapterTopRow}>
                    <Text style={styles.sheetEyebrow}>
                      {ch.romanNumeral} • {ch.locationTag}
                    </Text>
                    <Ionicons
                      name={unlocked ? 'lock-open-outline' : 'lock-closed-outline'}
                      size={16}
                      color={
                        unlocked ? GameTheme.brightGold : GameTheme.mutedCream
                      }
                    />
                  </View>
                  <Text style={styles.journalTitle}>{ch.title}</Text>
                  <Text style={styles.listSub}>{ch.synopsis}</Text>

                  {unlocked ? (
                    <View style={styles.chapterBtnRow}>
                      <Pressable
                        style={styles.goldActionBtn}
                        onPress={() => {
                          onSelectChapter(ch.id);
                          onClose();
                        }}
                      >
                        <Text style={styles.goldActionBtnText}>
                          {isCurrent ? 'Devam Et' : 'Bölüme Git'}
                        </Text>
                      </Pressable>
                      <Pressable
                        style={styles.secondaryOutlineBtnSmall}
                        onPress={() => {
                          onRestartChapter(ch.id);
                          onClose();
                        }}
                      >
                        <Text style={styles.secondaryOutlineText}>
                          Baştan Al
                        </Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Text style={styles.lockedChapterHint}>
                      Önceki bölüm tamamlandığında ücretsiz olarak açılır.
                    </Text>
                  )}
                </View>
              );
            })}

            <View style={styles.endingsSummaryCard}>
              <Text style={styles.sheetEyebrow}>KEŞFEDİLEN FİNALLER</Text>
              <Text style={styles.journalTitle}>
                {state.discoveredEndings.length} / 2 Final Açıldı
              </Text>
              <Text style={styles.listSub}>
                • Geçmişin Feneri (1987):{' '}
                {state.discoveredEndings.includes('return_to_past')
                  ? 'Keşfedildi ✓'
                  : 'Henüz görülmedi'}
                {'\n'}• Şafak Düdüğü (00:01):{' '}
                {state.discoveredEndings.includes('awaken_to_dawn')
                  ? 'Keşfedildi ✓'
                  : 'Henüz görülmedi'}
              </Text>

              <Pressable
                style={[styles.secondaryOutlineBtn, { marginTop: 12 }]}
                onPress={() => {
                  onResetVoyage();
                  onClose();
                }}
              >
                <Text style={styles.secondaryOutlineText}>
                  Tüm Seferi Sıfırla (Finaller Korunur)
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
};

// ============================================================================
// 6. FINAL CHOICE OVERLAY & ENDING EPILOGUE SCREEN
// ============================================================================

interface FinalChoiceModalProps {
  visible: boolean;
  onChoose: (ending: EndingID) => void;
  onDismiss: () => void;
}

export const FinalChoiceModal: React.FC<FinalChoiceModalProps> = ({
  visible,
  onChoose,
  onDismiss,
}) => {
  const pastEnding = ENDINGS.return_to_past;
  const dawnEnding = ENDINGS.awaken_to_dawn;

  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View style={styles.centerModalBackdrop}>
        <View style={styles.finalChoiceCard}>
          <Text style={styles.sheetEyebrow}>SON DÜDÜK ÇALDI • 00:00</Text>
          <Text style={styles.finalChoiceTitle}>Rotayı Sen Seç, Defne</Text>
          <Text style={styles.finalChoiceBody}>
            Şehir Zaman Çarkı ellerinde dönüyor. Sinema panosundaki kendi el
            yazın hâlâ aklında: “Bu gece vapuru geri döndürme.”
          </Text>

          <Pressable
            style={styles.endingOptionCard}
            onPress={() => onChoose('return_to_past')}
          >
            <View style={styles.endingOptionIcon}>
              <Ionicons
                name={pastEnding.icon as keyof typeof Ionicons.glyphMap}
                size={24}
                color={GameTheme.amberGlow}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.endingOptionTitle}>
                {pastEnding.choiceTitle}
              </Text>
              <Text style={styles.endingOptionSub}>
                {pastEnding.choiceSubtitle}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={GameTheme.amberGlow}
            />
          </Pressable>

          <Pressable
            style={styles.endingOptionCard}
            onPress={() => onChoose('awaken_to_dawn')}
          >
            <View style={styles.endingOptionIcon}>
              <Ionicons
                name={dawnEnding.icon as keyof typeof Ionicons.glyphMap}
                size={24}
                color={GameTheme.brightGold}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.endingOptionTitle}>
                {dawnEnding.choiceTitle}
              </Text>
              <Text style={styles.endingOptionSub}>
                {dawnEnding.choiceSubtitle}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={GameTheme.brightGold}
            />
          </Pressable>

          <Pressable onPress={onDismiss} style={{ paddingTop: 6 }}>
            <Text style={styles.ghostDismiss}>Dioramaya Geri Bak</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

interface EndingScreenProps {
  endingId: EndingID;
  discoveredCount: number;
  onTryOtherEnding: () => void;
  onReturnToMenu: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  endingId,
  discoveredCount,
  onTryOtherEnding,
  onReturnToMenu,
}) => {
  const meta = ENDINGS[endingId];
  const isDawn = endingId === 'awaken_to_dawn';

  return (
    <LinearGradient
      colors={
        isDawn
          ? ['#1B1E32', '#3F2D42', '#6C494B', '#28212C']
          : ['#14181F', '#291E16', '#3D2B1B', '#181410']
      }
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.endingScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.endingBadge}>
            <Ionicons
              name={meta.icon as keyof typeof Ionicons.glyphMap}
              size={38}
              color={GameTheme.brightGold}
            />
          </View>

          <Text style={styles.sheetEyebrow}>{meta.epilogueSubtitle}</Text>
          <Text style={styles.endingTitle}>{meta.epilogueTitle}</Text>

          <View style={styles.endingParagraphs}>
            {meta.paragraphs.map((p, idx) => (
              <Text key={idx} style={styles.endingParagraph}>
                {p}
              </Text>
            ))}
          </View>

          <View style={styles.quoteCard}>
            <Text style={styles.quoteText}>{meta.closingQuote}</Text>
          </View>

          <Text style={styles.endingCounter}>
            Keşfedilen Final: {discoveredCount} / 2
          </Text>

          <Pressable style={styles.goldFullBtn} onPress={onTryOtherEnding}>
            <Text style={styles.goldActionBtnText}>
              Diğer Finali Denemek İçin Zaman Çarkına Dön
            </Text>
          </Pressable>

          <Pressable
            style={[styles.secondaryOutlineBtn, { width: '100%' }]}
            onPress={onReturnToMenu}
          >
            <Text style={styles.secondaryOutlineText}>Ana Menüye Dön</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  dialogueCard: {
    backgroundColor: GameTheme.glassPanelStrong,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.2,
    borderColor: 'rgba(212, 168, 87, 0.55)',
    gap: 8,
  },
  dialogueTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dialogueSpeaker: {
    color: GameTheme.frostCyan,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  dialogueHeadline: {
    fontFamily: GameTheme.displayFont,
    fontSize: 18,
    fontWeight: '700',
    color: GameTheme.parchment,
  },
  dialogueBody: {
    fontSize: 14,
    lineHeight: 21,
    color: GameTheme.mutedCream,
  },
  footnoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(212, 168, 87, 0.14)',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    marginTop: 2,
  },
  footnoteText: {
    color: GameTheme.brightGold,
    fontSize: 12.5,
    fontWeight: '600',
    flex: 1,
  },
  mechanismBox: {
    marginTop: 6,
    padding: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(18, 46, 61, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(243, 208, 131, 0.45)',
    gap: 10,
  },
  mechanismLabel: {
    color: GameTheme.brightGold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.3,
    textAlign: 'center',
  },
  dialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  dialCol: {
    alignItems: 'center',
    gap: 4,
  },
  dialStepBtn: {
    width: 38,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(7, 20, 28, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.4)',
  },
  dialNumber: {
    fontFamily: GameTheme.monoFont,
    fontSize: 24,
    fontWeight: '800',
    color: GameTheme.parchment,
  },
  dialColon: {
    fontFamily: GameTheme.monoFont,
    fontSize: 24,
    fontWeight: '800',
    color: GameTheme.brightGold,
  },
  telegraphRow: {
    flexDirection: 'row',
    gap: 8,
  },
  telegraphBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(7, 20, 28, 0.9)',
    borderWidth: 1,
    borderColor: GameTheme.antiqueGold,
    alignItems: 'center',
  },
  telegraphBtnText: {
    color: GameTheme.brightGold,
    fontSize: 13,
    fontWeight: '700',
  },
  goldActionBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: GameTheme.brightGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldFullBtn: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: GameTheme.brightGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldActionBtnText: {
    color: GameTheme.midnightDeep,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 10, 14, 0.82)',
    justifyContent: 'flex-end',
  },
  centerModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 10, 14, 0.82)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sheetContainer: {
    maxHeight: '86%',
    backgroundColor: '#0A1C26',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    borderTopWidth: 1.5,
    borderColor: 'rgba(212, 168, 87, 0.45)',
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 168, 87, 0.2)',
  },
  sheetEyebrow: {
    color: GameTheme.frostCyan,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.3,
  },
  sheetTitle: {
    fontFamily: GameTheme.displayFont,
    fontSize: 22,
    fontWeight: '700',
    color: GameTheme.parchment,
    marginTop: 2,
  },
  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 46, 61, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: {
    padding: 18,
    gap: 12,
  },
  journalCard: {
    backgroundColor: 'rgba(18, 46, 61, 0.65)',
    borderRadius: 16,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.28)',
    gap: 5,
  },
  journalStamp: {
    color: GameTheme.antiqueGold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  journalTitle: {
    fontFamily: GameTheme.displayFont,
    fontSize: 17,
    fontWeight: '700',
    color: GameTheme.parchment,
  },
  journalBody: {
    fontSize: 14,
    lineHeight: 21,
    color: GameTheme.mutedCream,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: 'rgba(18, 46, 61, 0.72)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.28)',
  },
  listIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(7, 20, 28, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  listTitle: {
    color: GameTheme.parchment,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
  },
  listSub: {
    color: GameTheme.mutedCream,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  hintCard: {
    backgroundColor: '#0B1E29',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(212, 168, 87, 0.6)',
    gap: 12,
  },
  directClueBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(212, 168, 87, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.45)',
  },
  directClueText: {
    color: GameTheme.parchment,
    fontSize: 14,
    lineHeight: 20,
  },
  secondaryOutlineBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.5)',
    alignItems: 'center',
  },
  secondaryOutlineBtnSmall: {
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.45)',
    alignItems: 'center',
  },
  secondaryOutlineText: {
    color: GameTheme.parchment,
    fontSize: 13.5,
    fontWeight: '600',
  },
  chapterCard: {
    backgroundColor: 'rgba(18, 46, 61, 0.72)',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.3)',
    gap: 6,
  },
  chapterCardActive: {
    borderColor: GameTheme.brightGold,
    borderWidth: 1.5,
  },
  chapterCardLocked: {
    opacity: 0.62,
  },
  chapterTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chapterBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  lockedChapterHint: {
    color: GameTheme.antiqueGold,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 4,
  },
  endingsSummaryCard: {
    backgroundColor: 'rgba(13, 36, 48, 0.85)',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(212, 168, 87, 0.35)',
    gap: 6,
  },
  finalChoiceCard: {
    backgroundColor: '#0A1C26',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(243, 208, 131, 0.72)',
    gap: 12,
    alignItems: 'center',
  },
  finalChoiceTitle: {
    fontFamily: GameTheme.displayFont,
    fontSize: 24,
    fontWeight: '700',
    color: GameTheme.parchment,
    textAlign: 'center',
  },
  finalChoiceBody: {
    color: GameTheme.mutedCream,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 4,
  },
  endingOptionCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(18, 46, 61, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(243, 208, 131, 0.5)',
  },
  endingOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(7, 20, 28, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  endingOptionTitle: {
    fontFamily: GameTheme.displayFont,
    fontSize: 15.5,
    fontWeight: '700',
    color: GameTheme.parchment,
  },
  endingOptionSub: {
    fontSize: 12.5,
    lineHeight: 17,
    color: GameTheme.mutedCream,
    marginTop: 2,
  },
  ghostDismiss: {
    color: GameTheme.mutedCream,
    fontSize: 13.5,
    fontWeight: '600',
  },
  endingScroll: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 26,
    paddingVertical: 30,
    gap: 14,
  },
  endingBadge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: 'rgba(10, 26, 36, 0.78)',
    borderWidth: 1.5,
    borderColor: GameTheme.brightGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  endingTitle: {
    fontFamily: GameTheme.displayFont,
    fontSize: 30,
    fontWeight: '700',
    color: GameTheme.parchment,
    textAlign: 'center',
  },
  endingParagraphs: {
    gap: 14,
    marginVertical: 8,
  },
  endingParagraph: {
    fontSize: 15.5,
    lineHeight: 24,
    color: GameTheme.parchment,
    textAlign: 'center',
  },
  quoteCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(10, 26, 36, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(243, 208, 131, 0.45)',
    marginVertical: 6,
  },
  quoteText: {
    fontFamily: GameTheme.displayFont,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
    color: GameTheme.brightGold,
    textAlign: 'center',
  },
  endingCounter: {
    color: GameTheme.mutedCream,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
});
