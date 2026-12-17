import {
  canSlideEra,
  createInitialGameState,
  getActionBadgeText,
  getActiveEra,
  getInteractableChapter,
  hasFlag,
  hasItem,
} from './models.ts';
import type {
  AccessibleInteractableRow,
  ChapterID,
  DialogueMessage,
  EndingID,
  GameState,
  InteractableActionState,
  InteractableID,
  InteractionOutcome,
  ItemID,
  PuzzleAnswer,
  PuzzleHint,
  StoryFlag,
} from './models.ts';
import { getInteractablesForChapter } from './storyContent.ts';

let dialogueSeq = 0;
function makeDialogue(
  input: Omit<DialogueMessage, 'id'>
): DialogueMessage {
  dialogueSeq += 1;
  return {
    id: `dlg_${dialogueSeq}`,
    ...input,
  };
}

function addFlag(state: GameState, flag: StoryFlag): StoryFlag[] {
  return state.flags.includes(flag) ? state.flags : [...state.flags, flag];
}

function addItem(state: GameState, item: ItemID): ItemID[] {
  return state.inventory.includes(item)
    ? state.inventory
    : [...state.inventory, item];
}

function addChapter(state: GameState, chapter: ChapterID): ChapterID[] {
  return state.unlockedChapters.includes(chapter)
    ? state.unlockedChapters
    : [...state.unlockedChapters, chapter];
}

function appendJournal(
  state: GameState,
  entryID: string
): Pick<GameState, 'journalEntryIDs' | 'unreadJournalCount'> {
  if (state.journalEntryIDs.includes(entryID)) {
    return {
      journalEntryIDs: state.journalEntryIDs,
      unreadJournalCount: state.unreadJournalCount,
    };
  }
  return {
    journalEntryIDs: [...state.journalEntryIDs, entryID],
    unreadJournalCount: state.unreadJournalCount + 1,
  };
}

export function setEraBlend(blend: number, state: GameState): GameState {
  if (!canSlideEra(state)) return state;
  const clamped = Math.min(Math.max(blend, 0), 1);
  if (clamped === state.eraBlend) return state;
  return {
    ...state,
    eraBlend: clamped,
  };
}

export function selectChapter(
  chapter: ChapterID,
  state: GameState
): GameState {
  if (!state.unlockedChapters.includes(chapter) || chapter === state.currentChapter) {
    return state;
  }
  return {
    ...state,
    currentChapter: chapter,
    eraBlend: 0,
    selectedItem: null,
    isPresentingFinalChoice: false,
    activeEnding: chapter !== 'kiz_kulesi_island' ? null : state.activeEnding,
  };
}

export function toggleSelectedItem(item: ItemID, state: GameState): GameState {
  if (!hasItem(state, item)) return state;
  return {
    ...state,
    selectedItem: state.selectedItem === item ? null : item,
  };
}

export function markJournalRead(state: GameState): GameState {
  if (state.unreadJournalCount === 0) return state;
  return { ...state, unreadJournalCount: 0 };
}

export function completeOnboarding(state: GameState): GameState {
  if (state.hasSeenOnboarding) return state;
  return { ...state, hasSeenOnboarding: true };
}

export function restartChapter(
  chapter: ChapterID,
  state: GameState
): GameState {
  if (!state.unlockedChapters.includes(chapter)) return state;

  let flags = [...state.flags];
  let inventory = [...state.inventory];

  if (chapter === 'kadikoy_pier') {
    const ch1: StoryFlag[] = [
      'ticket_obtained',
      'cinema_present_read',
      'cinema_past_read',
      'winding_key_taken',
      'clock_tower_wound',
      'chapter_1_completed',
    ];
    flags = flags.filter((f) => !ch1.includes(f));
    inventory = inventory.filter(
      (i) => i !== 'old_ferry_ticket' && i !== 'pier_winding_key'
    );
  } else if (chapter === 'mv_kalender') {
    const ch2: StoryFlag[] = [
      'logbook_read',
      'locker_inspected_present',
      'valve_wheel_taken',
      'boiler_valve_opened_past',
      'compass_needle_taken',
      'telegraph_engaged',
      'chapter_2_completed',
    ];
    flags = flags.filter((f) => !ch2.includes(f));
    inventory = inventory.filter(
      (i) => i !== 'brass_valve_wheel' && i !== 'compass_needle'
    );
    if (!flags.includes('ticket_obtained')) flags.push('ticket_obtained');
    if (!inventory.includes('old_ferry_ticket')) {
      inventory = ['old_ferry_ticket', ...inventory];
    }
  } else {
    const ch3: StoryFlag[] = [
      'grandfather_spoken',
      'paper_boat_found',
      'lighthouse_prism_placed',
      'chronometer_unlocked',
      'chapter_3_completed',
    ];
    flags = flags.filter((f) => !ch3.includes(f));
    inventory = inventory.filter(
      (i) => i !== 'lantern_prism' && i !== 'pendulum_weight'
    );
    if (!flags.includes('ticket_obtained')) flags.push('ticket_obtained');
    if (!inventory.includes('old_ferry_ticket')) {
      inventory = ['old_ferry_ticket', ...inventory];
    }
  }

  return {
    ...state,
    currentChapter: chapter,
    eraBlend: 0,
    selectedItem: null,
    isPresentingFinalChoice: false,
    activeEnding: null,
    flags,
    inventory,
  };
}

export function prepareFinalChoiceReplay(state: GameState): GameState {
  if (
    !state.unlockedChapters.includes('kiz_kulesi_island') ||
    !hasFlag(state, 'chronometer_unlocked')
  ) {
    return state;
  }
  return {
    ...state,
    currentChapter: 'kiz_kulesi_island',
    eraBlend: 0,
    activeEnding: null,
    isPresentingFinalChoice: true,
  };
}

export function resetVoyage(
  state: GameState,
  keepDiscoveredEndings: boolean
): GameState {
  const fresh = createInitialGameState();
  return {
    ...fresh,
    hasSeenOnboarding: state.hasSeenOnboarding,
    isSoundEnabled: state.isSoundEnabled,
    discoveredEndings: keepDiscoveredEndings
      ? [...state.discoveredEndings]
      : [],
  };
}

export function chooseEnding(
  ending: EndingID,
  state: GameState
): GameState | null {
  if (
    state.currentChapter !== 'kiz_kulesi_island' ||
    !state.isPresentingFinalChoice ||
    !hasFlag(state, 'chronometer_unlocked')
  ) {
    return null;
  }

  const journalID =
    ending === 'return_to_past' ? 'ending_past' : 'ending_dawn';
  const journalPatch = appendJournal(state, journalID);
  const discoveredEndings = state.discoveredEndings.includes(ending)
    ? state.discoveredEndings
    : [...state.discoveredEndings, ending];

  return {
    ...state,
    flags: addFlag(state, 'chapter_3_completed'),
    activeEnding: ending,
    discoveredEndings,
    isPresentingFinalChoice: false,
    eraBlend: ending === 'return_to_past' ? 1 : 0,
    ...journalPatch,
  };
}

export function interact(
  interactable: InteractableID,
  state: GameState,
  answer?: PuzzleAnswer
): InteractionOutcome {
  if (getInteractableChapter(interactable) !== state.currentChapter) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Başka Bir İskele',
        body: 'Bu nesne bulunduğum bölümde değil.',
        interactableId: interactable,
      }),
      audioCue: 'tap',
    };
  }

  switch (interactable) {
    case 'c1_ticket_booth':
      return handleC1TicketBooth(state);
    case 'c1_cinema_board':
      return handleC1CinemaBoard(state);
    case 'c1_lantern_post':
      return handleC1LanternPost(state, answer);
    case 'c1_clock_tower':
      return handleC1ClockTower(state);
    case 'c1_grandfather_shadow':
      return handleC1GrandfatherShadow(state);
    case 'c1_ferry_gangway':
      return handleC1FerryGangway(state);
    case 'c2_captain_logbook':
      return handleC2CaptainLogbook(state);
    case 'c2_tool_locker':
      return handleC2ToolLocker(state);
    case 'c2_boiler_valve':
      return handleC2BoilerValve(state);
    case 'c2_compass_binnacle':
      return handleC2CompassBinnacle(state);
    case 'c2_bridge_telegraph':
      return handleC2BridgeTelegraph(state, answer);
    case 'c2_porthole_view':
      return handleC2PortholeView(state);
    case 'c3_grandfather_lantern':
      return handleC3GrandfatherLantern(state);
    case 'c3_paper_boat':
      return handleC3PaperBoat(state);
    case 'c3_lighthouse_lens':
      return handleC3LighthouseLens(state);
    case 'c3_chronometer_altar':
      return handleC3ChronometerAltar(state);
    case 'c3_mooring_bollard':
      return handleC3MooringBollard(state);
  }
}

// MARK: - Chapter 1

function handleC1TicketBooth(state: GameState): InteractionOutcome {
  if (!hasFlag(state, 'ticket_obtained')) {
    const journalPatch = appendJournal(state, 'ticket_found');
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'ticket_obtained'),
      inventory: addItem(state, 'old_ferry_ticket'),
      ...journalPatch,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Eski Vapur Bileti Bulundu',
        body: '1987 damgalı eski bir bilet. Arkasında dedemin yazısıyla ‘Defne’ye’ yazıyor. Tarihin üstünde parmağımı gezdirince iskele bir anlığına kalabalıklaştı.',
        footnote: 'Alt taraftaki Vapur Bileti kaydırıcısı açıldı.',
        interactableId: 'c1_ticket_booth',
      }),
      audioCue: 'unlock',
      acquiredItem: 'old_ferry_ticket',
    };
  }

  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '1987 Gişesi',
        headline: 'Sıcak Çay ve Jeton Sesleri',
        body: '1987 akşamında gişe camı buğulu, içeride radyo hafifçe çalıyor. Gişe memuru ‘23:45 son seferine yetişin’ diye seslenmiş gibi yankılanıyor.',
        interactableId: 'c1_ticket_booth',
      }),
      audioCue: 'tap',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Defne',
      headline: 'Sessiz Gişe',
      body: 'Gişede başka bilet kalmadı. Elimdeki 1987 bileti hâlâ ılık; onu kaydırarak geçmişle bu gece arasında gidip gelebilirim.',
      interactableId: 'c1_ticket_booth',
    }),
    audioCue: 'tap',
  };
}

function handleC1CinemaBoard(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'present') {
    const journalPatch = appendJournal(state, 'cinema_note');
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'cinema_present_read'),
      ...journalPatch,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Sinema Panosu • 00:00',
        headline: '“Bu gece vapuru geri döndürme.”',
        body: 'Yıpranmış afişin camına tam da benim el yazımla yazılmış bir not yapıştırılmış: ‘Bu gece vapuru geri döndürme.’ Alt köşedeki saatçi etiketi yırtık — belki 1987’de bu pano hâlâ sağlamdır.',
        footnote: canSlideEra(state)
          ? 'Bileti 1987’ye kaydırıp panoya tekrar bak.'
          : 'Önce Bilet Gişesi’ni incele.',
        interactableId: 'c1_cinema_board',
      }),
      audioCue: 'chime',
    };
  }

  const journalPatch = appendJournal(state, 'cinema_1987');
  const next: GameState = {
    ...state,
    flags: addFlag(state, 'cinema_past_read'),
    ...journalPatch,
  };
  return {
    newState: next,
    dialogue: makeDialogue({
      speaker: 'Sinema Panosu • 1987',
      headline: 'Son Sefer 23:45 — Saatçi Notu',
      body: '1987’de afiş camı ışıl ışıl! Altındaki pirinç plakada iskele saatçisinin notu okunuyor: ‘Kadıköy Saat Kulesi’nin kurma anahtarı rıhtımdaki İskele Feneri’nin alt gözünde saklıdır.’',
      footnote: '1987’deyken İskele Feneri’ni kontrol et.',
      interactableId: 'c1_cinema_board',
    }),
    audioCue: 'chime',
  };
}

function handleC1LanternPost(
  state: GameState,
  answer?: PuzzleAnswer
): InteractionOutcome {
  if (getActiveEra(state) === 'present') {
    if (hasFlag(state, 'winding_key_taken')) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: 'Defne',
          headline: 'Boş Fener Kutusu',
          body: 'Döküm direğin alt gözü paslanmış ve boş. 1987’den aldığım kurma anahtarı çantamda.',
          interactableId: 'c1_lantern_post',
        }),
        audioCue: 'tap',
      };
    }
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Paslanmış Fener Gözü',
        body: 'Rıhtım fenerinin altındaki küçük kapak yılların pasıyla kaynamış; içi boş görünüyor. Eğer burada bir anahtar saklandıysa, onu paslanmadan önce 1987’de almalıyım.',
        footnote: canSlideEra(state)
          ? 'Bileti 1987’ye kaydır.'
          : 'Önce gişedeki bileti bul.',
        interactableId: 'c1_lantern_post',
      }),
      audioCue: 'tap',
    };
  }

  if (!hasFlag(state, 'winding_key_taken')) {
    if (
      !hasFlag(state, 'cinema_present_read') ||
      !hasFlag(state, 'cinema_past_read')
    ) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: 'Defne',
          headline: 'Çift mühür',
          body: 'Kapağın üzerinde üst üste iki sinema bileti var. Birinde el yazısı, diğerinde bir afiş… Panonun iki hâlini de görmeliyim.',
          footnote: hasFlag(state, 'cinema_present_read')
            ? '1987’de sinema panosuna bak.'
            : '00:00’a dön ve panodaki notu oku.',
          interactableId: 'c1_lantern_post',
        }),
        audioCue: 'tap',
      };
    }

    const isCorrect =
      answer?.type === 'departure' && answer.hour === 23 && answer.minute === 45;

    if (!isCorrect) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: 'İskele Feneri',
          headline: answer ? 'Kilit açılmadı' : 'Son seans kaçtaydı?',
          body: 'Pirinç kadranı afişteki son seansın saatine ayarla.',
          mechanism: 'lantern_lock',
          interactableId: 'c1_lantern_post',
        }),
        audioCue: 'tap',
      };
    }

    const next: GameState = {
      ...state,
      flags: addFlag(state, 'winding_key_taken'),
      inventory: addItem(state, 'pier_winding_key'),
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'İskele Kurma Anahtarı Alındı',
        body: '1987’nin sıcak fener ışığında alt göz kolayca açıldı! İçinden ağır, parlayan pirinç bir saat kurma anahtarı çıktı. Bunu gece yarısındaki donmuş Saat Kulesi’nde kullanabilirim.',
        footnote: 'Şimdi 00:00’a dönüp Kadıköy Saat Kulesi’ni kur.',
        interactableId: 'c1_lantern_post',
      }),
      audioCue: 'unlock',
      acquiredItem: 'pier_winding_key',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: '1987 İskele Feneri',
      headline: 'Sıcak Gaz Lambası',
      body: 'Fener camı kehribar rengi parlıyor; kurma anahtarını zaten aldım.',
      interactableId: 'c1_lantern_post',
    }),
    audioCue: 'tap',
  };
}

function handleC1ClockTower(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Kadıköy Saat Kulesi • 1987',
        headline: '23:45 — Tıkır Tıkır İşliyor',
        body: '1987’de saat kulesi düzenli çalışıyor, ibre 23:45’i gösteriyor. Durmuş olan saat, gece yarısındaki 00:00 kadranı.',
        interactableId: 'c1_clock_tower',
      }),
      audioCue: 'clockTick',
    };
  }

  if (hasFlag(state, 'clock_tower_wound')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Kadıköy Saat Kulesi • 00:00',
        headline: 'Yankılanan Tek Çan',
        body: 'Zemberek yeniden gergin; kulenin altın ışığı yandı ve M/V Kalender’in iskele merdiveni çözüldü.',
        interactableId: 'c1_clock_tower',
      }),
      audioCue: 'clockTick',
    };
  }

  if (hasItem(state, 'pier_winding_key')) {
    const journalPatch = appendJournal(state, 'clock_wound');
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'clock_tower_wound'),
      selectedItem: null,
      ...journalPatch,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Saat Kulesi Kuruldu!',
        body: 'Pirinç kurma anahtarını donmuş yuvaya yerleştirip çevirdim. Boğuk ama görkemli bir çan sesi sisin üstünden yuvarlandı; rıhtımdaki M/V Kalender’in iskele merdivenindeki buz tabakası çatlayıp açıldı!',
        footnote: 'Artık M/V Kalender İskele Merdiveni’ne dokunarak vapura binebilirsin.',
        interactableId: 'c1_clock_tower',
      }),
      audioCue: 'clockTick',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Kadıköy Saat Kulesi • 00:00',
      headline: '00:00’da Kilitlenmiş Kadran',
      body: 'Saat kulesinin ibreleri tam gece yarısında mıhlanmış. Yan tarafta dört köşeli bir pirinç kurma yuvası var ama anahtarı eksik. Sinema panosunda bir ipucu olabilir.',
      footnote: 'Anahtarı bulmak için Sinema Panosu’nu iki zamanda da incele.',
      interactableId: 'c1_clock_tower',
    }),
    audioCue: 'tap',
  };
}

function handleC1GrandfatherShadow(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Kaptan Rıfat • 1987 Yankısı',
        headline: '“Korkma Defne, makineye kulak ver.”',
        body: '1987’nin sıcak ışığında dedemin genç sesi rıhtımda yankılanıyor. Elindeki pirinç feneri vapura doğru kaldırıp bana gülümsüyor.',
        interactableId: 'c1_grandfather_shadow',
      }),
      audioCue: 'chime',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Fenerli Gölge • 00:00',
      headline: 'Sis İçindeki Pirinç Fener',
      body: 'İskelenin ucunda dedem Kaptan Rıfat’ın silueti duruyor. Konuşmadan fenerini üç kez sallıyor — önce gişeye, sonra saat kulesine, en sonunda da rıhtımdaki M/V Kalender’e doğru.',
      interactableId: 'c1_grandfather_shadow',
    }),
    audioCue: 'chime',
  };
}

function handleC1FerryGangway(state: GameState): InteractionOutcome {
  if (hasFlag(state, 'clock_tower_wound')) {
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'chapter_1_completed'),
      unlockedChapters: addChapter(state, 'mv_kalender'),
      currentChapter: 'mv_kalender',
      eraBlend: 0,
      selectedItem: null,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Bölüm II • M/V Kalender',
        headline: 'Vapura Biniş',
        body: 'Çözülen iskele merdiveninden M/V Kalender’in güvertesine adım attım. Vapurun motorları sessiz, kazan boruları kırağı kaplı. Dedemin fener ışığı bu kez köprüüstünde parlıyor.',
        footnote: 'Bölüm II açıldı: M/V Kalender — Makine Dairesi ve Köprüüstü.',
        interactableId: 'c1_ferry_gangway',
      }),
      audioCue: 'foghorn',
      unlockedChapter: 'mv_kalender',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Defne',
      headline: 'Buz Tutmuş İskele Merdiveni',
      body: 'M/V Kalender rıhtıma bağlı ama biniş rampası ve halatlar donmuş zamanın içinde kaskatı kilitlenmiş. İskele Saat Kulesi’ni yeniden hareket ettirmeden vapura geçemem.',
      interactableId: 'c1_ferry_gangway',
    }),
    audioCue: 'tap',
  };
}

// MARK: - Chapter 2

function handleC2CaptainLogbook(state: GameState): InteractionOutcome {
  const journalPatch = appendJournal(state, 'logbook_clue');
  const next: GameState = {
    ...state,
    flags: addFlag(state, 'logbook_read'),
    ...journalPatch,
  };

  if (getActiveEra(state) === 'present') {
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Kaptan Seyir Defteri • 00:00',
        headline: 'Kaptan Rıfat’ın El Yazısı',
        body: '‘1987’de vanayı aç. Buhar, gece yarısında pusulanın buzunu çözer. Sığlıkları geçerken makineye İleri Yarım emri ver.’ Son iki kelimenin altını iki kere çizmiş.',
        footnote: '1987’ye geçip makinist alet dolabını ve buhar vanasını kontrol et.',
        interactableId: 'c2_captain_logbook',
      }),
      audioCue: 'chime',
    };
  }

  return {
    newState: next,
    dialogue: makeDialogue({
      speaker: 'Kaptan Seyir Defteri • 1987',
      headline: 'Rota: Kuzeybatı — Fener Adası',
      body: '1987’de mürekkebi henüz taze olan sayfada rota kaydı var: ‘Yedek vana çarkı alet dolabında. Buhar basıncı gelince köprüüstü telgrafı İleri Yarım’a alınacak.’',
      interactableId: 'c2_captain_logbook',
    }),
    audioCue: 'chime',
  };
}

function handleC2ToolLocker(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'present') {
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'locker_inspected_present'),
    };
    if (hasFlag(state, 'valve_wheel_taken')) {
      return {
        newState: next,
        dialogue: makeDialogue({
          speaker: 'Defne',
          headline: 'Kilitli Alet Dolabı',
          body: 'Gece yarısında asma kilit tamamen paslanmış; ama ihtiyacım olan Pirinç Vana Çarkı’nı 1987’den çoktan aldım.',
          interactableId: 'c2_tool_locker',
        }),
        audioCue: 'tap',
      };
    }
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Paslanmış Asma Kilit',
        body: 'Makinist alet dolabının kilidi yılların nemiyle tamamen kaynamış, açılmıyor. Ama 1987’de vardiya hâlâ sürüyordu — belki geçmişte bu dolap açıktır!',
        footnote: 'Bileti 1987’ye kaydırıp dolabı aç.',
        interactableId: 'c2_tool_locker',
      }),
      audioCue: 'tap',
    };
  }

  if (!hasFlag(state, 'valve_wheel_taken')) {
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'valve_wheel_taken'),
      inventory: addItem(state, 'brass_valve_wheel'),
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Pirinç Vana Çarkı Alındı',
        body: '1987’de dolap kilitsiz! İçeride yağlı bezlere sarılı sekiz kollu Pirinç Vana Çarkı duruyor. Bunu hemen 1987’deki Kazan Buhar Vanası’na takabilirim.',
        footnote: '1987’deyken Kazan Buhar Vanası’na dokun.',
        interactableId: 'c2_tool_locker',
      }),
      audioCue: 'unlock',
      acquiredItem: 'brass_valve_wheel',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: '1987 Alet Dolabı',
      headline: 'Düzenli Makine Takımları',
      body: 'İngiliz anahtarları, pirinç yağdanlık ve dedemin yedek eldivenleri... Vana çarkını zaten aldım.',
      interactableId: 'c2_tool_locker',
    }),
    audioCue: 'tap',
  };
}

function handleC2BoilerValve(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    if (hasFlag(state, 'boiler_valve_opened_past')) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: '1987 Kazan Dairesi',
          headline: 'Buhar Basıncı Yükseliyor',
          body: 'Vana tamamen açık; altın buhar borulardan gürleyerek yükseliyor. Şimdi 00:00’a dönüp bunun gece yarısını nasıl etkilediğine bakmalıyım.',
          interactableId: 'c2_boiler_valve',
        }),
        audioCue: 'steam',
      };
    }

    if (hasItem(state, 'brass_valve_wheel')) {
      const journalPatch = appendJournal(state, 'boiler_thawed');
      const next: GameState = {
        ...state,
        flags: addFlag(state, 'boiler_valve_opened_past'),
        selectedItem: null,
        ...journalPatch,
      };
      return {
        newState: next,
        dialogue: makeDialogue({
          speaker: 'Defne',
          headline: 'Buhar Vanası Açıldı!',
          body: 'Pirinç çarkı milin üstüne oturtup tüm gücümle çevirdim! 1987 kazanı derin bir nefes aldı, sıcak buhar tüm bakır borulara doldu. Bu sıcaklık 00:00’a kadar taşacak!',
          footnote: '00:00’a dön ve Pirinç Pusula Kutusu’nu incele.',
          interactableId: 'c2_boiler_valve',
        }),
        audioCue: 'steam',
      };
    }

    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '1987 Kazan Vanası',
        headline: 'Çarkı Eksik Vana Mili',
        body: 'Kazan sıcak ama ana buhar vanasının çevirme çarkı sökülmüş. 1987’deki Makinist Alet Dolabı’nda yedek bir çark olmalı.',
        interactableId: 'c2_boiler_valve',
      }),
      audioCue: 'tap',
    };
  }

  if (hasFlag(state, 'boiler_valve_opened_past')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '00:00 Kazan Dairesi',
        headline: 'Altın Buhar Akıyor',
        body: '1987’de açtığım vana sayesinde borulardaki kırağı tamamen çözüldü! Sıcak buhar köprüüstündeki Pirinç Pusula Kutusu’na ulaşıyor.',
        interactableId: 'c2_boiler_valve',
      }),
      audioCue: 'steam',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Defne',
      headline: 'Buz Tutmuş Kazan',
      body: 'Gece yarısında buhar boruları taş gibi donmuş, basınç ibresi sıfırda. Defterin dediği gibi bu vanayı geçmişte — 1987’de — açmam gerekiyor.',
      footnote: 'Bileti 1987’ye kaydır.',
      interactableId: 'c2_boiler_valve',
    }),
    audioCue: 'tap',
  };
}

function handleC2CompassBinnacle(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '1987 Pusula Kutusu',
        headline: 'Sabit Deniz Pusulası',
        body: '1987’de pusula camı kapalı ve ibre sakince kuzeyi gösteriyor. Garip olan şey, 00:00’daki pusulanın içinde parlayan özel iğne.',
        interactableId: 'c2_compass_binnacle',
      }),
      audioCue: 'tap',
    };
  }

  if (hasFlag(state, 'compass_needle_taken')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '00:00 Pusula Kutusu',
        headline: 'Buzu Çözülmüş Hazne',
        body: 'Mıknatıslı pusula iğnesini zaten aldım; şimdi köprüüstü telgrafına rota verebilirim.',
        interactableId: 'c2_compass_binnacle',
      }),
      audioCue: 'tap',
    };
  }

  if (hasFlag(state, 'boiler_valve_opened_past')) {
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'compass_needle_taken'),
      inventory: addItem(state, 'compass_needle'),
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Mıknatıslı Pusula İğnesi Alındı',
        body: 'Kazandan yükselen sıcak buhar pusulanın buzunu çözmüş! Kapağı açtığımda altın uçlu pusula iğnesi avucumda titreyerek doğrudan Kız Kulesi Feneri’ne döndü.',
        footnote: '00:00’dayken Köprüüstü Telgrafı’na dokun.',
        interactableId: 'c2_compass_binnacle',
      }),
      audioCue: 'unlock',
      acquiredItem: 'compass_needle',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Defne',
      headline: 'Buzla Mühürlenmiş Pusula',
      body: 'Pirinç pusula kutusunun kapağı kalın bir buz tabakasıyla donmuş. Kazanın buharını 1987’de açmadan bu buzu çözemem.',
      interactableId: 'c2_compass_binnacle',
    }),
    audioCue: 'tap',
  };
}

function handleC2BridgeTelegraph(
  state: GameState,
  answer?: PuzzleAnswer
): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '1987 Köprüüstü Telgrafı',
        headline: '‘İleri Yarım’ Hatırası',
        body: '1987’de pirinç telgraf kolu cilalı ve sıcak. Ancak bu geceki seferi başlatmak için gece yarısında (00:00) rotayı vermeliyim.',
        interactableId: 'c2_bridge_telegraph',
      }),
      audioCue: 'tap',
    };
  }

  if (
    hasFlag(state, 'boiler_valve_opened_past') &&
    hasItem(state, 'compass_needle')
  ) {
    if (!hasFlag(state, 'logbook_read')) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: 'Defne',
          headline: 'Eksik emir',
          body: 'Buhar hazır. Dedem bu sığlıklardan geçerken hangi emri verirdi? Seyir defterini bulmalıyım.',
          interactableId: 'c2_bridge_telegraph',
        }),
        audioCue: 'tap',
      };
    }

    const isCorrect =
      answer?.type === 'command' && answer.order === 'İleri Yarım';
    if (!isCorrect) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: 'Köprüüstü Telgrafı',
          headline: answer ? 'Vapur yerinden kıpırdamadı' : 'Makine emrini seç',
          body: 'Dedemin seyir defterindeki emri makine dairesine ilet.',
          mechanism: 'telegraph',
          interactableId: 'c2_bridge_telegraph',
        }),
        audioCue: 'tap',
      };
    }

    const journalPatch = appendJournal(state, 'ferry_departed');
    let nextFlags = addFlag(state, 'telegraph_engaged');
    nextFlags = nextFlags.includes('chapter_2_completed')
      ? nextFlags
      : [...nextFlags, 'chapter_2_completed'];

    const next: GameState = {
      ...state,
      flags: nextFlags,
      unlockedChapters: addChapter(state, 'kiz_kulesi_island'),
      currentChapter: 'kiz_kulesi_island',
      eraBlend: 0,
      selectedItem: null,
      ...journalPatch,
    };

    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Bölüm III • Fener Adası',
        headline: 'Kız Kulesi’ne Doğru',
        body: 'Pusula iğnesini telgraf kadranına hizalayıp pirinç kolu ‘İleri Yarım’a çektim. M/V Kalender’in derin düdüğü donmuş Boğaz’ı yardı! Sisin içinden Kız Kulesi ve Fener Adası belirdi.',
        footnote: 'Bölüm III açıldı: Fener Adası — Son Sefer.',
        interactableId: 'c2_bridge_telegraph',
      }),
      audioCue: 'foghorn',
      unlockedChapter: 'kiz_kulesi_island',
    };
  }

  if (!hasFlag(state, 'boiler_valve_opened_past')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Köprüüstü Telgrafı • 00:00',
        headline: 'Buhar Basıncı Yok',
        body: 'Telgraf kolunu çekiyorum ama makine dairesinden yanıt gelmiyor. Önce 1987’de kazan buhar vanasını açıp vapura can vermeliyim.',
        interactableId: 'c2_bridge_telegraph',
      }),
      audioCue: 'tap',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Köprüüstü Telgrafı • 00:00',
      headline: 'Pusula Hizası Eksik',
      body: 'Kazan artık hazır ama sisin içinde yön belli değil. Buzu çözülen Pirinç Pusula Kutusu’ndan iğneyi alıp gelmeliyim.',
      interactableId: 'c2_bridge_telegraph',
    }),
    audioCue: 'tap',
  };
}

function handleC2PortholeView(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Haydarpaşa Lombozu • 1987',
        headline: 'Garın Sarı Işıkları',
        body: '1987 akşamında Haydarpaşa Garı’nın pencereleri sıcacık yanıyor, Boğaz’da başka vapurların fenerleri suda dans ediyor.',
        interactableId: 'c2_porthole_view',
      }),
      audioCue: 'chime',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Haydarpaşa Lombozu • 00:00',
      headline: 'Sisli Ufuk',
      body: 'Lombozun ardında donmuş İstanbul silueti uzanıyor. Tek bir altın ışık noktası, ilerideki Kız Kulesi açıklarından bize göz kırpıyor.',
      interactableId: 'c2_porthole_view',
    }),
    audioCue: 'tap',
  };
}

// MARK: - Chapter 3

function handleC3GrandfatherLantern(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Kaptan Rıfat • 1987 Anısı',
        headline: '“Büyüyünce bu vapuru sen yüzdüreceksin.”',
        body: '1987’de taş iskelenin kenarında genç dedem ve küçük Defne’nin yankısı duruyor. Dedem cebindeki cep saatinin sarkacını gülerek küçük kağıt vapurun içine koyuyor.',
        interactableId: 'c3_grandfather_lantern',
      }),
      audioCue: 'chime',
    };
  }

  if (!hasFlag(state, 'grandfather_spoken')) {
    const journalPatch = appendJournal(state, 'grandfather_truth');
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'grandfather_spoken'),
      inventory: addItem(state, 'lantern_prism'),
      ...journalPatch,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Dede Rıfat • 00:00',
        headline: '“Şehri senin için durdurdum, Defne.”',
        body: '“Sana söz verdiğim son seferi tamamlayamadan gitmiştim. İstanbul’un saatlerini bu gece yalnızca birlikte bu adaya varabilelim diye durdurdum. Al bu pirinç fener camını — 1987’deki kuleye tak ki Zaman Çarkı aydınlansın.”',
        footnote:
          'Pirinç Fener Camı alındı. 1987’ye geçip Fener Kulesi’ne ve Kağıt Vapur’a bak.',
        interactableId: 'c3_grandfather_lantern',
      }),
      audioCue: 'unlock',
      acquiredItem: 'lantern_prism',
    };
  }

  if (hasFlag(state, 'chronometer_unlocked')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Dede Rıfat • 00:00',
        headline: '“Karar senin, kaptan.”',
        body: '“Zaman Çarkı artık seni dinliyor. İstersen 1987’de benimle kalabilir, istersen şafağı uyandırıp kendi seferine devam edebilirsin.”',
        interactableId: 'c3_grandfather_lantern',
      }),
      audioCue: 'chime',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Dede Rıfat • 00:00',
      headline: 'Fenerin Sıcaklığı',
      body: '“Pirinç fener camını 1987’deki Fener Kulesi’ne yerleştir, çocukluk kağıt vapurundaki sarkaç ağırlığını da unutma. İkisi birleşince Zaman Çarkı açılır.”',
      interactableId: 'c3_grandfather_lantern',
    }),
    audioCue: 'chime',
  };
}

function handleC3PaperBoat(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'present') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Boş Taş Basamaklar',
        body: 'Gece yarısında taş basamaklar ıslak ve boş. Çocukken dedemle bıraktığım kağıt vapur, yalnızca 1987’nin anısında duruyor olmalı.',
        footnote: 'Bileti 1987’ye kaydır.',
        interactableId: 'c3_paper_boat',
      }),
      audioCue: 'tap',
    };
  }

  if (!hasFlag(state, 'paper_boat_found')) {
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'paper_boat_found'),
      inventory: addItem(state, 'pendulum_weight'),
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Cep Saati Sarkacı Bulundu',
        body: '1987’de taş basamağın kıyısında kendi ellerimle katladığım kağıt vapur duruyor! İçinde dedemin uğur diye sakladığı pirinç Cep Saati Sarkacı var. Bu parça 00:00’daki Zaman Çarkı’nın eksik kalbi!',
        footnote: 'Cep Saati Sarkacı çantana eklendi.',
        interactableId: 'c3_paper_boat',
      }),
      audioCue: 'unlock',
      acquiredItem: 'pendulum_weight',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: '1987 Kağıt Vapur',
      headline: 'Çocukluk Hatırası',
      body: 'Küçük kağıt vapur sakin suda usulca salınıyor. İçindeki saat sarkacını çoktan aldım.',
      interactableId: 'c3_paper_boat',
    }),
    audioCue: 'tap',
  };
}

function handleC3LighthouseLens(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'present') {
    if (hasFlag(state, 'lighthouse_prism_placed')) {
      return {
        newState: state,
        dialogue: makeDialogue({
          speaker: 'Fener Kulesi • 00:00',
          headline: 'Zamanı Delen Altın Huzme',
          body: '1987’de yerleştirdiğim mercekten çıkan altın ışık huzmesi gece yarısında hâlâ parlıyor ve doğrudan Şehir Zaman Çarkı’nın göbeğini aydınlatıyor!',
          interactableId: 'c3_lighthouse_lens',
        }),
        audioCue: 'chime',
      };
    }
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Fener Kulesi • 00:00',
        headline: 'Sönmüş Fener Odası',
        body: 'Gece yarısında kulenin ışığı donmuş ve karanlık. Dedemin verdiği fener camını, fenerin yandığı 1987 akşamında yerleştirmeliyim.',
        footnote: 'Bileti 1987’ye kaydır.',
        interactableId: 'c3_lighthouse_lens',
      }),
      audioCue: 'tap',
    };
  }

  if (hasFlag(state, 'lighthouse_prism_placed')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '1987 Fener Kulesi',
        headline: 'Boğaz’ı Aydınlatan Mercek',
        body: 'Altın huzme Kız Kulesi’nden gece yarısına doğru uzanıyor. Şimdi 00:00’a dönüp Şehir Zaman Çarkı’na dokunabilirim.',
        interactableId: 'c3_lighthouse_lens',
      }),
      audioCue: 'chime',
    };
  }

  if (hasItem(state, 'lantern_prism')) {
    const journalPatch = appendJournal(state, 'lighthouse_aligned');
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'lighthouse_prism_placed'),
      selectedItem: null,
      ...journalPatch,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Fener Merceği Hizalandı!',
        body: 'Dedemin pirinç fener camını 1987 kulesinin yuvasına taktım. Keskin, sıcak bir altın huzme Boğaz’ı yırttı ve 00:00’daki Şehir Zaman Çarkı’nın kilidini görünür kıldı!',
        footnote: hasItem(state, 'pendulum_weight')
          ? '00:00’a dön ve Şehir Zaman Çarkı’nı çalıştır.'
          : '1987’deki Kağıt Vapur’dan saat sarkacını al, sonra 00:00’a dön.',
        interactableId: 'c3_lighthouse_lens',
      }),
      audioCue: 'unlock',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: '1987 Fener Kulesi',
      headline: 'Eksik Kristal Mercek',
      body: 'Fenerin yuvasında kesme bir mercek eksik. Gece yarısında (00:00) taş rıhtımda bekleyen Dede Rıfat’la konuşmalıyım.',
      interactableId: 'c3_lighthouse_lens',
    }),
    audioCue: 'tap',
  };
}

function handleC3ChronometerAltar(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: '1987 Ada Meydanı',
        headline: 'Henüz Durmamış Zaman',
        body: '1987’de burada sadece eski taş bir pusula gülü var. İstanbul’un durdurulan Zaman Çarkı yalnızca 00:00’da beliriyor.',
        interactableId: 'c3_chronometer_altar',
      }),
      audioCue: 'tap',
    };
  }

  if (hasFlag(state, 'chronometer_unlocked')) {
    const next: GameState = {
      ...state,
      isPresentingFinalChoice: true,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Şehir Zaman Çarkı • 00:00',
        headline: 'Son Karar Anı',
        body: 'İstanbul’un tüm saatleri bu pirinç çarkın ucunda bekliyor. Vapuru geçmişe mi döndüreceksin, yoksa şafağa mı uyanacaksın?',
        interactableId: 'c3_chronometer_altar',
      }),
      audioCue: 'clockTick',
      didTriggerFinalChoice: true,
    };
  }

  if (!hasFlag(state, 'lighthouse_prism_placed')) {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Şehir Zaman Çarkı • 00:00',
        headline: 'Karanlıkta Mühürlü Çark',
        body: 'Devasa pirinç çark karanlık sisin içinde kilitli duruyor. Onu uyandırmak için önce 1987’deki Fener Kulesi’nden altın ışık huzmesini buraya düşürmeliyim.',
        interactableId: 'c3_chronometer_altar',
      }),
      audioCue: 'tap',
    };
  }

  if (hasItem(state, 'pendulum_weight')) {
    const next: GameState = {
      ...state,
      flags: addFlag(state, 'chronometer_unlocked'),
      selectedItem: null,
      isPresentingFinalChoice: true,
    };
    return {
      newState: next,
      dialogue: makeDialogue({
        speaker: 'Defne',
        headline: 'Zaman Çarkı Uyandı!',
        body: 'Altın huzmenin aydınlattığı yuvaya dedemin Cep Saati Sarkacı’nı taktım. Dev pirinç halkalar ağır ağır dönmeye başladı. Şimdi iki yol karşımda duruyor...',
        footnote: 'Seçimini yap: Geçmişte kalmak mı, yoksa şafağa uyanmak mı?',
        interactableId: 'c3_chronometer_altar',
      }),
      audioCue: 'foghorn',
      didTriggerFinalChoice: true,
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Şehir Zaman Çarkı • 00:00',
      headline: 'Eksik Sarkaç Ağırlığı',
      body: 'Fenerin altın ışığı çarkın merkezindeki sarkaç yuvasını ortaya çıkardı! Yuvaya uyacak pirinç ağırlığı 1987’deki Kağıt Vapur’da aramalıyım.',
      footnote: 'Bileti 1987’ye kaydırıp Kağıt Vapur’u incele.',
      interactableId: 'c3_chronometer_altar',
    }),
    audioCue: 'tap',
  };
}

function handleC3MooringBollard(state: GameState): InteractionOutcome {
  if (getActiveEra(state) === 'past') {
    return {
      newState: state,
      dialogue: makeDialogue({
        speaker: 'Eski Palamar Babası • 1987',
        headline: 'Tuzlu Halat Kokusu',
        body: 'Dedemin her sefer sonunda düğüm attığı demir palamar babası. Üzerine çakıyla minik bir ‘D & R’ harfi kazınmış.',
        interactableId: 'c3_mooring_bollard',
      }),
      audioCue: 'tap',
    };
  }

  return {
    newState: state,
    dialogue: makeDialogue({
      speaker: 'Eski Palamar Babası • 00:00',
      headline: 'Bağlı Halat',
      body: 'M/V Kalender’in halatı bu demir babaya sıkıca bağlı. Aylar değil, yıllar aşan son sefer sonunda buraya ulaştı.',
      interactableId: 'c3_mooring_bollard',
    }),
    audioCue: 'tap',
  };
}

// MARK: - Contextual Hints

export function currentHint(state: GameState): PuzzleHint {
  if (state.currentChapter === 'kadikoy_pier') {
    if (!hasFlag(state, 'ticket_obtained')) {
      return {
        title: 'İlk Adım: Bilet Gişesi',
        gentleNudge:
          'Rıhtımdaki ahşap gişenin tezgahında parlak bir şey unutulmuş.',
        directClue:
          '00:00’dayken Bilet Gişesi’ne dokun ve Eski Vapur Bileti’ni al. Bu bilet zamanlar arasında geçiş yapmanı sağlayacak.',
        targetInteractable: 'c1_ticket_booth',
        suggestedEra: 'present',
      };
    }
    if (!hasFlag(state, 'cinema_present_read')) {
      return {
        title: 'Panodaki Gizemli Not',
        gentleNudge:
          'İskele meydanındaki Sinema Panosu’nda sana tanıdık gelecek bir el yazısı var.',
        directClue:
          '00:00’da Sinema Panosu’na dokun, ardından bileti 1987’ye kaydırarak panoyu tekrar oku.',
        targetInteractable: 'c1_cinema_board',
        suggestedEra: 'present',
      };
    }
    if (!hasFlag(state, 'cinema_past_read')) {
      return {
        title: 'Yırtılmamış Afiş',
        gentleNudge: 'Bu panoda eskiden hangi film oynuyordu?',
        directClue:
          '1987’ye geç, sinema panosunu oku ve son seansın saatini aklında tut.',
        targetInteractable: 'c1_cinema_board',
        suggestedEra: 'past',
      };
    }
    if (!hasFlag(state, 'winding_key_taken')) {
      return {
        title: '1987’de Saklı Anahtar',
        gentleNudge:
          'Saat kulesinin anahtarı gece yarısında paslanıp kaybolmuş; geçmişe göz at.',
        directClue:
          '1987’de İskele Feneri’ne dokun. Kilidi 23:45’e ayarlayıp aç.',
        targetInteractable: 'c1_lantern_post',
        suggestedEra: 'past',
      };
    }
    if (!hasFlag(state, 'clock_tower_wound')) {
      return {
        title: 'Donmuş Saati Kur',
        gentleNudge:
          'Aldığın pirinç anahtar, 00:00’da duran en yüksek yapıyı harekete geçirebilir.',
        directClue:
          'Bileti 00:00 (Şimdi) konumuna geri kaydır ve Kadıköy Saat Kulesi’ne dokun.',
        targetInteractable: 'c1_clock_tower',
        suggestedEra: 'present',
      };
    }
    return {
      title: 'M/V Kalender Seni Bekliyor',
      gentleNudge: 'Saat çaldı, rıhtımdaki vapura giden yol açıldı.',
      directClue:
        'Vapur İskele Merdiveni’ne dokunarak M/V Kalender’e bin ve Bölüm II’ye geç.',
      targetInteractable: 'c1_ferry_gangway',
      suggestedEra: 'present',
    };
  }

  if (state.currentChapter === 'mv_kalender') {
    if (!hasFlag(state, 'logbook_read')) {
      return {
        title: 'Kaptanın İzini Sür',
        gentleNudge:
          'Köprüüstündeki meşe masada dedenin açık bıraktığı bir defter var.',
        directClue:
          'Kaptan Seyir Defteri’ne dokunarak kazan buharının sırrını oku.',
        targetInteractable: 'c2_captain_logbook',
        suggestedEra: 'present',
      };
    }
    if (!hasFlag(state, 'valve_wheel_taken')) {
      return {
        title: 'Kilitsiz Dolap',
        gentleNudge:
          'Alet dolabı gece yarısında paslı ve kilitli; ama 1987’de vardiya açıktı.',
        directClue:
          'Vapur Bileti’ni 1987’ye kaydır ve Makinist Alet Dolabı’ndan Pirinç Vana Çarkı’nı al.',
        targetInteractable: 'c2_tool_locker',
        suggestedEra: 'past',
      };
    }
    if (!hasFlag(state, 'boiler_valve_opened_past')) {
      return {
        title: 'Geçmişten Gelen Buhar',
        gentleNudge:
          'Vana çarkını kazanın sıcak olduğu yılda takarsan, buhar gece yarısına ulaşır.',
        directClue:
          '1987’de kalmaya devam et ve Kazan Buhar Vanası’na dokunarak vanayı aç.',
        targetInteractable: 'c2_boiler_valve',
        suggestedEra: 'past',
      };
    }
    if (!hasFlag(state, 'compass_needle_taken')) {
      return {
        title: 'Çözülen Pusula',
        gentleNudge:
          'Sıcak buhar 00:00’daki buz tutmuş yön kutusunu eritti.',
        directClue:
          'Bileti 00:00’a kaydır ve Pirinç Pusula Kutusu’na dokunarak Mıknatıslı Pusula İğnesi’ni al.',
        targetInteractable: 'c2_compass_binnacle',
        suggestedEra: 'present',
      };
    }
    return {
      title: 'Kaptanın Emri',
      gentleNudge:
        'Buhar hazır, pusula Fener Adası’nı gösteriyor. Artık emri verebilirsin.',
      directClue:
        '00:00’dayken Köprüüstü Telgrafı’nda İleri Yarım emrini seç.',
      targetInteractable: 'c2_bridge_telegraph',
      suggestedEra: 'present',
    };
  }

  // Chapter 3
  if (!hasFlag(state, 'grandfather_spoken')) {
    return {
      title: 'Dede Rıfat’la Yüzleş',
      gentleNudge:
        'Taş rıhtımın ucunda pirinç feneriyle seni bekleyen biri var.',
      directClue:
        '00:00’da Dede Rıfat ve Feneri’ne dokun; gerçeği dinle ve Pirinç Fener Camı’nı al.',
      targetInteractable: 'c3_grandfather_lantern',
      suggestedEra: 'present',
    };
  }
  if (!hasFlag(state, 'lighthouse_prism_placed')) {
    return {
      title: 'Işığı Yıllar Arasından Geçir',
      gentleNudge:
        'Dedenden aldığın kristal fener camı, kulenin canlı olduğu 1987’de parlayabilir.',
      directClue:
        'Bileti 1987’ye kaydır ve Fener Kulesi Merceği’ne dokunarak Pirinç Fener Camı’nı tak.',
      targetInteractable: 'c3_lighthouse_lens',
      suggestedEra: 'past',
    };
  }
  if (!hasFlag(state, 'paper_boat_found')) {
    return {
      title: 'Çocukluk Hatırası',
      gentleNudge:
        'Zaman Çarkı’nın eksik ağırlığı, 1987’de taş basamaklara bıraktığın küçük bir anının içinde.',
      directClue:
        '1987’deyken taş basamaklardaki Kağıt Vapur’a dokun ve Cep Saati Sarkacı’nı al.',
      targetInteractable: 'c3_paper_boat',
      suggestedEra: 'past',
    };
  }
  return {
    title: 'Şehir Zaman Çarkı',
    gentleNudge:
      'Altın huzme çarkı aydınlattı ve sarkaç ağırlığı elinde. Son karar zamanı.',
    directClue:
      '00:00’a dön ve Şehir Zaman Çarkı’na dokunarak İstanbul’un kaderini seç.',
    targetInteractable: 'c3_chronometer_altar',
    suggestedEra: 'present',
  };
}

// MARK: - Accessible Interactables List

export function evaluateInteractableStatus(
  id: InteractableID,
  state: GameState
): { status: InteractableActionState; guidanceText: string } {
  const era = getActiveEra(state);

  switch (id) {
    case 'c1_ticket_booth':
      if (hasFlag(state, 'ticket_obtained')) {
        return { status: 'completed', guidanceText: 'Eski Vapur Bileti alındı.' };
      }
      return {
        status: 'available',
        guidanceText: 'Tezgahta parlayan eski bir bilet var.',
      };
    case 'c1_cinema_board':
      if (
        hasFlag(state, 'cinema_present_read') &&
        hasFlag(state, 'cinema_past_read')
      ) {
        return { status: 'completed', guidanceText: 'İki zamandaki notlar okundu.' };
      }
      if (era === 'present' && hasFlag(state, 'cinema_present_read')) {
        return {
          status: 'switchEraSuggested',
          guidanceText: '1987’de afişin sağlam halini incele.',
        };
      }
      if (era === 'past' && hasFlag(state, 'cinema_past_read')) {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da kendi el yazını incele.',
        };
      }
      return {
        status: 'available',
        guidanceText:
          era === 'present'
            ? 'Camda el yazısı bir not var.'
            : '1987 afişi ve saatçi notu okunabilir.',
      };
    case 'c1_lantern_post':
      if (hasFlag(state, 'winding_key_taken')) {
        return { status: 'completed', guidanceText: 'Kurma anahtarı alındı.' };
      }
      if (era === 'present') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da paslı; 1987’ye geçerek aç.',
        };
      }
      if (
        !hasFlag(state, 'cinema_present_read') ||
        !hasFlag(state, 'cinema_past_read')
      ) {
        return {
          status: 'needsItem',
          guidanceText: 'Sinema panosunu iki zamanda da incele.',
        };
      }
      return { status: 'available', guidanceText: 'Alt gözdeki saatli kilidi aç.' };
    case 'c1_clock_tower':
      if (hasFlag(state, 'clock_tower_wound')) {
        return { status: 'completed', guidanceText: 'Saat kulesi kuruldu.' };
      }
      if (era === 'past') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da duran saat kurulmalı.',
        };
      }
      if (hasItem(state, 'pier_winding_key')) {
        return { status: 'available', guidanceText: 'Kurma anahtarıyla saati kur!' };
      }
      return { status: 'needsItem', guidanceText: 'Pirinç kurma anahtarı gerekiyor.' };
    case 'c1_grandfather_shadow':
      return {
        status: 'available',
        guidanceText: 'Dedenin fenerli siluetini izle.',
      };
    case 'c1_ferry_gangway':
      if (hasFlag(state, 'chapter_1_completed')) {
        return { status: 'completed', guidanceText: 'M/V Kalender’e geçildi.' };
      }
      if (hasFlag(state, 'clock_tower_wound')) {
        return { status: 'available', guidanceText: 'Rampa çözüldü; vapura bin!' };
      }
      return { status: 'needsItem', guidanceText: 'Önce Saat Kulesi’ni kurmalısın.' };

    case 'c2_captain_logbook':
      if (hasFlag(state, 'logbook_read')) {
        return { status: 'completed', guidanceText: 'Seyir defteri okundu.' };
      }
      return { status: 'available', guidanceText: 'Kaptan Rıfat’ın notlarını oku.' };
    case 'c2_tool_locker':
      if (hasFlag(state, 'valve_wheel_taken')) {
        return { status: 'completed', guidanceText: 'Vana çarkı alındı.' };
      }
      if (era === 'present') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da paslı; 1987’de açık.',
        };
      }
      return {
        status: 'available',
        guidanceText: 'Pirinç vana çarkını alabilirsin.',
      };
    case 'c2_boiler_valve':
      if (hasFlag(state, 'boiler_valve_opened_past')) {
        return { status: 'completed', guidanceText: 'Buhar hattı açık.' };
      }
      if (era === 'present') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da donmuş; 1987’de aç.',
        };
      }
      if (hasItem(state, 'brass_valve_wheel')) {
        return {
          status: 'available',
          guidanceText: 'Vana çarkını tak ve buharı aç!',
        };
      }
      return { status: 'needsItem', guidanceText: 'Pirinç vana çarkı gerekiyor.' };
    case 'c2_compass_binnacle':
      if (hasFlag(state, 'compass_needle_taken')) {
        return { status: 'completed', guidanceText: 'Pusula iğnesi alındı.' };
      }
      if (era === 'past') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da çözülen pusulayı incele.',
        };
      }
      if (hasFlag(state, 'boiler_valve_opened_past')) {
        return {
          status: 'available',
          guidanceText: 'Buz eridi; pusula iğnesini al!',
        };
      }
      return {
        status: 'needsItem',
        guidanceText: 'Önce 1987’de kazan buharını aç.',
      };
    case 'c2_bridge_telegraph':
      if (hasFlag(state, 'chapter_2_completed')) {
        return { status: 'completed', guidanceText: 'Fener Adası rotası verildi.' };
      }
      if (era === 'past') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da rotayı ver.',
        };
      }
      if (
        hasFlag(state, 'boiler_valve_opened_past') &&
        hasItem(state, 'compass_needle')
      ) {
        if (!hasFlag(state, 'logbook_read')) {
          return {
            status: 'needsItem',
            guidanceText: 'Önce kaptanın seyir defterini oku.',
          };
        }
        return { status: 'available', guidanceText: 'Kaptanın yazdığı emri ver.' };
      }
      return {
        status: 'needsItem',
        guidanceText: 'Buhar ve pusula iğnesi gerekiyor.',
      };
    case 'c2_porthole_view':
      return {
        status: 'available',
        guidanceText: 'Boğaz ve Haydarpaşa manzarasına bak.',
      };

    case 'c3_grandfather_lantern':
      if (hasFlag(state, 'grandfather_spoken')) {
        return { status: 'completed', guidanceText: 'Dede Rıfat’la konuşuldu.' };
      }
      if (era === 'past') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da dedenle konuş.',
        };
      }
      return { status: 'available', guidanceText: 'Taş rıhtımdaki dedenle konuş.' };
    case 'c3_paper_boat':
      if (hasFlag(state, 'paper_boat_found')) {
        return { status: 'completed', guidanceText: 'Cep saati sarkacı alındı.' };
      }
      if (era === 'present') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '1987’de taş basamaklarda belirir.',
        };
      }
      return {
        status: 'available',
        guidanceText: 'Kağıt vapurun içindeki sarkacı al.',
      };
    case 'c3_lighthouse_lens':
      if (hasFlag(state, 'lighthouse_prism_placed')) {
        return {
          status: 'completed',
          guidanceText: 'Altın ışık huzmesi hizalandı.',
        };
      }
      if (era === 'present') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '1987’de fener odasına merceği tak.',
        };
      }
      if (hasItem(state, 'lantern_prism')) {
        return {
          status: 'available',
          guidanceText: 'Pirinç Fener Camı’nı yerleştir!',
        };
      }
      return {
        status: 'needsItem',
        guidanceText: '00:00’da dedenden fener camını al.',
      };
    case 'c3_chronometer_altar':
      if (hasFlag(state, 'chapter_3_completed')) {
        return {
          status: 'completed',
          guidanceText: 'Son karar verildi (tekrar açılabilir).',
        };
      }
      if (era === 'past') {
        return {
          status: 'switchEraSuggested',
          guidanceText: '00:00’da Zaman Çarkı belirir.',
        };
      }
      if (
        hasFlag(state, 'chronometer_unlocked') ||
        (hasFlag(state, 'lighthouse_prism_placed') &&
          hasItem(state, 'pendulum_weight'))
      ) {
        return { status: 'available', guidanceText: 'Zaman Çarkı’nı çalıştır!' };
      }
      return {
        status: 'needsItem',
        guidanceText: 'Fener ışığı ve saat sarkacı gerekiyor.',
      };
    case 'c3_mooring_bollard':
      return {
        status: 'available',
        guidanceText: 'Eski demir palamar babasını incele.',
      };
  }
}

export function accessibleInteractables(
  state: GameState
): AccessibleInteractableRow[] {
  return getInteractablesForChapter(state.currentChapter).map((meta) => {
    const { status, guidanceText } = evaluateInteractableStatus(meta.id, state);
    return {
      id: meta.id,
      metadata: meta,
      status,
      badgeText: getActionBadgeText(status),
      guidanceText,
    };
  });
}
