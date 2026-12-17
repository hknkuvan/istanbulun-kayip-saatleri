// Core domain models for İstanbul'un Kayıp Saatleri

export type ChapterID = 'kadikoy_pier' | 'mv_kalender' | 'kiz_kulesi_island';

export const CHAPTER_ORDER: readonly ChapterID[] = [
  'kadikoy_pier',
  'mv_kalender',
  'kiz_kulesi_island',
] as const;

export type TimeEra = 'present' | 'past';

export type EndingID = 'return_to_past' | 'awaken_to_dawn';

export type ItemID =
  | 'old_ferry_ticket'
  | 'pier_winding_key'
  | 'brass_valve_wheel'
  | 'compass_needle'
  | 'lantern_prism'
  | 'pendulum_weight';

export type StoryFlag =
  // Chapter 1: Kadıköy İskelesi
  | 'ticket_obtained'
  | 'cinema_present_read'
  | 'cinema_past_read'
  | 'winding_key_taken'
  | 'clock_tower_wound'
  | 'chapter_1_completed'
  // Chapter 2: M/V Kalender
  | 'logbook_read'
  | 'locker_inspected_present'
  | 'valve_wheel_taken'
  | 'boiler_valve_opened_past'
  | 'compass_needle_taken'
  | 'telegraph_engaged'
  | 'chapter_2_completed'
  // Chapter 3: Fener Adası & Kız Kulesi
  | 'grandfather_spoken'
  | 'paper_boat_found'
  | 'lighthouse_prism_placed'
  | 'chronometer_unlocked'
  | 'chapter_3_completed';

export type InteractableID =
  // Chapter 1
  | 'c1_ticket_booth'
  | 'c1_cinema_board'
  | 'c1_lantern_post'
  | 'c1_clock_tower'
  | 'c1_grandfather_shadow'
  | 'c1_ferry_gangway'
  // Chapter 2
  | 'c2_captain_logbook'
  | 'c2_tool_locker'
  | 'c2_boiler_valve'
  | 'c2_compass_binnacle'
  | 'c2_bridge_telegraph'
  | 'c2_porthole_view'
  // Chapter 3
  | 'c3_grandfather_lantern'
  | 'c3_paper_boat'
  | 'c3_lighthouse_lens'
  | 'c3_chronometer_altar'
  | 'c3_mooring_bollard';

export type Mechanism = 'lantern_lock' | 'telegraph';

export type EngineOrder = 'Tornistan' | 'Dur' | 'İleri Yarım';

export const ENGINE_ORDERS: readonly EngineOrder[] = [
  'Tornistan',
  'Dur',
  'İleri Yarım',
] as const;

export type PuzzleAnswer =
  | { type: 'departure'; hour: number; minute: number }
  | { type: 'command'; order: EngineOrder };

export type AudioCue =
  | 'tap'
  | 'chime'
  | 'ticketSlide'
  | 'unlock'
  | 'steam'
  | 'foghorn'
  | 'clockTick'
  | 'ending';

export type InteractableActionState =
  | 'available'
  | 'needsItem'
  | 'switchEraSuggested'
  | 'completed';

export interface ChapterMetadata {
  id: ChapterID;
  orderIndex: number;
  romanNumeral: string;
  title: string;
  subtitle: string;
  locationTag: string;
  synopsis: string;
  presentMoodLabel: string;
  pastMoodLabel: string;
}

export interface ItemMetadata {
  id: ItemID;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  eraOrigin: string;
}

export interface InteractableMetadata {
  id: InteractableID;
  chapter: ChapterID;
  title: string;
  subtitle: string;
  icon: string;
  primaryEraNote: string;
}

export interface JournalEntry {
  id: string;
  chapter: ChapterID;
  timestampLabel: string;
  title: string;
  body: string;
}

export interface DialogueMessage {
  id: string;
  speaker: string;
  headline: string;
  body: string;
  footnote?: string;
  mechanism?: Mechanism;
  interactableId?: InteractableID;
}

export interface PuzzleHint {
  title: string;
  gentleNudge: string;
  directClue: string;
  targetInteractable?: InteractableID;
  suggestedEra?: TimeEra;
}

export interface EndingMetadata {
  id: EndingID;
  choiceTitle: string;
  choiceSubtitle: string;
  epilogueTitle: string;
  epilogueSubtitle: string;
  paragraphs: string[];
  closingQuote: string;
  icon: string;
}

export interface OnboardingPage {
  id: number;
  eyebrow: string;
  title: string;
  body: string;
  icon: string;
}

export interface AccessibleInteractableRow {
  id: InteractableID;
  metadata: InteractableMetadata;
  status: InteractableActionState;
  badgeText: string;
  guidanceText: string;
}

export interface GameState {
  currentChapter: ChapterID;
  unlockedChapters: ChapterID[];
  eraBlend: number; // 0.0 = present (00:00), 1.0 = past (1987)
  inventory: ItemID[];
  selectedItem: ItemID | null;
  flags: StoryFlag[];
  journalEntryIDs: string[];
  unreadJournalCount: number;
  discoveredEndings: EndingID[];
  activeEnding: EndingID | null;
  isPresentingFinalChoice: boolean;
  hasSeenOnboarding: boolean;
  hasInteractedWithCamera: boolean;
  isSoundEnabled: boolean;
}

export interface InteractionOutcome {
  newState: GameState;
  dialogue: DialogueMessage;
  audioCue: AudioCue;
  acquiredItem?: ItemID;
  unlockedChapter?: ChapterID;
  didTriggerFinalChoice?: boolean;
}

export function createInitialGameState(): GameState {
  return {
    currentChapter: 'kadikoy_pier',
    unlockedChapters: ['kadikoy_pier'],
    eraBlend: 0,
    inventory: [],
    selectedItem: null,
    flags: [],
    journalEntryIDs: ['intro_midnight'],
    unreadJournalCount: 1,
    discoveredEndings: [],
    activeEnding: null,
    isPresentingFinalChoice: false,
    hasSeenOnboarding: false,
    hasInteractedWithCamera: false,
    isSoundEnabled: true,
  };
}

export function getActiveEra(state: GameState): TimeEra {
  return state.eraBlend >= 0.5 ? 'past' : 'present';
}

export function canSlideEra(state: GameState): boolean {
  return (
    state.flags.includes('ticket_obtained') ||
    state.currentChapter !== 'kadikoy_pier'
  );
}

export function hasFlag(state: GameState, flag: StoryFlag): boolean {
  return state.flags.includes(flag);
}

export function hasItem(state: GameState, item: ItemID): boolean {
  return state.inventory.includes(item);
}

export function getInteractableChapter(id: InteractableID): ChapterID {
  if (id.startsWith('c1_')) return 'kadikoy_pier';
  if (id.startsWith('c2_')) return 'mv_kalender';
  return 'kiz_kulesi_island';
}

export function getActionBadgeText(status: InteractableActionState): string {
  switch (status) {
    case 'available':
      return 'İncelenebilir';
    case 'needsItem':
      return 'Eşya / İpucu Gerekli';
    case 'switchEraSuggested':
      return 'Diğer Zamanda Aktif';
    case 'completed':
      return 'Tamamlandı';
  }
}

export function getEraDisplayClock(era: TimeEra): string {
  return era === 'present' ? '00:00' : '1987';
}

export function getEraDisplayLabel(era: TimeEra): string {
  return era === 'present' ? 'Şimdi • Donmuş Gece' : 'Geçmiş • 1987 Yazı';
}
