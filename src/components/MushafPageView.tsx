import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  AyahItem,
  FrameColorId,
  FrameStyle,
  MushafMode,
  MushafPageData,
  StoppingPoint,
} from '../types/quran';
import {
  FRAME_COLOR_OPTIONS,
  splitBismillah,
} from '../data/quranConfig';
import { useNumeralFormat } from '../context/NumeralContext';
import {
  parseTajweedText,
  TAJWEED_LEGEND_ITEMS,
  TAJWEED_RULES,
} from '../data/tajweedParser';

interface MushafPageViewProps {
  pageData: MushafPageData | null;
  loading: boolean;
  error: string | null;
  fontSize: number;
  mushafMode: MushafMode;
  isDarkTheme: boolean;
  frameStyle: FrameStyle;
  frameColor: FrameColorId;
  selectedAyahNumber: number | null;
  playingAyahNumber: number | null;
  stoppingPoint: StoppingPoint | null;
  bookmarkedNumbers: Set<number>;
  onSelectAyah: (ayah: AyahItem) => void;
  onClickAyahNumber: (ayah: AyahItem, anchorEl: HTMLElement) => void;
  onPlayFromAyah: (ayah: AyahItem) => void;
  onRetry: () => void;
  continuousMode?: boolean;
  isFirstContinuous?: boolean;
  isLastContinuous?: boolean;
  onPrevPage?: () => void;
  onNextPage?: () => void;
  hasPrevPage?: boolean;
  hasNextPage?: boolean;
}

const CornerOrnament: React.FC<{ color: string; positionClass: string; rotateDeg: number }> = ({
  color,
  positionClass,
  rotateDeg,
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 48 48"
    className={`pointer-events-none absolute w-10 h-10 md:w-12 md:h-12 ${positionClass}`}
    style={{ transform: `rotate(${rotateDeg}deg)`, color }}
    fill="none"
  >
    <path
      d="M4 4 H24 C15 4 10 9 10 18 V4 M4 4 V24 C4 15 9 10 18 10 H4"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <path
      d="M8 8 L16 16 M14 4 L22 12 M4 14 L12 22"
      stroke="currentColor"
      strokeWidth="1"
      strokeOpacity="0.65"
    />
    <circle cx="10" cy="10" r="2.2" fill="currentColor" fillOpacity="0.85" />
    <path
      d="M26 4 H40 M4 26 V40"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeOpacity="0.55"
    />
  </svg>
);

export const MushafPageView: React.FC<MushafPageViewProps> = ({
  pageData,
  loading,
  error,
  fontSize,
  mushafMode,
  isDarkTheme,
  frameStyle,
  frameColor,
  selectedAyahNumber,
  playingAyahNumber,
  stoppingPoint,
  bookmarkedNumbers,
  onSelectAyah,
  onClickAyahNumber,
  onPlayFromAyah,
  onRetry,
  continuousMode = false,
  isFirstContinuous = true,
  isLastContinuous = true,
  onPrevPage,
  onNextPage,
  hasPrevPage = false,
  hasNextPage = false,
}) => {
  const { formatNum } = useNumeralFormat();
  const frameHex =
    FRAME_COLOR_OPTIONS.find((c) => c.id === frameColor)?.hex || '#c59b27';

  if (loading && !pageData) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[540px] rounded-xl p-8"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div
          className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin mb-4"
          style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }}
        />
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          جاري تحميل الصفحة المباركة...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[540px] rounded-xl p-8 text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <p className="text-base font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
          تعذر تحميل هذه الصفحة
        </p>
        <p className="text-sm mb-5 max-w-md" style={{ color: 'var(--text-secondary)' }}>
          {error}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="tv-focusable px-5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer"
          style={{
            backgroundColor: 'var(--accent)',
            color: 'var(--accent-fg)',
          }}
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (!pageData || pageData.ayahs.length === 0) {
    return null;
  }

  const firstAyah = pageData.ayahs[0];
  const uniqueSurahs = Array.from(
    new Map(pageData.ayahs.map((a) => [a.surah.number, a.surah])).values()
  );
  const headerSurahNames = uniqueSurahs.map((s) => s.name).join(' — ');

  const outerFrameStyle: React.CSSProperties =
    frameStyle === 'none'
      ? {
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-hairline)',
        }
      : {
          backgroundColor: 'var(--bg-elevated)',
          border: `2px solid ${frameHex}`,
          boxShadow: `inset 0 0 0 4px var(--bg-elevated), inset 0 0 0 5.5px ${frameHex}66`,
        };

  const radiusClass = continuousMode
    ? `${isFirstContinuous ? 'rounded-t-xl' : 'rounded-t-none'} ${
        isLastContinuous ? 'rounded-b-xl' : 'rounded-b-none'
      }`
    : 'rounded-xl';

  const overlapClass =
    continuousMode && !isFirstContinuous
      ? frameStyle === 'none'
        ? '-mt-px'
        : '-mt-[2px]'
      : '';

  return (
    <article
      data-mushaf-page={pageData.page}
      aria-label={`صفحة ${pageData.page}`}
      className={`relative flex flex-col justify-between transition-colors ${radiusClass} ${overlapClass} ${
        continuousMode
          ? frameStyle === 'none'
            ? `${isFirstContinuous ? 'pt-6' : 'pt-4'} ${isLastContinuous ? 'pb-6' : 'pb-2'} px-6 md:px-10 min-h-0`
            : `${isFirstContinuous ? 'pt-7' : 'pt-4'} ${isLastContinuous ? 'pb-7' : 'pb-2.5'} px-7 md:px-12 min-h-0`
          : frameStyle === 'none'
          ? 'min-h-[580px] px-6 py-6 md:px-10 md:py-8'
          : 'min-h-[580px] px-7 py-7 md:px-12 md:py-10'
      }`}
      style={outerFrameStyle}
    >
      {/* Ornate Islamic Geometric Corner Ornaments */}
      {frameStyle === 'ornate' && (
        <>
          {(!continuousMode || isFirstContinuous) && (
            <>
              <CornerOrnament color={frameHex} positionClass="top-2 right-2" rotateDeg={90} />
              <CornerOrnament color={frameHex} positionClass="top-2 left-2" rotateDeg={0} />
            </>
          )}
          {(!continuousMode || isLastContinuous) && (
            <>
              <CornerOrnament color={frameHex} positionClass="bottom-2 right-2" rotateDeg={180} />
              <CornerOrnament color={frameHex} positionClass="bottom-2 left-2" rotateDeg={270} />
            </>
          )}
        </>
      )}

      {/* Top quiet page header metadata (shown on first page only in continuous auto-scroll) */}
      {(!continuousMode || isFirstContinuous) && (
        <header
          className={`flex items-center justify-between gap-4 text-xs md:text-sm ${
            continuousMode ? 'pb-2.5 mb-3' : 'pb-4 mb-5'
          }`}
          style={{
            borderBottom:
              frameStyle === 'none'
                ? '1px solid var(--border-hairline)'
                : `1px solid ${frameHex}44`,
            color: 'var(--text-secondary)',
          }}
        >
          <div className="flex items-center gap-2 truncate">
            <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
              {headerSurahNames}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">الجزء {formatNum(firstAyah.juz)}</span>
          </div>
          <span
            className="tabular-nums shrink-0 text-sm font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatNum(pageData.page)}
          </span>
        </header>
      )}

      {/* Tajweed Legend Strip when Colored Tajweed Mushaf is active (first page only in continuous mode) */}
      {mushafMode === 'tajweed' && (!continuousMode || isFirstContinuous) && (
        <div
          aria-label="دليل ألوان التجويد"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pb-4 mb-5 text-xs"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          {TAJWEED_LEGEND_ITEMS.map((item) => (
            <span
              key={item.code}
              className="inline-flex items-center gap-1.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: isDarkTheme ? item.darkColor : item.lightColor,
                }}
              />
              <span>{item.title}</span>
            </span>
          ))}
        </div>
      )}

      {/* Mushaf Ayahs Flow */}
      <div
        className="flex-1 text-justify"
        style={{
          fontSize: `${fontSize}px`,
          lineHeight: fontSize >= 36 ? 2.15 : 2.0,
        }}
      >
        {pageData.ayahs.map((ayah) => {
          const isFirstAyahOfSurah = ayah.numberInSurah === 1;
          const { hasBismillahHeader, cleanText } = splitBismillah(
            ayah.text,
            ayah.surah.number,
            ayah.numberInSurah
          );

          const isPlaying = playingAyahNumber === ayah.number;
          const isSelected = selectedAyahNumber === ayah.number;
          const isStoppingPoint = stoppingPoint?.globalAyahNumber === ayah.number;
          const isBookmarked = bookmarkedNumbers.has(ayah.number);

          const useTajweed = mushafMode === 'tajweed' && Boolean(ayah.tajweedText);
          const tajweedSegments = useTajweed
            ? parseTajweedText(ayah.tajweedText || '')
            : null;

          return (
            <React.Fragment key={ayah.number}>
              {isFirstAyahOfSurah && (
                <div className="my-6 first:mt-1 select-none">
                  {/* Surah Header Banner */}
                  <div
                    className="relative flex flex-col items-center justify-center py-4 px-6 rounded-lg text-center"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border:
                        frameStyle === 'none'
                          ? '1px solid var(--border-hairline)'
                          : `1px solid ${frameHex}66`,
                    }}
                  >
                    <div className="flex items-center gap-4 w-full justify-center">
                      <span
                        className="hidden sm:block h-px flex-1 max-w-[120px]"
                        style={{
                          backgroundColor:
                            frameStyle === 'none' ? 'var(--border-hairline)' : `${frameHex}55`,
                        }}
                      />
                      <h2
                        className="font-quran font-bold tracking-normal"
                        style={{
                          fontSize: `${Math.max(24, Math.min(34, fontSize * 0.9))}px`,
                          color: frameStyle === 'none' ? 'var(--accent)' : frameHex,
                        }}
                      >
                        {ayah.surah.name}
                      </h2>
                      <span
                        className="hidden sm:block h-px flex-1 max-w-[120px]"
                        style={{
                          backgroundColor:
                            frameStyle === 'none' ? 'var(--border-hairline)' : `${frameHex}55`,
                        }}
                      />
                    </div>
                    <p
                      className="font-ui text-xs mt-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {ayah.surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">
                        {formatNum(ayah.surah.numberOfAyahs)} آية
                      </span>
                    </p>
                  </div>

                  {hasBismillahHeader && (
                    <p
                      className="font-quran text-center my-5"
                      style={{
                        fontSize: `${Math.max(24, fontSize * 0.92)}px`,
                        color: 'var(--text-primary)',
                      }}
                    >
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </p>
                  )}
                </div>
              )}

              <span
                role="button"
                tabIndex={0}
                data-ayah-global={ayah.number}
                data-tv-ayah="true"
                aria-label={`${ayah.surah.name} الآية ${ayah.numberInSurah}`}
                onClick={() => onSelectAyah(ayah)}
                onDoubleClick={() => onPlayFromAyah(ayah)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectAyah(ayah);
                  }
                }}
                className="tv-focusable font-quran inline rounded-md px-1 py-0.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: isPlaying
                    ? 'var(--accent-soft)'
                    : isSelected
                    ? 'var(--bg-surface)'
                    : 'transparent',
                  color: isPlaying ? 'var(--accent)' : 'var(--text-primary)',
                  boxShadow:
                    isPlaying || isSelected
                      ? 'inset 0 -2px 0 0 var(--accent)'
                      : isStoppingPoint
                      ? 'inset 0 -1px 0 0 var(--text-muted)'
                      : 'none',
                }}
              >
                {tajweedSegments
                  ? tajweedSegments.map((seg, idx) => {
                      const ruleInfo = seg.rule ? TAJWEED_RULES[seg.rule] : null;
                      const segColor = ruleInfo
                        ? isDarkTheme
                          ? ruleInfo.darkColor
                          : ruleInfo.lightColor
                        : undefined;
                      return (
                        <span
                          key={idx}
                          title={ruleInfo?.label}
                          style={segColor ? { color: segColor } : undefined}
                        >
                          {seg.text}
                        </span>
                      );
                    })
                  : cleanText}{' '}
              </span>

              {/* Dedicated Clickable Ayah-End Number Button for Instant Save / Bookmark Menu */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClickAyahNumber(ayah, e.currentTarget);
                }}
                title="اضغط لحفظ نقطة التوقف أو الخيارات"
                aria-label={`خيارات الحفظ للآية ${ayah.numberInSurah}`}
                className="tv-focusable font-quran inline-flex items-center gap-0.5 mx-1 px-1.5 py-0.5 rounded-md select-none tabular-nums cursor-pointer align-baseline transition-colors hover:opacity-90"
                style={{
                  backgroundColor: isStoppingPoint
                    ? 'var(--accent-soft)'
                    : isBookmarked
                    ? 'var(--bg-surface)'
                    : 'transparent',
                  color:
                    isStoppingPoint || isPlaying || isSelected
                      ? 'var(--accent)'
                      : frameStyle !== 'none'
                      ? frameHex
                      : 'var(--text-secondary)',
                  fontSize: `${Math.max(17, fontSize * 0.74)}px`,
                }}
              >
                ﴿{formatNum(ayah.numberInSurah)}
                {isStoppingPoint ? ' ◈' : isBookmarked ? ' ★' : ''}
                {ayah.sajda ? ' ۩' : ''}
                ﴾
              </button>{' '}
            </React.Fragment>
          );
        })}
      </div>

      {/* Bottom quiet page footer */}
      <footer
        className={`flex items-center gap-4 text-xs ${
          continuousMode ? 'pt-2 mt-2 justify-center' : 'justify-between pt-5 mt-8'
        }`}
        style={{
          borderTop:
            frameStyle === 'none'
              ? '1px solid var(--border-hairline)'
              : `1px solid ${frameHex}44`,
          color: 'var(--text-muted)',
        }}
      >
        {continuousMode ? (
          <span
            className="tabular-nums text-sm md:text-base font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {formatNum(pageData.page)}
          </span>
        ) : (
          <>
            <div className="flex items-center gap-2">
              {onPrevPage && (
                <button
                  type="button"
                  onClick={onPrevPage}
                  disabled={!hasPrevPage}
                  className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-35"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>السابقة</span>
                </button>
              )}
              {onNextPage && (
                <button
                  type="button"
                  onClick={onNextPage}
                  disabled={!hasNextPage}
                  className="tv-focusable inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer disabled:opacity-35"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <span>التالية</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span
              className="tabular-nums text-sm md:text-base font-bold"
              style={{ color: 'var(--text-primary)' }}
            >
              {formatNum(pageData.page)}
            </span>
          </>
        )}
      </footer>
    </article>
  );
};
