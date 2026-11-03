import React from 'react';

type Script = 'latin' | 'telugu' | 'devanagari';

interface VerseTextProps {
  text: string;
  script: Script;
  size?: 'lg' | 'md' | 'sm';
  /** Muted colour for secondary script lines */
  muted?: boolean;
  className?: string;
}

const FONT: Record<Script, string> = {
  latin: 'font-translit',
  telugu: 'font-telugu',
  devanagari: 'font-devanagari',
};

const SIZE: Record<Script, Record<'lg' | 'md' | 'sm', string>> = {
  latin: { lg: 'text-lg sm:text-xl', md: 'text-base sm:text-[17px]', sm: 'text-sm' },
  telugu: { lg: 'text-xl sm:text-2xl', md: 'text-lg sm:text-xl', sm: 'text-sm' },
  devanagari: { lg: 'text-xl sm:text-2xl', md: 'text-lg sm:text-xl', sm: 'text-sm' },
};

/**
 * Splits a verse into its half-lines at the danda marks (। ॥ | ||), keeping
 * verse numbers like "॥ १ ॥" or "|| 1 ||" together, so each line can be read
 * the way it is chanted.
 */
export function splitVerseLines(text: string): string[] {
  return text
    .split(/(?<=[।॥|])\s+(?![\d०-९౦-౯॥|])/u)
    .map(l => l.trim())
    .filter(Boolean);
}

export const VerseText: React.FC<VerseTextProps> = ({ text, script, size = 'md', muted = false, className = '' }) => {
  const lines = splitVerseLines(text);
  return (
    <div
      className={`${FONT[script]} ${SIZE[script][size]} ${
        muted ? 'text-stone-600 dark:text-stone-400' : 'text-stone-900 dark:text-stone-100'
      } ${script === 'latin' ? 'font-medium tracking-[0.01em]' : 'font-semibold'} leading-relaxed space-y-1 ${className}`}
    >
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
};
