import type {
  ChapterID,
  ChapterMetadata,
  EndingID,
  EndingMetadata,
  InteractableID,
  InteractableMetadata,
  ItemID,
  ItemMetadata,
  JournalEntry,
  OnboardingPage,
} from './models.ts';

export const ONBOARDING_PAGES: OnboardingPage[] = [
  {
    id: 0,
    eyebrow: 'GECE YARISI • 00:00',
    title: 'Zaman Kadıköy’de Durdu',
    body: 'Karaköy’den gece yarısı kalkan son vapur Kadıköy’e yanaştı. Makinist Defne saatine baktı. Hâlâ 00:00. Martılar havada asılıydı. Çay bardağının üstünde ince bir buhar kıvrımı bile donmuştu.',
    icon: 'time-outline',
  },
  {
    id: 1,
    eyebrow: 'SİSİN İÇİNDEKİ FENER',
    title: 'Dedemin Pirinç Feneri',
    body: 'Rıhtımda bir fener iki kısa, bir uzun yanıp söndü. Defne bu işareti çocukluğundan tanıyordu. Feneri tutan, yıllar önce kaybettiği dedesi Kaptan Rıfat’tı. Boş gişeyi gösteriyordu.',
    icon: 'flame-outline',
  },
  {
    id: 2,
    eyebrow: 'İKİ ZAMAN, TEK SEFER',
    title: 'Bileti Kaydır, Geçmişi Değiştir',
    body: 'Dioramayı parmağınla çevir, nesnelere dokun ve eski vapur biletini kaydırarak 00:00 ile 1987 arasında geçiş yap. Geçmişte açtığın bir kilit, donmuş gecede yeni bir yol açar.',
    icon: 'ticket-outline',
  },
];

export const CHAPTERS: ChapterMetadata[] = [
  {
    id: 'kadikoy_pier',
    orderIndex: 1,
    romanNumeral: 'BÖLÜM I',
    title: 'Kadıköy İskelesi',
    subtitle: 'Donmuş Gece ve Eski Bilet',
    locationTag: 'Kadıköy Rıhtımı • 00:00 / 1987',
    synopsis:
      'Gece yarısı donan iskelede sinema panosundaki gizemli notu çöz, 1987’den kurma anahtarını bul ve M/V Kalender’in yolunu aç.',
    presentMoodLabel: '00:00 • Sisli Donmuş Rıhtım',
    pastMoodLabel: '1987 • Altın Yaz Akşamı',
  },
  {
    id: 'mv_kalender',
    orderIndex: 2,
    romanNumeral: 'BÖLÜM II',
    title: 'M/V Kalender',
    subtitle: 'Makine Dairesi ve Köprüüstü',
    locationTag: 'Boğaz Açıkları • 00:00 / 1987',
    synopsis:
      'Buharı donmuş kazan dairesini geçmişteki vanayla canlandır, buz tutan pusulayı çöz ve köprüüstünden Fener Adası rotasını ver.',
    presentMoodLabel: '00:00 • Sessiz Makine Dairesi',
    pastMoodLabel: '1987 • Sıcak Pirinç Kazan',
  },
  {
    id: 'kiz_kulesi_island',
    orderIndex: 3,
    romanNumeral: 'BÖLÜM III',
    title: 'Fener Adası',
    subtitle: 'Kız Kulesi ve Son Sefer',
    locationTag: 'Kız Kulesi Feneri • 00:00 / 1987',
    synopsis:
      'Dede Rıfat’ın şehri neden durdurduğunu öğren, fener merceğini iki zaman arasında hizala ve İstanbul’un kaderine karar ver.',
    presentMoodLabel: '00:00 • Yıldızlı Zaman Çarkı',
    pastMoodLabel: '1987 • Nostaljik Ada İskelesi',
  },
];

export const ITEMS: Record<ItemID, ItemMetadata> = {
  old_ferry_ticket: {
    id: 'old_ferry_ticket',
    name: 'Eski Vapur Bileti',
    shortName: 'Vapur Bileti',
    icon: 'ticket',
    description:
      '1987 tarihli, kenarları delikli Şehir Hatları bileti. Üzerinde ‘Kadıköy – Fener Adası • Son Sefer’ damgası var. İki zaman arasında kaymanı sağlar.',
    eraOrigin: 'Kadıköy Gişesi',
  },
  pier_winding_key: {
    id: 'pier_winding_key',
    name: 'İskele Kurma Anahtarı',
    shortName: 'Kurma Anahtarı',
    icon: 'key',
    description:
      'Ağır dökme pirinçten yapılmış saat kulesi kurma anahtarı. 1987’de henüz paslanmamış, pırıl pırıl duruyor.',
    eraOrigin: '1987 • İskele Feneri',
  },
  brass_valve_wheel: {
    id: 'brass_valve_wheel',
    name: 'Pirinç Vana Çarkı',
    shortName: 'Vana Çarkı',
    icon: 'cog',
    description:
      'M/V Kalender’in ana buhar hattına uyan sekiz kollu pirinç vana çarkı. Kaptan Rıfat’ın yedek takımından.',
    eraOrigin: '1987 • Alet Dolabı',
  },
  compass_needle: {
    id: 'compass_needle',
    name: 'Mıknatıslı Pusula İğnesi',
    shortName: 'Pusula İğnesi',
    icon: 'compass',
    description:
      'Buzun çözülmesiyle serbest kalan altın uçlu pusula iğnesi. Kuzey yerine doğrudan Kız Kulesi Feneri’ni gösteriyor.',
    eraOrigin: '00:00 • Çözülen Pusula',
  },
  lantern_prism: {
    id: 'lantern_prism',
    name: 'Pirinç Fener Camı',
    shortName: 'Fener Camı',
    icon: 'sunny',
    description:
      'Dede Rıfat’ın fenerinden çıkardığı kesme kristal mercek. İçinde yıllar öncesinin sıcak Boğaz ışığını saklıyor.',
    eraOrigin: '00:00 • Dede Rıfat',
  },
  pendulum_weight: {
    id: 'pendulum_weight',
    name: 'Cep Saati Sarkacı',
    shortName: 'Saat Sarkacı',
    icon: 'hourglass',
    description:
      'Defne’nin çocukken yaptığı kağıt vapurun içine dedesinin sakladığı pirinç ağırlık. Şehrin zaman çarkını harekete geçirebilir.',
    eraOrigin: '1987 • Kağıt Vapur',
  },
};

export const INTERACTABLES: InteractableMetadata[] = [
  // Chapter 1
  {
    id: 'c1_ticket_booth',
    chapter: 'kadikoy_pier',
    title: 'Bilet Gişesi',
    subtitle: 'Kadıköy ahşap gişesi',
    icon: 'ticket-outline',
    primaryEraNote: 'Her iki zaman',
  },
  {
    id: 'c1_cinema_board',
    chapter: 'kadikoy_pier',
    title: 'Sinema Panosu',
    subtitle: 'İskele önü ilan panosu',
    icon: 'film-outline',
    primaryEraNote: '00:00 ve 1987 ipucu',
  },
  {
    id: 'c1_lantern_post',
    chapter: 'kadikoy_pier',
    title: 'İskele Feneri',
    subtitle: 'Döküm rıhtım lambası',
    icon: 'bulb-outline',
    primaryEraNote: '1987’de aktif',
  },
  {
    id: 'c1_clock_tower',
    chapter: 'kadikoy_pier',
    title: 'Kadıköy Saat Kulesi',
    subtitle: '00:00’da durmuş kadran',
    icon: 'time-outline',
    primaryEraNote: '00:00’da kurulur',
  },
  {
    id: 'c1_grandfather_shadow',
    chapter: 'kadikoy_pier',
    title: 'Fenerli Gölge',
    subtitle: 'Rıhtım ucundaki siluet',
    icon: 'flame-outline',
    primaryEraNote: 'Her iki zaman',
  },
  {
    id: 'c1_ferry_gangway',
    chapter: 'kadikoy_pier',
    title: 'Vapur İskele Merdiveni',
    subtitle: 'M/V Kalender biniş rampası',
    icon: 'boat-outline',
    primaryEraNote: 'Saat kurulunca açılır',
  },

  // Chapter 2
  {
    id: 'c2_captain_logbook',
    chapter: 'mv_kalender',
    title: 'Kaptan Seyir Defteri',
    subtitle: 'Köprüüstü meşe masası',
    icon: 'book-outline',
    primaryEraNote: 'Her iki zaman',
  },
  {
    id: 'c2_tool_locker',
    chapter: 'mv_kalender',
    title: 'Makinist Alet Dolabı',
    subtitle: 'Çelik takım dolabı',
    icon: 'construct-outline',
    primaryEraNote: '1987’de kilitsiz',
  },
  {
    id: 'c2_boiler_valve',
    chapter: 'mv_kalender',
    title: 'Kazan Buhar Vanası',
    subtitle: 'Ana basınç hattı',
    icon: 'speedometer-outline',
    primaryEraNote: '1987’de açılır',
  },
  {
    id: 'c2_compass_binnacle',
    chapter: 'mv_kalender',
    title: 'Pirinç Pusula Kutusu',
    subtitle: 'Buz tutmuş yön dolabı',
    icon: 'compass-outline',
    primaryEraNote: '00:00’da buharla çözülür',
  },
  {
    id: 'c2_bridge_telegraph',
    chapter: 'mv_kalender',
    title: 'Köprüüstü Telgrafı',
    subtitle: 'İleri / Tornistan kolu',
    icon: 'options-outline',
    primaryEraNote: '00:00’da rota verilir',
  },
  {
    id: 'c2_porthole_view',
    chapter: 'mv_kalender',
    title: 'Haydarpaşa Lombozu',
    subtitle: 'Boğaz’a bakan yuvarlak cam',
    icon: 'ellipse-outline',
    primaryEraNote: 'Manzara ve anı',
  },

  // Chapter 3
  {
    id: 'c3_grandfather_lantern',
    chapter: 'kiz_kulesi_island',
    title: 'Dede Rıfat ve Feneri',
    subtitle: 'Taş rıhtımın ucundaki kaptan',
    icon: 'person-outline',
    primaryEraNote: '00:00’da konuş',
  },
  {
    id: 'c3_paper_boat',
    chapter: 'kiz_kulesi_island',
    title: 'Kağıt Vapur',
    subtitle: 'Taş basamaktaki çocukluk anısı',
    icon: 'paper-plane-outline',
    primaryEraNote: '1987’de bulunur',
  },
  {
    id: 'c3_lighthouse_lens',
    chapter: 'kiz_kulesi_island',
    title: 'Fener Kulesi Merceği',
    subtitle: 'Kız Kulesi ışık odası',
    icon: 'sunny-outline',
    primaryEraNote: '1987’de mercek takılır',
  },
  {
    id: 'c3_chronometer_altar',
    chapter: 'kiz_kulesi_island',
    title: 'Şehir Zaman Çarkı',
    subtitle: 'İstanbul’un duran mekanizması',
    icon: 'aperture-outline',
    primaryEraNote: '00:00’da son karar',
  },
  {
    id: 'c3_mooring_bollard',
    chapter: 'kiz_kulesi_island',
    title: 'Eski Palamar Babası',
    subtitle: 'Halatların bağlandığı demir baba',
    icon: 'link-outline',
    primaryEraNote: 'Anı izi',
  },
];

export const JOURNAL_ENTRIES: Record<string, JournalEntry> = {
  intro_midnight: {
    id: 'intro_midnight',
    chapter: 'kadikoy_pier',
    timestampLabel: '00:00 • Kadıköy',
    title: 'Donmuş İskele',
    body: 'Kadıköy İskelesi’ne adım attığım an tüm şehir nefessiz kaldı. Martılar gökte asılı, dalgalar koyu yeşil bir cama dönüştü. Sislerin arasında rahmetli dedem Kaptan Rıfat’ın pirinç fenerini gördüm.',
  },
  ticket_found: {
    id: 'ticket_found',
    chapter: 'kadikoy_pier',
    timestampLabel: '00:00 • Gişe',
    title: '1987 Tarihli Vapur Bileti',
    body: 'Gişede dedemin bana bıraktığı bileti buldum. ‘Kadıköy – Fener Adası • 1987’. Tarihi parmağımla silmeye çalışınca arkamda bir kalabalığın ayak seslerini duydum.',
  },
  cinema_note: {
    id: 'cinema_note',
    chapter: 'kadikoy_pier',
    timestampLabel: '00:00 • Sinema Panosu',
    title: 'Kendi El Yazım',
    body: 'Sinema ilan panosunun camına, benim el yazımla kazınmış bir cümle bırakılmış: ‘Bu gece vapuru geri döndürme.’ Bunu ne zaman yazdım? Neden kendime böyle bir uyarı bıraktım?',
  },
  cinema_1987: {
    id: 'cinema_1987',
    chapter: 'kadikoy_pier',
    timestampLabel: '1987 • Sinema Panosu',
    title: 'Son Sefer 23:45',
    body: '1987’de pano sapasağlam. Afişin altında iskele saatçisinin küçük bir notu var: ‘Saat kulesinin pirinç kurma anahtarı gece bekçisinin iskele feneri kutusundadır.’',
  },
  clock_wound: {
    id: 'clock_wound',
    chapter: 'kadikoy_pier',
    timestampLabel: '00:00 • Saat Kulesi',
    title: 'İlk Çan Sesi',
    body: '1987’den getirdiğim anahtar 00:00’daki donmuş kuleye tam oturdu. Tek bir boğuk çan sesi Boğaz’a yayıldı ve M/V Kalender’in buz tutmuş iskele merdiveni çözüldü.',
  },
  logbook_clue: {
    id: 'logbook_clue',
    chapter: 'mv_kalender',
    timestampLabel: '00:00 • Köprüüstü',
    title: 'Kaptan Rıfat’ın Defteri',
    body: 'Dedemin defterinde şu satırın altı çizilmiş: ‘Yedek çark dolapta. 1987’de vanayı aç. Pusulanın buzu çözülünce İleri Yarım emriyle sığlıkları geç.’',
  },
  boiler_thawed: {
    id: 'boiler_thawed',
    chapter: 'mv_kalender',
    timestampLabel: '1987 → 00:00 • Makine Dairesi',
    title: 'Zamanı Aşan Buhar',
    body: '1987’de alet dolabından aldığım vana çarkıyla kazanı açtım. Gece yarısına döndüğümde donmuş borular altın bir buharla uğulduyordu; köprüüstündeki pusulanın buzu eridi.',
  },
  ferry_departed: {
    id: 'ferry_departed',
    chapter: 'mv_kalender',
    timestampLabel: '00:00 • Boğaz',
    title: 'Kız Kulesi Rotası',
    body: 'Pusula iğnesi kuzeye değil, doğrudan Fener Adası’na döndü. Telgraf kolunu ‘İleri Yarım’a çektiğimde M/V Kalender’in sarı bacasından duman yükseldi ve sisin kalbine doğru süzüldük.',
  },
  grandfather_truth: {
    id: 'grandfather_truth',
    chapter: 'kiz_kulesi_island',
    timestampLabel: '00:00 • Fener Adası',
    title: 'Durdurulan Şehir',
    body: 'Dedem gerçeği anlattı: Bana çocukken söz verdiği son Boğaz seferini tamamlayamadan aramızdan ayrılmıştı. Bu gece İstanbul’un tüm saatlerini yalnızca benimle o son iskeleye varabilmek için durdurmuştu.',
  },
  lighthouse_aligned: {
    id: 'lighthouse_aligned',
    chapter: 'kiz_kulesi_island',
    timestampLabel: '1987 → 00:00 • Fener Kulesi',
    title: 'İki Zamanın Işığı',
    body: '1987’deki fener kulesine dedemin pirinç camını yerleştirdiğimde, altın huzme yılları delip gece yarısındaki Zaman Çarkı’nı aydınlattı. Şimdi son karar benim ellerimde.',
  },
  ending_past: {
    id: 'ending_past',
    chapter: 'kiz_kulesi_island',
    timestampLabel: '1987 • Sonsuz Akşam',
    title: 'Son: Geçmişin Feneri',
    body: 'Zaman çarkını geriye çevirdim. Gece yarısının soğuğu silindi; 1987’nin sıcak yaz akşamında dedemle birlikte bitmeyen bir Boğaz seferine çıktık.',
  },
  ending_dawn: {
    id: 'ending_dawn',
    chapter: 'kiz_kulesi_island',
    timestampLabel: '00:01 • Şafak',
    title: 'Son: Şafak Düdüğü',
    body: 'Sinema panosundaki kendi el yazıma kulak verdim ve vapuru geri döndürmedim. Dedem gülümseyerek ışığa karıştı; İstanbul’un saatleri 00:01’e vururken Boğaz’a taze bir şafak doğdu.',
  },
};

export const ENDINGS: Record<EndingID, EndingMetadata> = {
  return_to_past: {
    id: 'return_to_past',
    choiceTitle: 'Geçmişe Dön — 1987’de Kal',
    choiceSubtitle:
      'Zaman çarkını geriye çevir ve dedenle sonsuz yaz akşamında kal.',
    epilogueTitle: 'Geçmişin Feneri',
    epilogueSubtitle: '1987 • Bitmeyen Boğaz Seferi',
    paragraphs: [
      'Defne pirinç sarkaç kolunu saat yönünün tersine çevirdi. Şehir Zaman Çarkı derinden inledi; 00:00’ın buz mavisi sisi bir anda amber rengi bir yaz akşamına eridi.',
      'Sinema panosundaki uyarı aklından geçse de, yıllardır özlediği sıcak ses rıhtımdan ona sesleniyordu: ‘Hadi Defne, halatı topla, son sefer şimdi başlıyor.’',
      'M/V Kalender’in güvertesinde taze çay kokusu, uzaktan gelen martı çığlıkları ve pirinç fenerin hiç sönmeyen ışığı vardı. İstanbul’un saatleri o gece hiç 00:01’e ulaşmadı — ama Defne ile Dede Rıfat, Boğaz’ın en güzel akşamında sonsuza dek yan yana kaldı.',
    ],
    closingQuote:
      '“Bazı seferler limana varmak için değil, bir elin sıcaklığını bırakmamak içindir.”',
    icon: 'refresh-circle',
  },
  awaken_to_dawn: {
    id: 'awaken_to_dawn',
    choiceTitle: 'Şafağa Uyan — Vapuru Geri Döndürme',
    choiceSubtitle:
      'Kendi el yazındaki notu dinle, zamanı serbest bırak ve yeni güne yol al.',
    epilogueTitle: 'Şafak Düdüğü',
    epilogueSubtitle: '00:01 • Kadıköy’de Yeni Sabah',
    paragraphs: [
      'Defne elini çarkın üzerine koydu ve Kadıköy’deki sinema panosunda gördüğü kendi el yazısını hatırladı: ‘Bu gece vapuru geri döndürme.’ Sarkaç ağırlığını ileriye bıraktı.',
      'Kaptan Rıfat başını hafifçe eğip gururla gülümsedi: ‘Artık makine dairesi de, dümen de senin Defne. Söz verdiğim seferi tamamladık.’ Pirinç fenerinin ışığı ince altın kıvılcımlara bölünüp Boğaz rüzgarına karıştı.',
      'Aynı anda İstanbul’un dört bir yanındaki saat kuleleri 00:01’i vurdu. Havada asılı martılar kanat çırptı, donmuş sular yeniden dalgalandı. Doğu ufkundan Kadıköy’e pembe-altın bir şafak süzülürken, M/V Kalender’in düdüğü yeni günü selamladı.',
    ],
    closingQuote:
      '“Gitmesine izin verdiğin her anı, ertesi sabahın pusulasına dönüşür.”',
    icon: 'sunny',
  },
};

export function getChapterMetadata(id: ChapterID): ChapterMetadata {
  return CHAPTERS.find((c) => c.id === id) ?? CHAPTERS[0];
}

export function getInteractablesForChapter(
  chapter: ChapterID
): InteractableMetadata[] {
  return INTERACTABLES.filter((i) => i.chapter === chapter);
}
