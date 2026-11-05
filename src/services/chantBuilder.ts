import { Affirmation, Shloka, Stotram } from '../types';
import {
  ChantScript,
  SpeechLang,
  SpeechSegment,
  iastToSimple,
  soundEngine,
  splitIndicVerse,
  splitSentences,
} from './soundEngine';

/**
 * Turns library items into short speech segments for the sound engine.
 * Sacred text is spoken in its own script by a voice that really knows that
 * script (Devanagari → Hindi/Sanskrit voice, Telugu → Telugu voice). Only when
 * no Indic voice is installed do we fall back to simplified romanisation.
 */

const HALF_VERSE_PAUSE = 450;
const FULL_VERSE_PAUSE = 1100;
const BETWEEN_VERSES_PAUSE = 1700;
const BETWEEN_AFFIRMATIONS_PAUSE = 2800;

interface ChantSource {
  devanagari: string;
  telugu: string;
  transliteration: string;
}

function splitLatinVerse(text: string): Array<{ text: string; strongPause: boolean }> {
  const out: Array<{ text: string; strongPause: boolean }> = [];
  const re = /([^|]+)(\|*)/g;
  let m: RegExpExecArray | null;
  const cleaned = text.replace(/\|\|\s*\d+\s*\|\|/g, '||');
  while ((m = re.exec(cleaned)) !== null) {
    const chunk = iastToSimple(m[1].trim());
    if (!chunk) continue;
    const words = chunk.split(/\s+/);
    const strong = m[2].length !== 1;
    for (let i = 0; i < words.length; i += 6) {
      out.push({ text: words.slice(i, i + 6).join(' '), strongPause: i + 6 >= words.length ? strong : false });
    }
  }
  return out;
}

const usingGemini = () => soundEngine.getVoiceEngine() === 'gemini';

/** Which language/text will actually be used for chanting with the voices on this device. */
export function resolveChantLanguage(preferred: ChantScript, engine = soundEngine.getVoiceEngine()): SpeechLang | 'romanised' {
  // Gemini reads both scripts natively, so it always gets the real script
  if (engine === 'gemini') return preferred === 'telugu' ? 'te' : 'sa';
  const hasTe = soundEngine.hasVoiceFor('te');
  const hasSa = soundEngine.hasVoiceFor('sa');
  if (preferred === 'telugu' && hasTe) return 'te';
  if (hasSa) return 'sa';
  if (hasTe) return 'te';
  return 'romanised';
}

function chantLines(src: ChantSource, preferred: ChantScript): Array<{ text: string; lang: SpeechLang; strongPause: boolean }> {
  const lang = resolveChantLanguage(preferred, 'device');
  if (lang === 'te') return splitIndicVerse(src.telugu).map(p => ({ ...p, lang: 'te' as const }));
  if (lang === 'sa') return splitIndicVerse(src.devanagari).map(p => ({ ...p, lang: 'sa' as const }));
  return splitLatinVerse(src.transliteration).map(p => ({ ...p, lang: 'en' as const }));
}

/** Remove verse numbers like ॥ १ ॥ / || 1 || but keep the dandas the voice pauses on. */
function cleanVerse(text: string): string {
  return text.replace(/(॥|\|\|)\s*[\d०-९౦-౯]+\s*(॥|\|\|)/g, '॥').replace(/\s+/g, ' ').trim();
}

/**
 * Segments for one verse. Device voices get short half-lines (they stumble on
 * long text); Gemini gets the whole verse in one request, which sounds more
 * natural and keeps the number of (billed) requests low.
 */
function verseSegments(
  src: ChantSource,
  script: ChantScript,
  meta: SpeechSegment['meta'],
  lastPause: number,
  hindi = false
): SpeechSegment[] {
  // Hindi/Awadhi texts (Hanuman Chalisa) are always chanted from the Devanagari with a
  // Hindi voice; the Telugu script is still shown for reading.
  const audioScript: ChantScript = hindi ? 'sanskrit' : script;
  const deviceLines = chantLines(src, audioScript);
  if (usingGemini()) {
    const lang = resolveChantLanguage(audioScript, 'gemini') as SpeechLang;
    return [{
      text: cleanVerse(lang === 'te' ? src.telugu : src.devanagari),
      lang,
      ...(hindi ? { hindi: true } : {}),
      pauseAfterMs: lastPause,
      meta,
      deviceFallback: deviceLines.length
        ? { text: deviceLines.map(l => l.text).join(', '), lang: deviceLines[0].lang }
        : undefined,
    }];
  }
  const segs: SpeechSegment[] = deviceLines.map(l => ({
    text: l.text,
    lang: l.lang,
    pauseAfterMs: l.strongPause ? FULL_VERSE_PAUSE : HALF_VERSE_PAUSE,
    meta,
  }));
  if (segs.length) segs[segs.length - 1].pauseAfterMs = lastPause;
  return segs;
}

function englishSegments(text: string, meta: SpeechSegment['meta']): SpeechSegment[] {
  if (usingGemini()) return [{ text: text.trim(), lang: 'en', pauseAfterMs: 650, meta }];
  return splitSentences(text).map(s => ({ text: s, lang: 'en' as const, pauseAfterMs: 650, meta }));
}

function markEnd(segments: SpeechSegment[], pauseAfterMs?: number): SpeechSegment[] {
  if (segments.length > 0) {
    const last = segments[segments.length - 1];
    last.endsTrack = true;
    if (pauseAfterMs !== undefined) last.pauseAfterMs = pauseAfterMs;
  }
  return segments;
}

export function buildAffirmationSegments(items: Affirmation[]): SpeechSegment[] {
  return items.flatMap(item => {
    const meta = { trackId: item.id };
    // Affirmations the user wrote themselves stay on the device: device voice only
    const segments: SpeechSegment[] = item.isCustom
      ? splitSentences(item.text).map(s => ({ text: s, lang: 'en' as const, pauseAfterMs: 650, meta, private: true }))
      : englishSegments(item.text, meta);
    return markEnd(segments, BETWEEN_AFFIRMATIONS_PAUSE);
  });
}

export function buildShlokaSegments(shloka: Shloka, script: ChantScript, includeMeaning = true): SpeechSegment[] {
  const meta = { trackId: shloka.id };
  const segments = verseSegments(shloka, script, meta, FULL_VERSE_PAUSE);
  if (includeMeaning && shloka.englishMeaning) {
    if (segments.length) segments[segments.length - 1].pauseAfterMs = 1600;
    segments.push(...englishSegments(shloka.englishMeaning, meta));
  }
  return markEnd(segments);
}

export function buildStotramSegments(stotram: Stotram, script: ChantScript, verseIndex?: number): SpeechSegment[] {
  const single = typeof verseIndex === 'number' && stotram.verses[verseIndex];
  const verses = single ? [{ v: stotram.verses[verseIndex!], i: verseIndex! }] : stotram.verses.map((v, i) => ({ v, i }));

  const segments: SpeechSegment[] = [];
  verses.forEach(({ v, i }) => {
    const meta = { trackId: stotram.id, verseIndex: i };
    segments.push(...verseSegments(v, script, meta, BETWEEN_VERSES_PAUSE, stotram.language === 'hindi'));
    if (single && v.englishMeaning) segments.push(...englishSegments(v.englishMeaning, meta));
  });
  return markEnd(segments);
}

/** The opening verses of a stotram (for daily routines); all verses when count is omitted. */
export function buildStotramOpeningSegments(stotram: Stotram, script: ChantScript, count?: number): SpeechSegment[] {
  const verses = stotram.verses.slice(0, count && count > 0 ? count : stotram.verses.length);
  const segments: SpeechSegment[] = [];
  verses.forEach((v, i) => {
    segments.push(
      ...verseSegments(v, script, { trackId: stotram.id, verseIndex: i }, BETWEEN_VERSES_PAUSE, stotram.language === 'hindi')
    );
  });
  return markEnd(segments);
}
