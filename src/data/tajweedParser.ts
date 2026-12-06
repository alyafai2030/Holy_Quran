export interface TajweedSegment {
  text: string;
  rule: string | null;
}

export interface TajweedRuleInfo {
  label: string;
  lightColor: string;
  darkColor: string;
}

export const TAJWEED_RULES: Record<string, TajweedRuleInfo> = {
  g: { label: 'غنة', lightColor: '#15803d', darkColor: '#4ade80' },
  f: { label: 'إخفاء', lightColor: '#0f766e', darkColor: '#2dd4bf' },
  c: { label: 'إخفاء شفوي', lightColor: '#0f766e', darkColor: '#2dd4bf' },
  i: { label: 'إقلاب', lightColor: '#7c3aed', darkColor: '#a78bfa' },
  a: { label: 'إدغام بغنة', lightColor: '#16a34a', darkColor: '#4ade80' },
  w: { label: 'إدغام', lightColor: '#0d9488', darkColor: '#5eead4' },
  q: { label: 'قلقلة', lightColor: '#0284c7', darkColor: '#38bdf8' },
  n: { label: 'مد طبيعي', lightColor: '#b45309', darkColor: '#fbbf24' },
  d: { label: 'مد صلة/بدل', lightColor: '#b45309', darkColor: '#fbbf24' },
  p: { label: 'مد عارض', lightColor: '#d97706', darkColor: '#fb923c' },
  o: { label: 'مد واجب/جائز', lightColor: '#c83232', darkColor: '#f87171' },
  m: { label: 'مد لازم', lightColor: '#991b1b', darkColor: '#fb7185' },
  h: { label: 'همزة وصل', lightColor: '#78716c', darkColor: '#9ca3af' },
  l: { label: 'لام شمسية', lightColor: '#78716c', darkColor: '#9ca3af' },
  s: { label: 'حرف صامت', lightColor: '#78716c', darkColor: '#9ca3af' },
  u: { label: 'إدغام بلا غنة', lightColor: '#78716c', darkColor: '#9ca3af' },
};

export const TAJWEED_LEGEND_ITEMS: Array<{
  code: string;
  title: string;
  lightColor: string;
  darkColor: string;
}> = [
  { code: 'm', title: 'مد لازم (٦)', lightColor: '#991b1b', darkColor: '#fb7185' },
  { code: 'o', title: 'مد واجب', lightColor: '#c83232', darkColor: '#f87171' },
  { code: 'n', title: 'مد طبيعي', lightColor: '#b45309', darkColor: '#fbbf24' },
  { code: 'q', title: 'قلقلة', lightColor: '#0284c7', darkColor: '#38bdf8' },
  { code: 'g', title: 'غنة', lightColor: '#15803d', darkColor: '#4ade80' },
  { code: 'f', title: 'إخفاء', lightColor: '#0f766e', darkColor: '#2dd4bf' },
  { code: 'i', title: 'إقلاب', lightColor: '#7c3aed', darkColor: '#a78bfa' },
  { code: 'h', title: 'لا يُلفظ / وصل', lightColor: '#78716c', darkColor: '#9ca3af' },
];

/**
 * Parses alquran.cloud `quran-tajweed` bracket format like:
 * `بِسْمِ [h:1[ٱ]للَّهِ [h:2[ٱ][l[ل]رَّحْمَ[n[ـٰ]نِ`
 * into clean flat text + rule segments without any stray brackets.
 */
export function parseTajweedText(input: string): TajweedSegment[] {
  if (!input) return [];

  const segments: TajweedSegment[] = [];
  const ruleStack: Array<string | null> = [null];
  let buffer = '';
  let i = 0;

  const flush = () => {
    if (buffer.length > 0) {
      const currentRule = ruleStack[ruleStack.length - 1] || null;
      const last = segments[segments.length - 1];
      if (last && last.rule === currentRule) {
        last.text += buffer;
      } else {
        segments.push({ text: buffer, rule: currentRule });
      }
      buffer = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];

    if (ch === '[') {
      // Match `[code` or `[code:digits` followed by `[`
      const slice = input.slice(i);
      const match = slice.match(/^\[([a-z]+)(?::\d+)?\[/);
      if (match) {
        flush();
        ruleStack.push(match[1]);
        i += match[0].length;
        continue;
      }
    }

    if (ch === ']' && ruleStack.length > 1) {
      flush();
      ruleStack.pop();
      i += 1;
      continue;
    }

    buffer += ch;
    i += 1;
  }

  flush();
  return segments;
}
