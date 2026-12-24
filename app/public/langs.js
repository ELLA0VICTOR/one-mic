// Every language One Mic knows, used by both the phone and the server.
// code: [name in its own language, English name, name given to the translator, can be spoken into the microphone]
const ALL = {
  en: ['English', 'English', 'English', 1], es: ['Español', 'Spanish', 'Spanish', 1], fr: ['Français', 'French', 'French', 1], pt: ['Português', 'Portuguese', 'Brazilian Portuguese', 1],
  zh: ['简体中文', 'Simplified Chinese', 'Simplified Chinese (Mandarin)', 1], tw: ['繁體中文', 'Traditional Chinese', 'Traditional Chinese as written in Taiwan', 0], vi: ['Tiếng Việt', 'Vietnamese', 'Vietnamese', 1], id: ['Bahasa Indonesia', 'Indonesian', 'Indonesian', 1],
  ko: ['한국어', 'Korean', 'Korean', 1], ja: ['日本語', 'Japanese', 'Japanese', 1], hi: ['हिन्दी', 'Hindi', 'Hindi', 1], ar: ['العربية', 'Arabic', 'Modern Standard Arabic', 1],
  am: ['አማርኛ', 'Amharic', 'Amharic', 0], bn: ['বাংলা', 'Bengali', 'Bengali', 1], cs: ['Čeština', 'Czech', 'Czech', 1], nl: ['Nederlands', 'Dutch', 'Dutch', 1], tl: ['Filipino', 'Filipino', 'Filipino (Tagalog)', 1],
  de: ['Deutsch', 'German', 'German', 1], el: ['Ελληνικά', 'Greek', 'Greek', 1], ha: ['Hausa', 'Hausa', 'Hausa', 1], hu: ['Magyar', 'Hungarian', 'Hungarian', 1], ig: ['Igbo', 'Igbo', 'Igbo', 0], it: ['Italiano', 'Italian', 'Italian', 1],
  ms: ['Bahasa Melayu', 'Malay', 'Malay (Malaysia)', 1], mr: ['मराठी', 'Marathi', 'Marathi', 1], ne: ['नेपाली', 'Nepali', 'Nepali', 1], fa: ['فارسی', 'Persian', 'Persian (Farsi)', 1], pl: ['Polski', 'Polish', 'Polish', 1], pa: ['ਪੰਜਾਬੀ', 'Punjabi', 'Punjabi in Gurmukhi script', 1],
  ro: ['Română', 'Romanian', 'Romanian', 1], ru: ['Русский', 'Russian', 'Russian', 1], sw: ['Kiswahili', 'Swahili', 'Swahili', 1], ta: ['தமிழ்', 'Tamil', 'Tamil', 1], te: ['తెలుగు', 'Telugu', 'Telugu', 1], th: ['ไทย', 'Thai', 'Thai', 0],
  tr: ['Türkçe', 'Turkish', 'Turkish', 1], uk: ['Українська', 'Ukrainian', 'Ukrainian', 1], ur: ['اردو', 'Urdu', 'Urdu', 0], uz: ['Oʻzbekcha', 'Uzbek', 'Uzbek in Latin script', 1], yo: ['Yorùbá', 'Yoruba', 'Yoruba with full tone marks', 0]
};
const pick = i => Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v[i]]));
export const LANGS = pick(0), ENGLISH = pick(1), FULL = pick(2);
export const SPOKEN = Object.keys(ALL).filter(k => ALL[k][3]);
export const has = k => typeof k === 'string' && Object.hasOwn(ALL, k);
export const dir = k => ['ar', 'fa', 'ur'].includes(k) ? 'rtl' : 'ltr';
// The code browsers and the speech service expect, where it differs from ours.
export const tag = k => ({ zh: 'zh-Hans', tw: 'zh-Hant', tl: 'fil' })[k] || k;
// Written without spaces between words.
export const joined = k => k === 'zh' || k === 'ja' || k === 'tw' || k === 'th';
// Our code for a phone's language setting, or nothing.
export function fromPhone(s = '') { s = s.toLowerCase(); if (/^zh-(tw|hk|mo|hant)/.test(s)) return 'tw'; if (s.startsWith('fil')) return 'tl'; const k = s.split('-')[0]; return has(k) && k !== 'tw' ? k : ''; }
