import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  ChevronsDown,
  Play,
  Settings,
  X,
} from 'lucide-react';
import type {
  AyahItem,
  BookmarkItem,
  FrameColorId,
  FrameStyle,
  MushafMode,
  MushafPageData,
  NumeralStyle,
  ScrollSpeed,
  SpreadMode,
  StoppingPoint,
  SurahSummary,
  ThemeId,
  VoiceIntentResult,
} from './types/quran';
import {
  formatDigits,
  getScrollSpeedInfo,
  RECITER_OPTIONS,
  THEME_OPTIONS,
} from './data/quranConfig';
import { NumeralProvider } from './context/NumeralContext';
import {
  fetchAyahByRef,
  fetchMushafPage,
  fetchSurahsList,
} from './data/quranApi';
import { MushafPageView } from './components/MushafPageView';
import { TafsirPanel } from './components/TafsirPanel';
import { NavigationDrawer } from './components/NavigationDrawer';
import { AppearanceModal } from './components/AppearanceModal';
import { SmartSearchModal } from './components/SmartSearchModal';
import { BookmarksModal } from './components/BookmarksModal';
import { VoiceControlOverlay } from './components/VoiceControlOverlay';
import { ScreenQuickOptions } from './components/ScreenQuickOptions';
import { TVInstallModal } from './components/TVInstallModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { usePWAInstall } from './hooks/usePWAInstall';

const STORAGE_KEYS = {
  theme: 'alnoor_theme',
  mushafMode: 'alnoor_mushaf_mode',
  numeralStyle: 'alnoor_numeral_style',
  frameStyle: 'alnoor_frame_style',
  frameColor: 'alnoor_frame_color',
  fontSize: 'alnoor_font_size',
  spreadMode: 'alnoor_spread_mode',
  scrollSpeed: 'alnoor_scroll_speed',
  reciterId: 'alnoor_reciter_id',
  tafsirEdition: 'alnoor_tafsir_edition',
  currentPage: 'alnoor_current_page',
  stoppingPoint: 'alnoor_stopping_point',
  bookmarks: 'alnoor_bookmarks',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Persisted Reader Preferences
  const [theme, setTheme] = useState<ThemeId>(() => readStorage(STORAGE_KEYS.theme, 'parchment'));
  const [mushafMode, setMushafMode] = useState<MushafMode>(() =>
    readStorage(STORAGE_KEYS.mushafMode, 'classic')
  );
  const [numeralStyle, setNumeralStyle] = useState<NumeralStyle>(() =>
    readStorage(STORAGE_KEYS.numeralStyle, 'arabic')
  );
  const [frameStyle, setFrameStyle] = useState<FrameStyle>(() =>
    readStorage(STORAGE_KEYS.frameStyle, 'ornate')
  );
  const [frameColor, setFrameColor] = useState<FrameColorId>(() =>
    readStorage(STORAGE_KEYS.frameColor, 'gold')
  );
  const [fontSize, setFontSize] = useState<number>(() =>
    readStorage(STORAGE_KEYS.fontSize, 32)
  );
  const [spreadMode, setSpreadMode] = useState<SpreadMode>(() =>
    readStorage(STORAGE_KEYS.spreadMode, 1)
  );
  const [scrollSpeed, setScrollSpeed] = useState<ScrollSpeed>(() => {
    const saved = readStorage(STORAGE_KEYS.scrollSpeed, 4);
    return Math.max(1, Math.min(10, Number(saved) || 4));
  });
  const [reciterId, setReciterId] = useState<string>(() =>
    readStorage(STORAGE_KEYS.reciterId, 'ar.alafasy')
  );
  const [tafsirEdition, setTafsirEdition] = useState<string>(() =>
    readStorage(STORAGE_KEYS.tafsirEdition, 'ar.muyassar')
  );
  const [currentPage, setCurrentPage] = useState<number>(() =>
    readStorage(STORAGE_KEYS.currentPage, 1)
  );
  const [stoppingPoint, setStoppingPoint] = useState<StoppingPoint | null>(() =>
    readStorage(STORAGE_KEYS.stoppingPoint, null)
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStorage(STORAGE_KEYS.bookmarks, [])
  );

  // Quran Data State
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [secondPageData, setSecondPageData] = useState<MushafPageData | null>(null);
  const [loadingPage, setLoadingPage] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Interactive Reader State
  const [selectedAyah, setSelectedAyah] = useState<AyahItem | null>(null);
  const [tafsirOpen, setTafsirOpen] = useState<boolean>(false);
  const [autoScroll, setAutoScroll] = useState<boolean>(false);
  const [autoScrollPages, setAutoScrollPages] = useState<MushafPageData[]>([]);
  const [screenOptionsOpen, setScreenOptionsOpen] = useState<boolean>(false);
  const [pendingTargetAyah, setPendingTargetAyah] = useState<{
    globalNumber: number;
    openTafsir?: boolean;
  } | null>(null);

  // Save menu triggered when clicking an Ayah-end number ﴿١﴾
  const [ayahSaveMenu, setAyahSaveMenu] = useState<{
    ayah: AyahItem;
    top: number;
    left: number;
  } | null>(null);

  // Audio Playback State (Companion feature)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingAyah, setPlayingAyah] = useState<AyahItem | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const autoAdvanceAfterLoadRef = useRef<boolean>(false);

  // Overlays / Modals
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);

  const {
    isInstallable,
    isInstalled,
    isFullscreen,
    platform,
    install: installPWA,
    toggleFullscreen,
  } = usePWAInstall();

  // Subtle transient feedback toast
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const formatNum = useCallback(
    (value: number | string) => formatDigits(value, numeralStyle),
    [numeralStyle]
  );

  // Sync theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    const themeOpt = THEME_OPTIONS.find((t) => t.id === theme);
    if (themeOpt?.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && themeOpt) {
      themeMeta.setAttribute('content', themeOpt.swatchBg);
    }
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.fontSize, JSON.stringify(fontSize));
  }, [fontSize]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.mushafMode, JSON.stringify(mushafMode));
  }, [mushafMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.numeralStyle, JSON.stringify(numeralStyle));
  }, [numeralStyle]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.frameStyle, JSON.stringify(frameStyle));
  }, [frameStyle]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.frameColor, JSON.stringify(frameColor));
  }, [frameColor]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.spreadMode, JSON.stringify(spreadMode));
  }, [spreadMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.scrollSpeed, JSON.stringify(scrollSpeed));
  }, [scrollSpeed]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.reciterId, JSON.stringify(reciterId));
  }, [reciterId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tafsirEdition, JSON.stringify(tafsirEdition));
  }, [tafsirEdition]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.currentPage, JSON.stringify(currentPage));
  }, [currentPage]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.stoppingPoint, JSON.stringify(stoppingPoint));
  }, [stoppingPoint]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
  }, [bookmarks]);

  // Load 114 Surahs directory once
  useEffect(() => {
    fetchSurahsList()
      .then((list) => {
        if (Array.isArray(list)) {
          setSurahs(list);
        }
      })
      .catch(() => {
        // Non-fatal
      });
  }, []);

  // Load current Mushaf page (and second page when spreadMode === 2)
  const autoScrollRef = useRef(autoScroll);
  useEffect(() => {
    autoScrollRef.current = autoScroll;
  }, [autoScroll]);

  const loadPages = useCallback(async () => {
    if (autoScrollRef.current) return;
    setLoadingPage(true);
    setPageError(null);
    setAyahSaveMenu(null);
    try {
      const includeTajweed = mushafMode === 'tajweed';
      const requests: Array<Promise<MushafPageData>> = [
        fetchMushafPage(currentPage, reciterId, tafsirEdition, includeTajweed),
      ];

      if (spreadMode === 2 && currentPage < 604) {
        requests.push(
          fetchMushafPage(currentPage + 1, reciterId, tafsirEdition, includeTajweed)
        );
      }

      const [first, second] = await Promise.all(requests);
      setPageData(first);
      setSecondPageData(second || null);

      const combined = [...first.ayahs, ...(second?.ayahs || [])];
      setSelectedAyah((prev) => {
        if (!prev) return combined[0] || null;
        return combined.find((a) => a.number === prev.number) || combined[0] || null;
      });
    } catch (err) {
      setPageError(err instanceof Error ? err.message : 'تعذر الاتصال بخادم المصحف');
    } finally {
      setLoadingPage(false);
    }
  }, [currentPage, spreadMode, reciterId, tafsirEdition, mushafMode]);

  useEffect(() => {
    if (!autoScroll) {
      loadPages();
    }
  }, [autoScroll, loadPages]);

  // Silently prefetch the next page in background so page turns on TV are instant and cached offline
  useEffect(() => {
    if (loadingPage) return;
    const nextPage = currentPage + spreadMode;
    if (nextPage > 604) return;
    const includeTajweed = mushafMode === 'tajweed';
    const timer = window.setTimeout(() => {
      fetchMushafPage(nextPage, reciterId, tafsirEdition, includeTajweed).catch(() => {
        // Silent background cache warm-up
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [loadingPage, currentPage, spreadMode, reciterId, tafsirEdition, mushafMode]);

  // Keep Smart TV / device screen awake while auto-scrolling or playing audio recitation
  useEffect(() => {
    if (!autoScroll && !isAudioPlaying) return;
    const nav = navigator as unknown as {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return;

    let sentinel: { release: () => Promise<void> } | null = null;
    let active = true;
    nav.wakeLock
      .request('screen')
      .then((s) => {
        if (active) sentinel = s;
        else s.release().catch(() => {});
      })
      .catch(() => {
        // Ignore if unsupported or battery saver blocks wakeLock
      });

    return () => {
      active = false;
      sentinel?.release().catch(() => {});
    };
  }, [autoScroll, isAudioPlaying]);

  const visibleAyahs = useMemo(() => {
    if (autoScroll && autoScrollPages.length > 0) {
      return autoScrollPages.flatMap((p) => p.ayahs);
    }
    return [...(pageData?.ayahs || []), ...(spreadMode === 2 ? secondPageData?.ayahs || [] : [])];
  }, [autoScroll, autoScrollPages, pageData, secondPageData, spreadMode]);

  const currentSurahSummary = useMemo(() => {
    const activeSurahNum =
      selectedAyah?.surah.number || pageData?.ayahs[0]?.surah.number || null;
    if (!activeSurahNum) return null;
    return surahs.find((s) => s.number === activeSurahNum) || null;
  }, [selectedAyah, pageData, surahs]);

  const bookmarkedNumbers = useMemo(
    () => new Set(bookmarks.map((b) => b.globalAyahNumber)),
    [bookmarks]
  );

  // Save stopping point helper
  const saveStoppingPoint = useCallback(
    (ayah: AyahItem, silent = false) => {
      const point: StoppingPoint = {
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.name,
        ayahNumberInSurah: ayah.numberInSurah,
        globalAyahNumber: ayah.number,
        page: ayah.page,
        versePreview: ayah.text,
        updatedAt: Date.now(),
      };
      setStoppingPoint(point);
      if (!silent) {
        showToast(
          `تم حفظ موضع التوقف: ${ayah.surah.name} · الآية ${formatNum(
            ayah.numberInSurah
          )}`
        );
      }
    },
    [showToast, formatNum]
  );

  const scrollAyahIntoView = useCallback((globalAyahNumber: number) => {
    window.setTimeout(() => {
      const el = document.querySelector(`[data-ayah-global="${globalAyahNumber}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  }, []);

  useEffect(() => {
    if (!pendingTargetAyah || visibleAyahs.length === 0) return;
    const match = visibleAyahs.find((a) => a.number === pendingTargetAyah.globalNumber);
    if (match) {
      setSelectedAyah(match);
      if (pendingTargetAyah.openTafsir) setTafsirOpen(true);
      scrollAyahIntoView(match.number);
      setPendingTargetAyah(null);
    }
  }, [pendingTargetAyah, visibleAyahs, scrollAyahIntoView]);

  // Play specific Ayah (Audio Companion)
  const playAyah = useCallback(
    (ayah: AyahItem) => {
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      const src = ayah.audio || ayah.audioFallback;
      if (!src) {
        showToast('التلاوة غير متوفرة لهذه الآية حالياً');
        return;
      }

      if (audio.src !== src) {
        audio.src = src;
      }
      setPlayingAyah(ayah);
      setSelectedAyah(ayah);
      scrollAyahIntoView(ayah.number);

      audio
        .play()
        .then(() => {
          setIsAudioPlaying(true);
        })
        .catch(() => {
          if (ayah.audioFallback && audio.src !== ayah.audioFallback) {
            audio.src = ayah.audioFallback;
            audio
              .play()
              .then(() => setIsAudioPlaying(true))
              .catch(() => setIsAudioPlaying(false));
          } else {
            setIsAudioPlaying(false);
          }
        });
    },
    [scrollAyahIntoView, showToast]
  );

  const pauseAudio = useCallback(() => {
    audioRef.current?.pause();
    setIsAudioPlaying(false);
    if (playingAyah) {
      saveStoppingPoint(playingAyah, true);
    }
  }, [playingAyah, saveStoppingPoint]);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleEnded = () => {
      if (!playingAyah || visibleAyahs.length === 0) {
        setIsAudioPlaying(false);
        return;
      }
      const idx = visibleAyahs.findIndex((a) => a.number === playingAyah.number);
      if (idx >= 0 && idx + 1 < visibleAyahs.length) {
        playAyah(visibleAyahs[idx + 1]);
      } else {
        const nextPageStart = currentPage + spreadMode;
        if (nextPageStart <= 604) {
          autoAdvanceAfterLoadRef.current = true;
          setCurrentPage(nextPageStart);
        } else {
          setIsAudioPlaying(false);
        }
      }
    };

    audio.addEventListener('ended', handleEnded);
    return () => {
      audio.removeEventListener('ended', handleEnded);
    };
  }, [playingAyah, visibleAyahs, currentPage, spreadMode, playAyah]);

  useEffect(() => {
    if (autoAdvanceAfterLoadRef.current && !loadingPage && visibleAyahs.length > 0) {
      autoAdvanceAfterLoadRef.current = false;
      playAyah(visibleAyahs[0]);
    }
  }, [loadingPage, visibleAyahs, playAyah]);

  useEffect(() => {
    if (isAudioPlaying && playingAyah) {
      const updated = visibleAyahs.find((a) => a.number === playingAyah.number);
      if (updated && updated.audio !== playingAyah.audio) {
        playAyah(updated);
      }
    }
  }, [visibleAyahs, isAudioPlaying, playingAyah, playAyah]);

  const handleTogglePlay = useCallback(() => {
    if (isAudioPlaying) {
      pauseAudio();
    } else if (playingAyah) {
      const match = visibleAyahs.find((a) => a.number === playingAyah.number) || visibleAyahs[0];
      if (match) playAyah(match);
    } else if (selectedAyah) {
      playAyah(selectedAyah);
    } else if (visibleAyahs[0]) {
      playAyah(visibleAyahs[0]);
    }
  }, [isAudioPlaying, pauseAudio, playingAyah, visibleAyahs, selectedAyah, playAyah]);

  const handleNextAyah = useCallback(() => {
    const active = playingAyah || selectedAyah;
    if (!active || visibleAyahs.length === 0) return;
    const idx = visibleAyahs.findIndex((a) => a.number === active.number);
    if (idx >= 0 && idx + 1 < visibleAyahs.length) {
      const next = visibleAyahs[idx + 1];
      setSelectedAyah(next);
      scrollAyahIntoView(next.number);
      if (isAudioPlaying) playAyah(next);
    } else if (currentPage + spreadMode <= 604) {
      setCurrentPage((p) => Math.min(604, p + spreadMode));
    }
  }, [
    playingAyah,
    selectedAyah,
    visibleAyahs,
    isAudioPlaying,
    playAyah,
    scrollAyahIntoView,
    currentPage,
    spreadMode,
  ]);

  const handlePrevAyah = useCallback(() => {
    const active = playingAyah || selectedAyah;
    if (!active || visibleAyahs.length === 0) return;
    const idx = visibleAyahs.findIndex((a) => a.number === active.number);
    if (idx > 0) {
      const prev = visibleAyahs[idx - 1];
      setSelectedAyah(prev);
      scrollAyahIntoView(prev.number);
      if (isAudioPlaying) playAyah(prev);
    } else if (currentPage - spreadMode >= 1) {
      setCurrentPage((p) => Math.max(1, p - spreadMode));
    }
  }, [
    playingAyah,
    selectedAyah,
    visibleAyahs,
    isAudioPlaying,
    playAyah,
    scrollAyahIntoView,
    currentPage,
    spreadMode,
  ]);

  const handleNextPage = useCallback(() => {
    setCurrentPage((p) => Math.min(604, p + spreadMode));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [spreadMode]);

  const handlePrevPage = useCallback(() => {
    setCurrentPage((p) => Math.max(1, p - spreadMode));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [spreadMode]);

  const handleSelectAyah = useCallback((ayah: AyahItem) => {
    setSelectedAyah(ayah);
    setTafsirOpen(true);
    setAyahSaveMenu(null);
  }, []);

  const handleClickAyahNumber = useCallback((ayah: AyahItem, anchorEl: HTMLElement) => {
    setSelectedAyah(ayah);
    const rect = anchorEl.getBoundingClientRect();
    const menuWidth = 264;
    const menuHeight = 275;
    const left = Math.max(
      12,
      Math.min(window.innerWidth - menuWidth - 12, rect.left - menuWidth / 2 + rect.width / 2)
    );
    const top =
      rect.bottom + menuHeight + 16 > window.innerHeight
        ? Math.max(16, rect.top - menuHeight - 8)
        : rect.bottom + 8;

    setAyahSaveMenu({ ayah, top, left });
  }, []);

  const handleToggleBookmark = useCallback(
    (ayah: AyahItem) => {
      setBookmarks((prev) => {
        const exists = prev.some((b) => b.globalAyahNumber === ayah.number);
        if (exists) {
          showToast('تمت إزالة العلامة المرجعية');
          return prev.filter((b) => b.globalAyahNumber !== ayah.number);
        }
        const item: BookmarkItem = {
          id: `${ayah.number}-${Date.now()}`,
          surahNumber: ayah.surah.number,
          surahName: ayah.surah.name,
          ayahNumberInSurah: ayah.numberInSurah,
          globalAyahNumber: ayah.number,
          page: ayah.page,
          versePreview: ayah.text,
          updatedAt: Date.now(),
        };
        showToast('تمت إضافة الآية إلى العلامات المرجعية');
        return [item, ...prev];
      });
    },
    [showToast]
  );

  const handleResumeStoppingPoint = useCallback(() => {
    if (!stoppingPoint) {
      showToast('لا توجد نقطة توقف محفوظة بعد');
      return;
    }
    setCurrentPage(stoppingPoint.page);
    setPendingTargetAyah({
      globalNumber: stoppingPoint.globalAyahNumber,
      openTafsir: false,
    });
    showToast(
      `تمت العودة إلى ${stoppingPoint.surahName} · الآية ${formatNum(
        stoppingPoint.ayahNumberInSurah
      )}`
    );
  }, [stoppingPoint, showToast, formatNum]);

  const handleJumpToAyah = useCallback(
    (page: number, globalAyahNumber: number, openTafsir = false) => {
      setCurrentPage(page);
      setPendingTargetAyah({ globalNumber: globalAyahNumber, openTafsir });
    },
    []
  );

  // Refs for Continuous Multi-Page Auto-Scroll Loop
  const loadingPageRef = useRef(loadingPage);
  const currentPageRef = useRef(currentPage);
  const spreadModeRef = useRef(spreadMode);
  const scrollSpeedRef = useRef(scrollSpeed);
  const autoScrollPagesRef = useRef<MushafPageData[]>([]);
  const loadingStreamNextRef = useRef<boolean>(false);

  useEffect(() => {
    loadingPageRef.current = loadingPage;
  }, [loadingPage]);

  useEffect(() => {
    currentPageRef.current = currentPage;
  }, [currentPage]);

  useEffect(() => {
    spreadModeRef.current = spreadMode;
  }, [spreadMode]);

  useEffect(() => {
    scrollSpeedRef.current = scrollSpeed;
  }, [scrollSpeed]);

  useEffect(() => {
    autoScrollPagesRef.current = autoScrollPages;
  }, [autoScrollPages]);

  // Continuous Silent Multi-Page Auto-Scroll:
  // Stacks pages seamlessly one after another with zero gaps (only frame + page number),
  // preloads upcoming pages continuously, and stops ONLY on user tap/key or page 604.
  useEffect(() => {
    if (!autoScroll) {
      setAutoScrollPages([]);
      return;
    }

    let stopped = false;
    const includeTajweed = mushafMode === 'tajweed';

    const seedPages: MushafPageData[] = [];
    if (pageData && pageData.page === currentPageRef.current) {
      seedPages.push(pageData);
      if (spreadModeRef.current === 2 && secondPageData && secondPageData.page === pageData.page + 1) {
        seedPages.push(secondPageData);
      }
    }
    if (seedPages.length > 0) {
      setAutoScrollPages(seedPages);
      autoScrollPagesRef.current = seedPages;
    }

    const ensureNextPages = async () => {
      if (stopped || loadingStreamNextRef.current) return;
      const existing = autoScrollPagesRef.current;
      const nextToFetch =
        existing.length > 0
          ? existing[existing.length - 1].page + 1
          : currentPageRef.current;
      if (nextToFetch > 604) return;

      loadingStreamNextRef.current = true;
      try {
        const fetched = await fetchMushafPage(
          nextToFetch,
          reciterId,
          tafsirEdition,
          includeTajweed
        );
        if (stopped) return;
        setAutoScrollPages((prev) => {
          if (prev.some((p) => p.page === fetched.page)) return prev;
          const updated = [...prev, fetched];
          autoScrollPagesRef.current = updated;
          return updated;
        });
      } catch {
        // Retry naturally on next scroll tick
      } finally {
        loadingStreamNextRef.current = false;
      }
    };

    // Immediately preload the following page so transition has zero pause or gap
    ensureNextPages();

    let rafId = 0;
    let lastTime = performance.now();
    let fraction = 0;
    let lastPageSyncTime = 0;

    const syncVisiblePage = (now: number) => {
      if (now - lastPageSyncTime < 250) return;
      lastPageSyncTime = now;
      const pageEls = document.querySelectorAll<HTMLElement>('[data-mushaf-page]');
      const anchorY = window.innerHeight * 0.35;
      for (const el of pageEls) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY && rect.bottom >= anchorY) {
          const pNum = Number(el.getAttribute('data-mushaf-page'));
          if (pNum && pNum !== currentPageRef.current) {
            currentPageRef.current = pNum;
            setCurrentPage(pNum);
          }
          break;
        }
      }
    };

    const tick = (now: number) => {
      if (stopped) return;
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (!loadingPageRef.current || autoScrollPagesRef.current.length > 0) {
        const { pxPerSecond } = getScrollSpeedInfo(scrollSpeedRef.current);
        const delta = pxPerSecond * dt + fraction;
        const whole = Math.floor(delta);
        fraction = delta - whole;

        if (whole > 0) {
          window.scrollBy(0, whole);
        }

        syncVisiblePage(now);

        const remaining =
          document.documentElement.scrollHeight - (window.innerHeight + window.scrollY);
        const lastLoadedPage =
          autoScrollPagesRef.current[autoScrollPagesRef.current.length - 1]?.page ??
          currentPageRef.current;

        if (remaining < 1400 && lastLoadedPage < 604) {
          ensureNextPages();
        }

        if (remaining <= 2 && lastLoadedPage >= 604 && !loadingStreamNextRef.current) {
          stopped = true;
          setAutoScroll(false);
          showToast('تم الوصول إلى نهاية المصحف الشريف');
          return;
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    // Tap ANY part of the screen to stop auto-scroll and reveal Quick Screen Options
    const handleScreenTapStop = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-autoscroll-control="true"]')) {
        return;
      }
      stopped = true;
      e.preventDefault();
      e.stopPropagation();

      const activePageData = autoScrollPagesRef.current.find(
        (p) => p.page === currentPageRef.current
      );
      if (activePageData) {
        setPageData(activePageData);
      }

      setAutoScroll(false);
      setScreenOptionsOpen(true);
      showToast('تم إيقاف التمرير التلقائي');
    };

    const timerId = window.setTimeout(() => {
      window.addEventListener('pointerdown', handleScreenTapStop, { capture: true });
    }, 100);

    return () => {
      stopped = true;
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointerdown', handleScreenTapStop, { capture: true });
    };
  }, [autoScroll, reciterId, tafsirEdition, mushafMode, showToast]);

  // Tapping any neutral part of the screen (outside buttons/controls) toggles Screen Quick Options (with Auto-Scroll!)
  const handleScreenAreaClick = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      if (autoScroll) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          'button, a, select, input, [role="button"], [data-screen-ui="true"], [data-ayah-save-menu="true"]'
        )
      ) {
        return;
      }
      setScreenOptionsOpen((prev) => !prev);
    },
    [autoScroll]
  );

  // Close ayah save popover on outside click
  useEffect(() => {
    if (!ayahSaveMenu) return;
    const closeMenu = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-ayah-save-menu="true"]')) return;
      setAyahSaveMenu(null);
    };
    const timer = window.setTimeout(() => {
      window.addEventListener('pointerdown', closeMenu);
    }, 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', closeMenu);
    };
  }, [ayahSaveMenu]);

  // Close screen quick options when clicking outside it if user taps outside main canvas
  useEffect(() => {
    if (!screenOptionsOpen) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-screen-ui="true"]')) return;
      if (target?.closest('button, a, select, input, [role="button"]')) {
        setScreenOptionsOpen(false);
      }
    };
    window.addEventListener('pointerdown', handleOutside);
    return () => window.removeEventListener('pointerdown', handleOutside);
  }, [screenOptionsOpen]);

  // Google TV Remote / Keyboard Navigation Shortcuts
  useEffect(() => {
    const anyModalOpen =
      navOpen || searchOpen || appearanceOpen || bookmarksOpen || voiceOpen || installOpen;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape' || e.key === 'BrowserBack' || (e.key === 'Backspace' && !isInput)) {
        if (ayahSaveMenu) setAyahSaveMenu(null);
        else if (screenOptionsOpen) setScreenOptionsOpen(false);
        else if (installOpen) setInstallOpen(false);
        else if (voiceOpen) setVoiceOpen(false);
        else if (searchOpen) setSearchOpen(false);
        else if (navOpen) setNavOpen(false);
        else if (appearanceOpen) setAppearanceOpen(false);
        else if (bookmarksOpen) setBookmarksOpen(false);
        else if (tafsirOpen) setTafsirOpen(false);
        else if (autoScroll) setAutoScroll(false);
        return;
      }

      if (autoScroll && !isInput && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setAutoScroll(false);
        setScreenOptionsOpen(true);
        showToast('تم إيقاف التمرير التلقائي');
        return;
      }

      if (isInput || anyModalOpen) return;

      if (e.key === 'PageDown' || e.key === 'MediaTrackNext' || e.key === '[') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'PageUp' || e.key === 'MediaTrackPrevious' || e.key === ']') {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'MediaPlayPause' || (e.key === 'p' && !e.ctrlKey)) {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setVoiceOpen(true);
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        setTafsirOpen((v) => !v);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        const targetAyah = playingAyah || selectedAyah || visibleAyahs[0];
        if (targetAyah) saveStoppingPoint(targetAyah);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setFontSize((f) => Math.min(48, f + 2));
      } else if (e.key === '-') {
        e.preventDefault();
        setFontSize((f) => Math.max(22, f - 2));
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (target?.getAttribute('data-tv-ayah') === 'true') {
          const allAyahEls = Array.from(
            document.querySelectorAll<HTMLElement>('[data-tv-ayah="true"]')
          );
          const idx = allAyahEls.indexOf(target);
          if (idx !== -1) {
            const nextIdx = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
            if (nextIdx >= 0 && nextIdx < allAyahEls.length) {
              e.preventDefault();
              allAyahEls[nextIdx].focus();
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    navOpen,
    searchOpen,
    appearanceOpen,
    bookmarksOpen,
    voiceOpen,
    installOpen,
    tafsirOpen,
    autoScroll,
    ayahSaveMenu,
    screenOptionsOpen,
    handleNextPage,
    handlePrevPage,
    handleTogglePlay,
    toggleFullscreen,
    playingAyah,
    selectedAyah,
    visibleAyahs,
    saveStoppingPoint,
    showToast,
  ]);

  // Execute Voice Command Intent
  const executeVoiceIntent = useCallback(
    async (intent: VoiceIntentResult) => {
      if (intent.spokenFeedback) {
        showToast(intent.spokenFeedback);
      }

      switch (intent.action) {
        case 'navigate_surah': {
          if (intent.surahNumber && intent.surahNumber >= 1 && intent.surahNumber <= 114) {
            if (intent.ayahNumber && intent.ayahNumber >= 1) {
              try {
                const ayah = await fetchAyahByRef(`${intent.surahNumber}:${intent.ayahNumber}`);
                if (ayah?.page) {
                  handleJumpToAyah(ayah.page, ayah.number, false);
                  return;
                }
              } catch {
                // fallback
              }
            }
            const surah = surahs.find((s) => s.number === intent.surahNumber);
            if (surah) {
              setCurrentPage(surah.startPage);
            }
          }
          break;
        }
        case 'navigate_page': {
          if (intent.pageNumber) {
            const p = Math.max(1, Math.min(604, intent.pageNumber));
            setCurrentPage(p);
          }
          break;
        }
        case 'play_audio': {
          if (!isAudioPlaying) handleTogglePlay();
          break;
        }
        case 'pause_audio': {
          if (isAudioPlaying) pauseAudio();
          break;
        }
        case 'next_page':
          handleNextPage();
          break;
        case 'prev_page':
          handlePrevPage();
          break;
        case 'next_ayah':
          handleNextAyah();
          break;
        case 'prev_ayah':
          handlePrevAyah();
          break;
        case 'open_tafsir':
          if (!selectedAyah && visibleAyahs[0]) setSelectedAyah(visibleAyahs[0]);
          setTafsirOpen(true);
          break;
        case 'close_tafsir':
          setTafsirOpen(false);
          break;
        case 'set_theme':
          if (
            intent.theme &&
            THEME_OPTIONS.some((t) => t.id === intent.theme)
          ) {
            setTheme(intent.theme);
          }
          break;
        case 'font_increase':
          setFontSize((f) => Math.min(48, f + 4));
          break;
        case 'font_decrease':
          setFontSize((f) => Math.max(22, f - 4));
          break;
        case 'set_spread':
          if (intent.spread === 1 || intent.spread === 2) {
            setSpreadMode(intent.spread);
          }
          break;
        case 'autoscroll_start':
          setAutoScroll(true);
          break;
        case 'autoscroll_stop':
          setAutoScroll(false);
          break;
        case 'bookmark_save': {
          const targetAyah = playingAyah || selectedAyah || visibleAyahs[0];
          if (targetAyah) saveStoppingPoint(targetAyah);
          break;
        }
        case 'bookmark_resume':
          handleResumeStoppingPoint();
          break;
        case 'change_reciter':
          if (intent.reciterId && RECITER_OPTIONS.some((r) => r.id === intent.reciterId)) {
            setReciterId(intent.reciterId);
          }
          break;
        case 'search':
          if (intent.searchQuery) {
            setSearchInitialQuery(intent.searchQuery);
            setSearchOpen(true);
          }
          break;
        default:
          break;
      }
    },
    [
      showToast,
      surahs,
      handleJumpToAyah,
      isAudioPlaying,
      handleTogglePlay,
      pauseAudio,
      handleNextPage,
      handlePrevPage,
      handleNextAyah,
      handlePrevAyah,
      selectedAyah,
      visibleAyahs,
      playingAyah,
      saveStoppingPoint,
      handleResumeStoppingPoint,
    ]
  );

  const showResumeStrip =
    stoppingPoint !== null &&
    stoppingPoint.page !== currentPage &&
    !(spreadMode === 2 && stoppingPoint.page === currentPage + 1);

  const speedInfo = getScrollSpeedInfo(scrollSpeed);
  const isDarkTheme = THEME_OPTIONS.find((t) => t.id === theme)?.isDark ?? false;

  return (
    <NumeralProvider numeralStyle={numeralStyle}>
    <div className="min-h-screen flex flex-col" onClick={handleScreenAreaClick}>
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header
        data-screen-ui="true"
        className="sticky top-0 z-40 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-3.5 flex items-center justify-between gap-4">
          {/* Top-Right (RTL Start): Single Unified Settings Button */}
          <button
            type="button"
            onClick={() => setAppearanceOpen(true)}
            aria-label="الإعدادات"
            className="tv-focusable inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-fg)',
            }}
          >
            <Settings className="w-4 h-4" />
            <span>الإعدادات</span>
          </button>

          {/* Brand Wordmark & Quiet Reading Location */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="tv-focusable flex items-center gap-3 whitespace-nowrap shrink-0 rounded-md px-1"
            style={{ color: 'var(--text-primary)' }}
          >
            {currentSurahSummary && (
              <span
                className="hidden sm:inline text-xs font-medium tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {currentSurahSummary.name} · {formatNum(currentPage)}
              </span>
            )}
            <span className="font-quran text-2xl font-bold">المصحف الرقمي</span>
          </a>
        </div>
      </header>

      {/* Main Reading Canvas */}
      <main
        id="top"
        className={`flex-1 w-full max-w-[1440px] mx-auto px-4 md:px-8 ${
          autoScroll ? 'py-2 pb-4' : 'py-6 pb-10'
        }`}
      >
        {/* Silent Continuous Auto-Scroll Banner */}
        {autoScroll && (
          <div
            data-autoscroll-control="true"
            className="mb-2 rounded-xl px-5 py-2 flex flex-wrap items-center justify-between gap-4 text-xs md:text-sm"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--text-primary)',
              border: '1px solid var(--accent)',
            }}
          >
            <span>
              التمرير التلقائي المستمر — اضغط على أي جزء من الشاشة للتوقف
            </span>
            <span className="font-semibold tabular-nums" style={{ color: 'var(--accent)' }}>
              السرعة {formatNum(speedInfo.clamped)}/{formatNum(10)} ({speedInfo.label})
            </span>
          </div>
        )}

        {/* Quick Resume Last Stopping Point Ribbon */}
        {!autoScroll && showResumeStrip && stoppingPoint && (
          <div
            data-screen-ui="true"
            className="mb-6 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <BookmarkCheck className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} />
              <p className="text-sm truncate">
                <span style={{ color: 'var(--text-secondary)' }}>آخر نقطة توقف: </span>
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {stoppingPoint.surahName} · الآية{' '}
                  {formatNum(stoppingPoint.ayahNumberInSurah)} · صفحة{' '}
                  {formatNum(stoppingPoint.page)}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleResumeStoppingPoint}
              className="tv-focusable px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              العودة إلى نقطة التوقف
            </button>
          </div>
        )}

        {/* Reading Grid: Mushaf Pages + Optional Tafsir Side Column */}
        <div
          className={`grid gap-6 items-start ${
            tafsirOpen ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          <div className={tafsirOpen ? 'lg:col-span-8' : 'w-full'}>
            {autoScroll && autoScrollPages.length > 0 ? (
              <div className="flex flex-col gap-0 max-w-4xl mx-auto">
                {autoScrollPages.map((streamPage, idx) => (
                  <MushafPageView
                    key={streamPage.page}
                    pageData={streamPage}
                    loading={false}
                    error={null}
                    fontSize={fontSize}
                    mushafMode={mushafMode}
                    isDarkTheme={isDarkTheme}
                    frameStyle={frameStyle}
                    frameColor={frameColor}
                    selectedAyahNumber={selectedAyah?.number ?? null}
                    playingAyahNumber={isAudioPlaying ? playingAyah?.number ?? null : null}
                    stoppingPoint={stoppingPoint}
                    bookmarkedNumbers={bookmarkedNumbers}
                    onSelectAyah={handleSelectAyah}
                    onClickAyahNumber={handleClickAyahNumber}
                    onPlayFromAyah={playAyah}
                    onRetry={loadPages}
                    continuousMode={true}
                    isFirstContinuous={idx === 0}
                    isLastContinuous={idx === autoScrollPages.length - 1}
                  />
                ))}
              </div>
            ) : (
              <div
                className={`grid gap-5 items-stretch ${
                  spreadMode === 2 && currentPage < 604
                    ? 'grid-cols-1 xl:grid-cols-2'
                    : 'grid-cols-1 max-w-4xl mx-auto'
                }`}
              >
                <MushafPageView
                  pageData={pageData}
                  loading={loadingPage}
                  error={pageError}
                  fontSize={fontSize}
                  mushafMode={mushafMode}
                  isDarkTheme={isDarkTheme}
                  frameStyle={frameStyle}
                  frameColor={frameColor}
                  selectedAyahNumber={selectedAyah?.number ?? null}
                  playingAyahNumber={isAudioPlaying ? playingAyah?.number ?? null : null}
                  stoppingPoint={stoppingPoint}
                  bookmarkedNumbers={bookmarkedNumbers}
                  onSelectAyah={handleSelectAyah}
                  onClickAyahNumber={handleClickAyahNumber}
                  onPlayFromAyah={playAyah}
                  onRetry={loadPages}
                  onPrevPage={handlePrevPage}
                  onNextPage={handleNextPage}
                  hasPrevPage={currentPage > 1}
                  hasNextPage={currentPage < 604}
                />

                {spreadMode === 2 && currentPage < 604 && (
                  <MushafPageView
                    pageData={secondPageData}
                    loading={loadingPage}
                    error={null}
                    fontSize={fontSize}
                    mushafMode={mushafMode}
                    isDarkTheme={isDarkTheme}
                    frameStyle={frameStyle}
                    frameColor={frameColor}
                    selectedAyahNumber={selectedAyah?.number ?? null}
                    playingAyahNumber={isAudioPlaying ? playingAyah?.number ?? null : null}
                    stoppingPoint={stoppingPoint}
                    bookmarkedNumbers={bookmarkedNumbers}
                    onSelectAyah={handleSelectAyah}
                    onClickAyahNumber={handleClickAyahNumber}
                    onPlayFromAyah={playAyah}
                    onRetry={loadPages}
                    onPrevPage={handlePrevPage}
                    onNextPage={handleNextPage}
                    hasPrevPage={currentPage > 1}
                    hasNextPage={currentPage < 604}
                  />
                )}
              </div>
            )}
          </div>

          {tafsirOpen && (
            <div className="lg:col-span-4" data-screen-ui="true">
              <TafsirPanel
                ayah={selectedAyah}
                tafsirEdition={tafsirEdition}
                onChangeTafsirEdition={setTafsirEdition}
                isPlayingThisAyah={playingAyah?.number === selectedAyah?.number}
                isAudioPlaying={isAudioPlaying}
                stoppingPoint={stoppingPoint}
                isBookmarked={
                  selectedAyah ? bookmarkedNumbers.has(selectedAyah.number) : false
                }
                onPlayAyah={playAyah}
                onPauseAudio={pauseAudio}
                onSaveStoppingPoint={(a) => saveStoppingPoint(a)}
                onToggleBookmark={handleToggleBookmark}
                onPrevAyah={handlePrevAyah}
                onNextAyah={handleNextAyah}
                onClose={() => setTafsirOpen(false)}
              />
            </div>
          )}
        </div>
      </main>

      {/* Screen Tap Quick Options HUD (Includes Auto-Scroll & Speed Control) */}
      <ScreenQuickOptions
        open={screenOptionsOpen}
        mushafMode={mushafMode}
        onToggleMushafMode={() =>
          setMushafMode((m) => (m === 'classic' ? 'tajweed' : 'classic'))
        }
        numeralStyle={numeralStyle}
        onToggleNumeralStyle={() =>
          setNumeralStyle((n) => (n === 'arabic' ? 'english' : 'arabic'))
        }
        frameStyle={frameStyle}
        onChangeFrameStyle={setFrameStyle}
        frameColor={frameColor}
        onChangeFrameColor={setFrameColor}
        autoScroll={autoScroll}
        scrollSpeed={scrollSpeed}
        fontSize={fontSize}
        spreadMode={spreadMode}
        theme={theme}
        tafsirOpen={tafsirOpen}
        isAudioPlaying={isAudioPlaying}
        isFullscreen={isFullscreen}
        isInstalled={isInstalled}
        onToggleAutoScroll={() => setAutoScroll((a) => !a)}
        onChangeScrollSpeed={setScrollSpeed}
        onChangeFontSize={(delta) =>
          setFontSize((f) => Math.max(22, Math.min(48, f + delta)))
        }
        onToggleSpread={() => setSpreadMode((m) => (m === 1 ? 2 : 1))}
        onChangeTheme={setTheme}
        onToggleTafsir={() => {
          if (!tafsirOpen && !selectedAyah && visibleAyahs[0]) {
            setSelectedAyah(visibleAyahs[0]);
          }
          setTafsirOpen((v) => !v);
        }}
        onTogglePlay={handleTogglePlay}
        onSaveStop={() => {
          const targetAyah = selectedAyah || playingAyah || visibleAyahs[0];
          if (targetAyah) saveStoppingPoint(targetAyah);
        }}
        onToggleFullscreen={toggleFullscreen}
        onOpenInstall={() => setInstallOpen(true)}
        onClose={() => setScreenOptionsOpen(false)}
      />

      {/* Ayah Number Click Save Popover */}
      {ayahSaveMenu && (
        <div
          data-ayah-save-menu="true"
          role="dialog"
          aria-label="خيارات الحفظ للآية"
          className="fixed z-50 w-[264px] rounded-xl p-3 shadow-2xl"
          style={{
            top: `${ayahSaveMenu.top}px`,
            left: `${ayahSaveMenu.left}px`,
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--accent)',
            color: 'var(--text-primary)',
          }}
        >
          <div
            className="flex items-center justify-between gap-2 pb-2 mb-2 text-xs"
            style={{ borderBottom: '1px solid var(--border-hairline)' }}
          >
            <span className="font-bold" style={{ color: 'var(--accent)' }}>
              {ayahSaveMenu.ayah.surah.name} · الآية{' '}
              {formatNum(ayahSaveMenu.ayah.numberInSurah)}
            </span>
            <button
              type="button"
              onClick={() => setAyahSaveMenu(null)}
              aria-label="إغلاق"
              className="p-1 rounded cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                saveStoppingPoint(ayahSaveMenu.ayah);
                setAyahSaveMenu(null);
              }}
              className="tv-focusable w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer text-right"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
            >
              <BookmarkCheck className="w-4 h-4 shrink-0" />
              <span>حفظ نقطة التوقف هنا</span>
            </button>

            <button
              type="button"
              onClick={() => {
                handleToggleBookmark(ayahSaveMenu.ayah);
                setAyahSaveMenu(null);
              }}
              className="tv-focusable w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer text-right"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Bookmark className="w-4 h-4 shrink-0" />
              <span>
                {bookmarkedNumbers.has(ayahSaveMenu.ayah.number)
                  ? 'إزالة من العلامات'
                  : 'إضافة للعلامات المرجعية'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedAyah(ayahSaveMenu.ayah);
                setTafsirOpen(true);
                setAyahSaveMenu(null);
              }}
              className="tv-focusable w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer text-right"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>قراءة التفسير</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAyahSaveMenu(null);
                setAutoScroll(true);
              }}
              className="tv-focusable w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer text-right"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <ChevronsDown className="w-4 h-4 shrink-0" />
              <span>بدء التمرير التلقائي</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playAyah(ayahSaveMenu.ayah);
                setAyahSaveMenu(null);
              }}
              className="tv-focusable w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer text-right"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <Play className="w-4 h-4 shrink-0" />
              <span>الاستماع للآية</span>
            </button>
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl text-sm font-medium shadow-xl"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-fg)',
          }}
        >
          {toast}
        </div>
      )}

      {/* Modals & Overlays */}
      <NavigationDrawer
        open={navOpen}
        surahs={surahs}
        currentPage={currentPage}
        onSelectPage={(page) => setCurrentPage(page)}
        onClose={() => setNavOpen(false)}
      />

      <AppearanceModal
        open={appearanceOpen}
        mushafMode={mushafMode}
        onChangeMushafMode={setMushafMode}
        numeralStyle={numeralStyle}
        onChangeNumeralStyle={setNumeralStyle}
        frameStyle={frameStyle}
        onChangeFrameStyle={setFrameStyle}
        frameColor={frameColor}
        onChangeFrameColor={setFrameColor}
        theme={theme}
        onChangeTheme={setTheme}
        fontSize={fontSize}
        onChangeFontSize={(delta) =>
          setFontSize((f) => Math.max(22, Math.min(48, f + delta)))
        }
        spreadMode={spreadMode}
        onChangeSpreadMode={setSpreadMode}
        autoScroll={autoScroll}
        onToggleAutoScroll={() => setAutoScroll((a) => !a)}
        scrollSpeed={scrollSpeed}
        onChangeScrollSpeed={setScrollSpeed}
        reciterId={reciterId}
        onChangeReciter={setReciterId}
        tafsirEdition={tafsirEdition}
        onChangeTafsirEdition={setTafsirEdition}
        tafsirOpen={tafsirOpen}
        onToggleTafsir={() => {
          if (!tafsirOpen && !selectedAyah && visibleAyahs[0]) {
            setSelectedAyah(visibleAyahs[0]);
          }
          setTafsirOpen((v) => !v);
        }}
        isAudioPlaying={isAudioPlaying}
        onTogglePlay={handleTogglePlay}
        onSaveStop={() => {
          const targetAyah = selectedAyah || playingAyah || visibleAyahs[0];
          if (targetAyah) saveStoppingPoint(targetAyah);
        }}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        isInstalled={isInstalled}
        bookmarksCount={bookmarks.length}
        onOpenNav={() => setNavOpen(true)}
        onOpenSearch={() => {
          setSearchInitialQuery('');
          setSearchOpen(true);
        }}
        onOpenBookmarks={() => setBookmarksOpen(true)}
        onOpenVoice={() => setVoiceOpen(true)}
        onOpenInstall={() => setInstallOpen(true)}
        onClose={() => setAppearanceOpen(false)}
      />

      <SmartSearchModal
        open={searchOpen}
        initialQuery={searchInitialQuery}
        surahs={surahs}
        currentSurah={currentSurahSummary}
        onSelectPage={(page) => setCurrentPage(page)}
        onJumpToAyah={handleJumpToAyah}
        onClose={() => setSearchOpen(false)}
      />

      <BookmarksModal
        open={bookmarksOpen}
        stoppingPoint={stoppingPoint}
        bookmarks={bookmarks}
        onResumeStoppingPoint={handleResumeStoppingPoint}
        onJumpToBookmark={(b) => handleJumpToAyah(b.page, b.globalAyahNumber, false)}
        onRemoveBookmark={(id) =>
          setBookmarks((prev) => prev.filter((item) => item.id !== id))
        }
        onClose={() => setBookmarksOpen(false)}
      />

      <VoiceControlOverlay
        open={voiceOpen}
        surahs={surahs}
        onExecuteIntent={executeVoiceIntent}
        onClose={() => setVoiceOpen(false)}
      />

      <TVInstallModal
        open={installOpen}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isFullscreen={isFullscreen}
        platform={platform}
        onInstall={async () => {
          const accepted = await installPWA();
          if (accepted) {
            showToast('تم تثبيت تطبيق المصحف بنجاح');
          }
          return accepted;
        }}
        onToggleFullscreen={toggleFullscreen}
        onClose={() => setInstallOpen(false)}
      />

      <OfflineIndicator />
    </div>
    </NumeralProvider>
  );
}
