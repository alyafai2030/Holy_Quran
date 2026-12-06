import React from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
} from 'lucide-react';
import type { AyahItem, StoppingPoint } from '../types/quran';
import { TAFSIR_OPTIONS } from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';

interface TafsirPanelProps {
  ayah: AyahItem | null;
  tafsirEdition: string;
  onChangeTafsirEdition: (edition: string) => void;
  isPlayingThisAyah: boolean;
  isAudioPlaying: boolean;
  stoppingPoint: StoppingPoint | null;
  isBookmarked: boolean;
  onPlayAyah: (ayah: AyahItem) => void;
  onPauseAudio: () => void;
  onSaveStoppingPoint: (ayah: AyahItem) => void;
  onToggleBookmark: (ayah: AyahItem) => void;
  onPrevAyah: () => void;
  onNextAyah: () => void;
  onClose: () => void;
}

export const TafsirPanel: React.FC<TafsirPanelProps> = ({
  ayah,
  tafsirEdition,
  onChangeTafsirEdition,
  isPlayingThisAyah,
  isAudioPlaying,
  stoppingPoint,
  isBookmarked,
  onPlayAyah,
  onPauseAudio,
  onSaveStoppingPoint,
  onToggleBookmark,
  onPrevAyah,
  onNextAyah,
  onClose,
}) => {
  const { formatNum } = useNumeralFormat();

  if (!ayah) return null;

  const isSavedStop = stoppingPoint?.globalAyahNumber === ayah.number;

  return (
    <aside
      aria-label="لوحة التفسير"
      className="flex flex-col rounded-xl p-6 h-fit lg:sticky lg:top-24"
      style={{
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-hairline)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-4 pb-4 mb-4"
        style={{ borderBottom: '1px solid var(--border-hairline)' }}
      >
        <div>
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            التفسير وعلوم الآية
          </h3>
          <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {ayah.surah.name} · الآية {formatNum(ayah.numberInSurah)} · صفحة{' '}
            {formatNum(ayah.page)}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق التفسير"
          className="tv-focusable p-2 rounded-lg cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Selected Ayah Excerpt */}
      <div
        className="rounded-lg p-4 mb-5"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <p
          className="font-quran text-xl md:text-2xl leading-loose text-right"
          style={{ color: 'var(--text-primary)' }}
        >
          {ayah.text}{' '}
          <span style={{ color: 'var(--accent)' }}>
            ﴿{formatNum(ayah.numberInSurah)}﴾
          </span>
        </p>
      </div>

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <button
          type="button"
          onClick={() => (isPlayingThisAyah && isAudioPlaying ? onPauseAudio() : onPlayAyah(ayah))}
          className="tv-focusable inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-fg)',
          }}
        >
          {isPlayingThisAyah && isAudioPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>إيقاف التلاوة</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>استماع للآية</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onSaveStoppingPoint(ayah)}
          className="tv-focusable inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: isSavedStop ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            color: isSavedStop ? 'var(--accent)' : 'var(--text-primary)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <BookmarkCheck className="w-3.5 h-3.5" />
          <span>{isSavedStop ? 'نقطة التوقف الحالية' : 'حفظ نقطة التوقف'}</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleBookmark(ayah)}
          className="tv-focusable inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: isBookmarked ? 'var(--accent-soft)' : 'var(--bg-elevated)',
            color: isBookmarked ? 'var(--accent)' : 'var(--text-primary)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>{isBookmarked ? 'محفوظة' : 'إضافة علامة'}</span>
        </button>
      </div>

      {/* Tafsir Source Selector */}
      <div className="mb-4">
        <label
          htmlFor="tafsir-select"
          className="block text-xs font-medium mb-2"
          style={{ color: 'var(--text-secondary)' }}
        >
          كتاب التفسير
        </label>
        <div className="flex flex-wrap gap-1.5">
          {TAFSIR_OPTIONS.map((opt) => {
            const active = tafsirEdition === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTafsirEdition(opt.id)}
                className="tv-focusable px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {opt.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tafsir Body Text */}
      <div
        className="rounded-lg p-4 mb-5 max-h-[340px] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <p
          className="text-base md:text-lg leading-loose"
          style={{ color: 'var(--text-primary)' }}
        >
          {ayah.tafsir || 'جاري تحميل التفسير...'}
        </p>
      </div>

      {/* Next / Prev Ayah Stepper */}
      <div className="flex items-center justify-between gap-3 pt-3" style={{ borderTop: '1px solid var(--border-hairline)' }}>
        <button
          type="button"
          onClick={onPrevAyah}
          className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <ChevronRight className="w-4 h-4" />
          <span>الآية السابقة</span>
        </button>

        <button
          type="button"
          onClick={onNextAyah}
          className="tv-focusable inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <span>الآية التالية</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
};
