import React from 'react';
import { Check, Columns2, FileText, Minus, Palette, Plus, X } from 'lucide-react';
import type {
  FrameColorId,
  FrameStyle,
  MushafMode,
  ScrollSpeed,
  SpreadMode,
  ThemeId,
} from '../types/quran';
import {
  FRAME_COLOR_OPTIONS,
  FRAME_STYLE_OPTIONS,
  getScrollSpeedInfo,
  RECITER_OPTIONS,
  SCROLL_SPEED_PRESETS,
  TAFSIR_OPTIONS,
  THEME_OPTIONS,
  toArabicDigits,
} from '../data/quranConfig';

interface AppearanceModalProps {
  open: boolean;
  mushafMode: MushafMode;
  onChangeMushafMode: (mode: MushafMode) => void;
  frameStyle: FrameStyle;
  onChangeFrameStyle: (style: FrameStyle) => void;
  frameColor: FrameColorId;
  onChangeFrameColor: (color: FrameColorId) => void;
  theme: ThemeId;
  onChangeTheme: (t: ThemeId) => void;
  fontSize: number;
  onChangeFontSize: (delta: number) => void;
  spreadMode: SpreadMode;
  onChangeSpreadMode: (mode: SpreadMode) => void;
  scrollSpeed: ScrollSpeed;
  onChangeScrollSpeed: (speed: ScrollSpeed) => void;
  reciterId: string;
  onChangeReciter: (id: string) => void;
  tafsirEdition: string;
  onChangeTafsirEdition: (id: string) => void;
  onClose: () => void;
}

export const AppearanceModal: React.FC<AppearanceModalProps> = ({
  open,
  mushafMode,
  onChangeMushafMode,
  frameStyle,
  onChangeFrameStyle,
  frameColor,
  onChangeFrameColor,
  theme,
  onChangeTheme,
  fontSize,
  onChangeFontSize,
  spreadMode,
  onChangeSpreadMode,
  scrollSpeed,
  onChangeScrollSpeed,
  reciterId,
  onChangeReciter,
  tafsirEdition,
  onChangeTafsirEdition,
  onClose,
}) => {
  if (!open) return null;

  const speedInfo = getScrollSpeedInfo(scrollSpeed);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات الواجهة والمظهر والبرواز"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl p-6 shadow-2xl"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between gap-4 pb-4 mb-6"
          style={{ borderBottom: '1px solid var(--border-hairline)' }}
        >
          <div>
            <h2 className="text-xl font-bold">إعدادات واجهة المصحف والبرواز والألوان</h2>
            <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
              اختر بين المصحف العادي ومصحف التجويد الملون، وحدد شكل ولون البرواز والخلفية
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="tv-focusable p-2.5 rounded-lg cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Mushaf Interface Selector (Classic vs Colored Tajweed) */}
        <div className="mb-7">
          <h3 className="text-sm font-semibold mb-3">نوع واجهة المصحف</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeMushafMode('classic')}
              className="tv-focusable flex items-center justify-between gap-3 p-4 rounded-xl text-right cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border:
                  mushafMode === 'classic'
                    ? '2px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
              }}
            >
              <div>
                <p className="text-sm font-semibold">المصحف العادي (الواجهة الكلاسيكية)</p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  خط عثماني صافي بلون موحد مريح للقراءة المسترسلة
                </p>
              </div>
              {mushafMode === 'classic' && (
                <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              )}
            </button>

            <button
              type="button"
              onClick={() => onChangeMushafMode('tajweed')}
              className="tv-focusable flex items-center justify-between gap-3 p-4 rounded-xl text-right cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border:
                  mushafMode === 'tajweed'
                    ? '2px solid var(--accent)'
                    : '1px solid var(--border-hairline)',
              }}
            >
              <div>
                <p className="text-sm font-semibold flex items-center gap-2">
                  <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <span>المصحف الملون (مصحف التجويد)</span>
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  تلوين أحكام التجويد (المدود، الغنة، القلقلة، الإخفاء، الإقلاب)
                </p>
              </div>
              {mushafMode === 'tajweed' && (
                <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
              )}
            </button>
          </div>
        </div>

        {/* 2. Mushaf Page Frame Style & Colors */}
        <div className="mb-7">
          <h3 className="text-sm font-semibold mb-3">البرواز حول الصفحات وألوانه</h3>
          <div
            className="rounded-xl p-4 space-y-4"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <div className="grid grid-cols-3 gap-2.5">
              {FRAME_STYLE_OPTIONS.map((opt) => {
                const active = frameStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeFrameStyle(opt.id)}
                    className="tv-focusable py-2.5 px-3 rounded-lg text-xs md:text-sm font-medium cursor-pointer text-center"
                    style={{
                      backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                      color: active ? 'var(--accent-fg)' : 'var(--text-primary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {opt.name}
                  </button>
                );
              })}
            </div>

            {frameStyle !== 'none' && (
              <div>
                <p className="text-xs font-medium mb-2.5" style={{ color: 'var(--text-secondary)' }}>
                  اختر لون البرواز:
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {FRAME_COLOR_OPTIONS.map((c) => {
                    const active = frameColor === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onChangeFrameColor(c.id)}
                        className="tv-focusable inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: active
                            ? `2px solid ${c.hex}`
                            : '1px solid var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. Background Color Themes */}
        <div className="mb-7">
          <h3 className="text-sm font-semibold mb-3">لون خلفية المصحف</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeTheme(opt.id)}
                  className="tv-focusable flex items-center justify-between gap-3 p-4 rounded-xl text-right cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: active
                      ? '2px solid var(--accent)'
                      : '1px solid var(--border-hairline)',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-10 h-10 rounded-lg flex items-center justify-center font-quran text-lg font-bold shrink-0"
                      style={{
                        backgroundColor: opt.swatchBg,
                        color: opt.swatchText,
                        border: '1px solid rgba(128,128,128,0.25)',
                      }}
                    >
                      ق
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{opt.name}</p>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        {opt.subtitle}
                      </p>
                    </div>
                  </div>
                  {active && <Check className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Font Size & Page Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-7">
          <div>
            <h3 className="text-sm font-semibold mb-3">حجم خط الآيات</h3>
            <div
              className="flex items-center justify-between gap-3 p-3 rounded-xl"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <button
                type="button"
                onClick={() => onChangeFontSize(-2)}
                className="tv-focusable px-4 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Minus className="w-4 h-4" />
                <span>تصغير</span>
              </button>
              <span className="text-base font-bold tabular-nums">
                {toArabicDigits(fontSize)} px
              </span>
              <button
                type="button"
                onClick={() => onChangeFontSize(2)}
                className="tv-focusable px-4 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Plus className="w-4 h-4" />
                <span>تكبير</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-3">نمط عرض الصفحات</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onChangeSpreadMode(1)}
                className="tv-focusable flex items-center justify-center gap-2 p-3.5 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: spreadMode === 1 ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: spreadMode === 1 ? 'var(--accent-fg)' : 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <FileText className="w-4 h-4" />
                <span>صفحة واحدة</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeSpreadMode(2)}
                className="tv-focusable flex items-center justify-center gap-2 p-3.5 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: spreadMode === 2 ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: spreadMode === 2 ? 'var(--accent-fg)' : 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                <Columns2 className="w-4 h-4" />
                <span>صفحتين</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5. Customizable Auto-Scroll Speed & Default Reciter / Tafsir */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold">ضبط سرعة التمرير التلقائي</h3>
              <span className="text-xs tabular-nums" style={{ color: 'var(--accent)' }}>
                {speedInfo.label} ({toArabicDigits(speedInfo.clamped)}/١٠ · ~
                {toArabicDigits(speedInfo.approxSecondsPerPage)} ث/صفحة)
              </span>
            </div>

            <div
              className="p-3.5 rounded-xl space-y-3"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onChangeScrollSpeed(Math.max(1, speedInfo.clamped - 1))}
                  aria-label="إبطاء التمرير"
                  className="tv-focusable p-2 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>

                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={speedInfo.clamped}
                  onChange={(e) => onChangeScrollSpeed(Number(e.target.value))}
                  aria-label="شريط سرعة التمرير التلقائي"
                  className="flex-1 accent-[var(--accent)] cursor-pointer"
                />

                <button
                  type="button"
                  onClick={() => onChangeScrollSpeed(Math.min(10, speedInfo.clamped + 1))}
                  aria-label="تسريع التمرير"
                  className="tv-focusable p-2 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {SCROLL_SPEED_PRESETS.map((preset) => (
                  <button
                    key={preset.speed}
                    type="button"
                    onClick={() => onChangeScrollSpeed(preset.speed)}
                    className="tv-focusable px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer flex-1 whitespace-nowrap"
                    style={{
                      backgroundColor:
                        speedInfo.clamped === preset.speed ? 'var(--accent)' : 'var(--bg-surface)',
                      color:
                        speedInfo.clamped === preset.speed
                          ? 'var(--accent-fg)'
                          : 'var(--text-secondary)',
                      border: '1px solid var(--border-hairline)',
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="pref-reciter" className="block text-sm font-semibold mb-2">
                القارئ الافتراضي
              </label>
              <select
                id="pref-reciter"
                value={reciterId}
                onChange={(e) => onChangeReciter(e.target.value)}
                className="tv-focusable w-full px-3 py-2.5 rounded-xl text-sm"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {RECITER_OPTIONS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.style})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pref-tafsir" className="block text-sm font-semibold mb-2">
                كتاب التفسير المعتمد
              </label>
              <select
                id="pref-tafsir"
                value={tafsirEdition}
                onChange={(e) => onChangeTafsirEdition(e.target.value)}
                className="tv-focusable w-full px-3 py-2.5 rounded-xl text-sm"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-hairline)',
                }}
              >
                {TAFSIR_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
