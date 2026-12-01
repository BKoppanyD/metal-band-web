import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext(null);
const STORAGE_KEY = 'ashen_veil_lang';

const TRANSLATIONS = {
  hu: {
    nav: {
      concerts: 'Koncertek',
      discography: 'Diszkográfia',
      merch: 'Merch',
      gallery: 'Galéria',
      poll: 'Szavazás',
      about: 'Zenekar',
      booking: 'Booking',
      epk: 'EPK',
      admin: 'Admin',
      openMenu: 'Menü megnyitása'
    },
    hero: {
      newPrefix: 'ÚJ',
      subtitle:
        'Modern metal / post-hardcore Budapest szívéből. Mélyre hangolt riffek, atmoszférikus szinti-tájképek és kompromisszummentes élő energia.',
      tourDates: 'Koncertdátumok',
      audioPlayer: 'Audio Player',
      statLatest: 'LEGÚJABB KIADVÁNY',
      statGenre: 'STÍLUS',
      statGenreVal: 'Modern Metal / Metalcore',
      statBooking: 'BOOKING',
      statBookingVal: '2026 / 2027 Nyitva',
      openPlayerTitle: 'Audio Player megnyitása'
    },
    countdown: {
      defaultTitle: 'KÖVETKEZŐ MEGJELENÉS',
      defaultCta: 'Részletek',
      outNow: 'ELÉRHETŐ MOST!',
      days: 'NAP',
      hours: 'ÓRA',
      minutes: 'PERC',
      seconds: 'MP'
    },
    concerts: {
      eyebrow: 'LIVE / TOUR DATES',
      title: 'Közelgő Koncertek',
      description:
        'Találkozzunk az első sorban. A dátumok és jegystátuszok valós időben frissülnek az adatbázisból.',
      loading: 'Koncertek betöltése...',
      error: 'Nem sikerült betölteni a koncertdátumokat.',
      empty: 'Jelenleg nincs meghirdetett koncertdátum. Hamarosan érkeznek az új állomások!',
      soldOut: 'SOLD OUT',
      cancelled: 'ELMARAD',
      tickets: 'Jegyek',
      doorTickets: 'HELYSZÍNI JEGY'
    },
    discography: {
      eyebrow: 'DISZKOGRÁFIA & LYRICS VAULT',
      title: 'Zene és Megjelenések',
      description:
        'Hallgasd meg a kiadványokat Spotify-on vagy YouTube-on, vagy nyisd meg a Lyrics Vault nézetet a teljes dalszövegekért, kreditekért és közvetlen hanghullám-lejátszásért.',
      loading: 'Megjelenések betöltése...',
      error: 'Nem sikerült betölteni a diszkográfiát.',
      play: 'Lejátszás',
      tracksUnit: 'dal',
      selectedRelease: 'KIJELÖLT KIADVÁNY',
      lyricsBtn: 'Dalszövegek & Dalok',
      noEmbed: 'Ehhez a kiadványhoz még nincs beágyazott Spotify/YouTube link megadva.'
    },
    vault: {
      close: 'Ablak bezárása',
      tracksCount: 'rögzített dal',
      loadingTracks: 'Dalok betöltése...',
      errorTracks: 'Nem sikerült betölteni a kiadvány dalait.',
      emptyTracks: 'Ehhez a kiadványhoz még nem töltöttek fel dalokat az admin felületen.',
      loading: 'Betöltés...',
      selectPrompt: 'Válassz ki egy dalt a bal oldali listából a dalszöveg és a produkciós részletek megtekintéséhez.',
      pause: 'Szünet',
      playInPlayer: 'Lejátszás a Playerben',
      demoPreview: 'Demo Előnézet',
      tuning: 'Hangolás',
      audioReady: 'MP3 / Hangfájl elérhető',
      synthPreview: 'Szinti előnézet mód',
      creditsLabel: 'KREDITEK & PRODUKCIÓ',
      storyLabel: 'A DAL HÁTTÉRSZTORIJA',
      lyricsLabel: 'DALSZÖVEG',
      copy: 'Másolás',
      copied: 'Másolva!',
      noLyrics: 'Ehhez a dalhoz még nem lett feltöltve dalszöveg.'
    },
    merch: {
      eyebrow: 'OFFICIAL MERCH',
      title: 'Merch & Kiadványok',
      description:
        'Hivatalos pólók, pulóverek és fizikai kiadványok. A kiválasztott termékre kattintva közvetlenül a partner webshopunk oldalán tudod megvásárolni.',
      loading: 'Merch kínálat betöltése...',
      error: 'Nem sikerült betölteni a merch kínálatot.',
      empty: 'Ebben a kategóriában jelenleg nincs megjelenített termék.',
      filters: { all: 'Összes', tshirt: 'Pólók', hoodie: 'Pulóverek', music: 'Zene / CD', accessory: 'Kiegészítők' },
      badges: { tshirt: 'Póló', hoodie: 'Pulóver', music: 'Kiadvány', accessory: 'Kiegészítő' },
      ribbonSoldOut: 'ELFOGYOTT',
      ribbonLimited: 'LIMITÁLT',
      availSoldOut: 'Jelenleg elfogyott',
      availLimited: 'Limitált darabszám',
      availOk: 'Elérhető a webshopban',
      soldOutBtn: 'Elfogyott',
      buyBtn: 'Megvásárlás'
    },
    gallery: {
      eyebrow: 'LIVE & STUDIO ARCHIVE',
      title: 'Fotógaléria',
      description:
        'Pillanatképek a koncertekről, a stúdiómunkáról és a kulisszák mögül. Kattints bármelyik fotóra a teljes képernyős, billentyűzettel lapozható megtekintéshez.',
      loading: 'Galéria betöltése...',
      error: 'Nem sikerült betölteni a fotógalériát.',
      empty: 'Ebben a kategóriában még nincs feltöltött fotó.',
      filters: { all: 'Összes', Live: 'Live / Koncert', Studio: 'Stúdió', Backstage: 'Backstage' },
      prev: 'Előző kép',
      next: 'Következő kép',
      close: 'Bezárás'
    },
    poll: {
      eyebrow: 'FAN POLL • LIVE SETLIST',
      title: 'Setlist Szavazás',
      description:
        'Döntsd el te is, melyik dal szólaljon meg biztosan a következő élő koncertünkön! Az állás valós időben frissül az adatbázisból.',
      loading: 'Szavazás betöltése...',
      error: 'Nem sikerült betölteni a setlist szavazást.',
      empty: 'Jelenleg nincs aktív szavazási opció. Nézz vissza hamarosan!',
      totalVotes: 'szavazat',
      votesShort: 'voks',
      yourVote: 'Te szavazatod',
      voteBtn: 'Szavazok',
      voteSuccess: 'Szavazatod sikeresen rögzítve!',
      alreadyVoted: 'Erről az eszközről már szavaztál ebben a körben.',
      voteError: 'Nem sikerült rögzíteni a szavazatot.',
      footerNote: 'Köszönjük a szavazatodat! Egy eszközről fordulónként egyszer lehet szavazni.'
    },
    about: {
      eyebrow: 'A ZENEKAR',
      title: 'Rólunk',
      description:
        'Az ASHEN VEIL 2023-ban alakult azzal a céllal, hogy a modern metalcore súlyát és a post-hardcore érzelmi világát ötvözze letisztult, filmszerű hangzással. A stúdiómunka mellett minden élő fellépésünk teljes körű szinkronizált vizuállal és pontos, feszes megszólalással épül fel.'
    },
    newsletter: {
      eyebrow: 'VIP DROP-ÉRTESÍTŐ',
      title: 'Értesülj elsőként az új dalokról és limitált merchről',
      description:
        'Nincs spam — csak premier linkek, elővételes koncertjegyek és exkluzív limitált merch dropok, közvetlenül a zenekartól.',
      placeholder: 'Add meg az e-mail címed...',
      submit: 'Feliratkozás',
      submitting: 'Küldés...',
      success: 'Sikeresen feliratkoztál a VIP Drop-értesítőre!',
      duplicate: 'Ez az e-mail cím már fel van iratkozva a VIP listára.',
      error: 'Nem sikerült a feliratkozás. Próbáld újra később.'
    },
    contact: {
      eyebrow: 'KAPCSOLAT & BOOKING',
      title: 'Írj nekünk',
      description:
        'Koncertszervezés, fesztiválmegkeresés, sajtó vagy rajongói üzenet? Küldd el közvetlenül az alábbi űrlapon — az üzeneted azonnal bekerül a menedzsment rendszerébe.',
      bookingTitle: 'Booking & Menedzsment',
      bookingDesc: 'Klubkoncertek, turnék és fesztiválok egyeztetése, technikai rider és stageplot kérése.',
      pressTitle: 'Sajtó & Együttműködés',
      pressDesc: 'Interjúk, lemezkritikák, promóciós csomagok (EPK) és merchandise megkeresések.',
      nameLabel: 'Név *',
      namePlaceholder: 'Pl. Kovács Márton',
      emailLabel: 'E-mail cím *',
      emailPlaceholder: 'nev@pelda.hu',
      categoryLabel: 'Kategória',
      categories: {
        booking: 'Booking / Koncertszervezés',
        press: 'Sajtó / Interjú',
        fan: 'Rajongói üzenet',
        other: 'Egyéb'
      },
      subjectLabel: 'Tárgy *',
      subjectPlaceholder: 'Pl. Őszi klubkoncert megkeresés',
      messageLabel: 'Üzenet *',
      messagePlaceholder: 'Írd le a részleteket (dátum, helyszín, elképzelés)...',
      minLengthError: 'Az üzenet legalább 10 karakter hosszú legyen.',
      success: 'Üzenetedet sikeresen megkaptuk! Hamarosan válaszolunk.',
      error: 'Nem sikerült elküldeni az üzenetet. Próbáld újra később.',
      submit: 'Üzenet küldése',
      submitting: 'Küldés folyamatban...'
    },
    footer: {
      rights: 'Minden jog fenntartva.',
      about: 'Rólunk',
      epk: 'EPK (Szervezőknek)',
      admin: 'Admin belépés'
    },
    epk: {
      home: 'Főoldal',
      bookingBtn: 'Booking kapcsolat',
      eyebrow: 'SZERVEZŐKNEK • FESZTIVÁLOKNAK • SAJTÓNAK',
      statListeners: 'HAVI HALLGATÓ (SPOTIFY)',
      statStreams: 'ÖSSZES STREAM',
      statShows: 'LEJÁTSZOTT KONCERTEK',
      loading: 'EPK anyagok betöltése...',
      shortBioTitle: 'Rövid Biográfia (Plakát / Esemény)',
      longBioTitle: 'Részletes Biográfia (Sajtó / Fesztivál)',
      copy: 'Másolás',
      copied: 'Másolva!',
      downloadsEyebrow: 'DOWNLOADS',
      downloadsTitle: 'Letölthető Rider, Logók és Sajtóanyagok',
      downloadsDesc:
        'Minden technikai dokumentum, nagyfelbontású vektor/PNG logó és sajtófotó egy helyen, közvetlen letöltéssel.',
      emptyAssets:
        'Még nincs feltöltött EPK letölthető fájl. Az Admin panel EPK fülén tudsz feltölteni PDF Ridert, Stageplotot, logókat és sajtófotókat.',
      downloadBtn: 'Letöltés',
      latestRelease: 'Legújabb kiadvány',
      bookingTitle: 'Booking & Koncertszervezés',
      bookingDesc: 'Dátumegyeztetés, klub- és fesztiválfellépések, gázsi és produkciós feltételek.',
      pressTitle: 'Sajtó & Média',
      pressDesc: 'Interjúkérések, lemezkritikák, fotóakkreditáció és promóciós együttműködések.',
      assetTypes: {
        rider: 'Technikai Rider',
        stageplot: 'Stageplot',
        logo: 'Hivatalos Logó',
        photo: 'Sajtófotó',
        other: 'Egyéb anyag'
      }
    }
  },
  en: {
    nav: {
      concerts: 'Tour',
      discography: 'Music',
      merch: 'Merch',
      gallery: 'Gallery',
      poll: 'Poll',
      about: 'Band',
      booking: 'Booking',
      epk: 'EPK',
      admin: 'Admin',
      openMenu: 'Toggle menu'
    },
    hero: {
      newPrefix: 'NEW',
      subtitle:
        'Modern metal / post-hardcore from Budapest. Low-tuned riffs, atmospheric synth landscapes, and uncompromising live energy.',
      tourDates: 'Tour Dates',
      audioPlayer: 'Audio Player',
      statLatest: 'LATEST RELEASE',
      statGenre: 'GENRE',
      statGenreVal: 'Modern Metal / Metalcore',
      statBooking: 'BOOKING',
      statBookingVal: '2026 / 2027 Open',
      openPlayerTitle: 'Open Audio Player'
    },
    countdown: {
      defaultTitle: 'NEXT RELEASE',
      defaultCta: 'Details',
      outNow: 'OUT NOW!',
      days: 'DAYS',
      hours: 'HRS',
      minutes: 'MIN',
      seconds: 'SEC'
    },
    concerts: {
      eyebrow: 'LIVE / TOUR DATES',
      title: 'Upcoming Shows',
      description:
        'See you in the front row. Dates and ticket statuses are updated live from our database.',
      loading: 'Loading tour dates...',
      error: 'Failed to load tour dates.',
      empty: 'No upcoming shows announced right now. New dates coming soon!',
      soldOut: 'SOLD OUT',
      cancelled: 'CANCELLED',
      tickets: 'Tickets',
      doorTickets: 'AT THE DOOR'
    },
    discography: {
      eyebrow: 'DISCOGRAPHY & LYRICS VAULT',
      title: 'Music & Releases',
      description:
        'Stream our releases on Spotify or YouTube, or open the Lyrics Vault for full lyrics, production credits, and direct waveform playback.',
      loading: 'Loading releases...',
      error: 'Failed to load discography.',
      play: 'Play',
      tracksUnit: 'tracks',
      selectedRelease: 'SELECTED RELEASE',
      lyricsBtn: 'Lyrics & Tracks',
      noEmbed: 'No Spotify or YouTube embed link has been added to this release yet.'
    },
    vault: {
      close: 'Close modal',
      tracksCount: 'tracks',
      loadingTracks: 'Loading tracks...',
      errorTracks: 'Failed to load tracks for this release.',
      emptyTracks: 'No tracks have been added to this release yet.',
      loading: 'Loading...',
      selectPrompt: 'Select a track on the left to view lyrics and production details.',
      pause: 'Pause',
      playInPlayer: 'Play in Player',
      demoPreview: 'Demo Preview',
      tuning: 'Tuning',
      audioReady: 'MP3 / Audio available',
      synthPreview: 'Synth preview mode',
      creditsLabel: 'CREDITS & PRODUCTION',
      storyLabel: 'BEHIND THE TRACK',
      lyricsLabel: 'LYRICS',
      copy: 'Copy',
      copied: 'Copied!',
      noLyrics: 'No lyrics have been uploaded for this track yet.'
    },
    merch: {
      eyebrow: 'OFFICIAL MERCH',
      title: 'Merch & Physicals',
      description:
        'Official tees, heavy hoodies, and physical editions. Click any item to purchase directly from our partner store.',
      loading: 'Loading merch catalog...',
      error: 'Failed to load merch items.',
      empty: 'No items currently listed in this category.',
      filters: { all: 'All', tshirt: 'Tees', hoodie: 'Hoodies', music: 'Music / CD', accessory: 'Accessories' },
      badges: { tshirt: 'Tee', hoodie: 'Hoodie', music: 'Physical', accessory: 'Accessory' },
      ribbonSoldOut: 'SOLD OUT',
      ribbonLimited: 'LIMITED',
      availSoldOut: 'Currently sold out',
      availLimited: 'Limited edition',
      availOk: 'Available in store',
      soldOutBtn: 'Sold Out',
      buyBtn: 'Buy Now'
    },
    gallery: {
      eyebrow: 'LIVE & STUDIO ARCHIVE',
      title: 'Photo Gallery',
      description:
        'Moments from the stage, the studio, and behind the scenes. Click any photo for full-screen keyboard-navigable lightbox view.',
      loading: 'Loading gallery...',
      error: 'Failed to load photo gallery.',
      empty: 'No photos uploaded in this category yet.',
      filters: { all: 'All', Live: 'Live Shows', Studio: 'Studio', Backstage: 'Backstage' },
      prev: 'Previous photo',
      next: 'Next photo',
      close: 'Close'
    },
    poll: {
      eyebrow: 'FAN POLL • LIVE SETLIST',
      title: 'Setlist Vote',
      description:
        'Help decide which track makes our next live setlist! Results update in real time from the database.',
      loading: 'Loading poll...',
      error: 'Failed to load setlist poll.',
      empty: 'No active poll options right now. Check back soon!',
      totalVotes: 'votes',
      votesShort: 'votes',
      yourVote: 'Your vote',
      voteBtn: 'Vote',
      voteSuccess: 'Your vote has been recorded!',
      alreadyVoted: 'You have already voted from this device in this round.',
      voteError: 'Failed to submit your vote.',
      footerNote: 'Thanks for voting! One vote per device is allowed per round.'
    },
    about: {
      eyebrow: 'THE BAND',
      title: 'About Us',
      description:
        'Formed in 2023, ASHEN VEIL combines the crushing weight of modern metalcore with the emotional depth of post-hardcore and cinematic production. Every live set runs with tightly synchronized visuals and an automated in-ear production rig.'
    },
    newsletter: {
      eyebrow: 'VIP DROP ALERTS',
      title: 'Be the first to know about new music & limited merch',
      description:
        'No spam — only premiere links, early ticket access, and exclusive limited merch drops straight from the band.',
      placeholder: 'Enter your email address...',
      submit: 'Subscribe',
      submitting: 'Sending...',
      success: 'You are subscribed to VIP Drop Alerts!',
      duplicate: 'This email address is already on the VIP list.',
      error: 'Subscription failed. Please try again later.'
    },
    contact: {
      eyebrow: 'CONTACT & BOOKING',
      title: 'Get in Touch',
      description:
        'Booking, festival inquiries, press requests, or fan messages? Send it directly below — your message goes straight to our management inbox.',
      bookingTitle: 'Booking & Management',
      bookingDesc: 'Club shows, tours, festival bookings, technical rider, and stageplot requests.',
      pressTitle: 'Press & Collaborations',
      pressDesc: 'Interviews, album reviews, press kits (EPK), and merchandise inquiries.',
      nameLabel: 'Name *',
      namePlaceholder: 'e.g. Alex Carter',
      emailLabel: 'Email address *',
      emailPlaceholder: 'you@example.com',
      categoryLabel: 'Category',
      categories: {
        booking: 'Booking / Live Shows',
        press: 'Press / Interview',
        fan: 'Fan Message',
        other: 'Other'
      },
      subjectLabel: 'Subject *',
      subjectPlaceholder: 'e.g. Autumn Club Show Inquiry',
      messageLabel: 'Message *',
      messagePlaceholder: 'Share the details (date, venue, idea)...',
      minLengthError: 'Message must be at least 10 characters long.',
      success: 'Message received! We will get back to you shortly.',
      error: 'Failed to send your message. Please try again later.',
      submit: 'Send Message',
      submitting: 'Sending...'
    },
    footer: {
      rights: 'All rights reserved.',
      about: 'About',
      epk: 'EPK (Promoters)',
      admin: 'Admin Login'
    },
    epk: {
      home: 'Home',
      bookingBtn: 'Booking Contact',
      eyebrow: 'FOR PROMOTERS • FESTIVALS • PRESS',
      statListeners: 'MONTHLY LISTENERS (SPOTIFY)',
      statStreams: 'TOTAL STREAMS',
      statShows: 'SHOWS PLAYED',
      loading: 'Loading EPK assets...',
      shortBioTitle: 'Short Bio (Posters / Events)',
      longBioTitle: 'Full Biography (Press / Festivals)',
      copy: 'Copy',
      copied: 'Copied!',
      downloadsEyebrow: 'DOWNLOADS',
      downloadsTitle: 'Technical Rider, Logos & Press Assets',
      downloadsDesc:
        'All technical documents, high-resolution vector/PNG logos, and press photos in one place with direct downloads.',
      emptyAssets:
        'No downloadable EPK files uploaded yet. Upload PDF riders, stageplots, logos, and press photos in the Admin EPK tab.',
      downloadBtn: 'Download',
      latestRelease: 'Latest Release',
      bookingTitle: 'Booking & Live Shows',
      bookingDesc: 'Date availability, club and festival bookings, fees, and production specs.',
      pressTitle: 'Press & Media',
      pressDesc: 'Interview requests, reviews, photo passes, and promotional partnerships.',
      assetTypes: {
        rider: 'Technical Rider',
        stageplot: 'Stageplot',
        logo: 'Official Logo',
        photo: 'Press Photo',
        other: 'Other Asset'
      }
    }
  }
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'hu';
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    setLangState(next === 'en' ? 'en' : 'hu');
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'hu' ? 'en' : 'hu'));
  }, []);

  const t = useCallback(
    (path) => {
      const resolve = (dict) =>
        path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), dict);
      const val = resolve(TRANSLATIONS[lang]);
      if (val !== undefined) return val;
      const fallback = resolve(TRANSLATIONS.hu);
      return fallback !== undefined ? fallback : path;
    },
    [lang]
  );

  const pick = useCallback(
    (obj, baseKey) => {
      if (!obj) return '';
      if (lang === 'en') {
        return obj[`${baseKey}_en`] || obj[`${baseKey}_hu`] || '';
      }
      return obj[`${baseKey}_hu`] || obj[`${baseKey}_en`] || '';
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t, pick }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage csak LanguageProvider-en belül használható.');
  }
  return context;
}