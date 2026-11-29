/**
 * Fonts are bundled with the app instead of loaded from Google Fonts, so
 * opening Prana never contacts a third-party server (and works offline).
 *
 * Only the character sets the app actually shows are imported (per-subset files,
 * not the all-subsets `400.css`): the offline worker saves every bundled font when
 * the app is installed, so unused Cyrillic / Greek / Vietnamese files would only
 * add download size.
 *  - latin + latin-ext: English, and romanised Sanskrit with diacritics (ā ṃ ḥ ṣ ṇ)
 *  - devanagari / telugu: the scripts themselves; Latin text in those fonts' stacks
 *    falls through to Playfair Display / Plus Jakarta Sans
 */

// Body text
import '@fontsource/plus-jakarta-sans/latin-300.css';
import '@fontsource/plus-jakarta-sans/latin-ext-300.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-ext-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-ext-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-ext-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-ext-700.css';

// Headings
import '@fontsource/playfair-display/latin-400.css';
import '@fontsource/playfair-display/latin-ext-400.css';
import '@fontsource/playfair-display/latin-600.css';
import '@fontsource/playfair-display/latin-ext-600.css';
import '@fontsource/playfair-display/latin-400-italic.css';
import '@fontsource/playfair-display/latin-ext-400-italic.css';

// Sanskrit / Hindi in Devanagari
import '@fontsource/noto-serif-devanagari/devanagari-400.css';
import '@fontsource/noto-serif-devanagari/devanagari-600.css';

// Romanised Sanskrit (.font-translit)
import '@fontsource/noto-sans/latin-400.css';
import '@fontsource/noto-sans/latin-ext-400.css';
import '@fontsource/noto-sans/latin-500.css';
import '@fontsource/noto-sans/latin-ext-500.css';
import '@fontsource/noto-sans/latin-600.css';
import '@fontsource/noto-sans/latin-ext-600.css';

// Telugu
import '@fontsource/noto-serif-telugu/telugu-400.css';
import '@fontsource/noto-serif-telugu/telugu-600.css';
import '@fontsource/noto-sans-telugu/telugu-400.css';
import '@fontsource/noto-sans-telugu/telugu-600.css';
