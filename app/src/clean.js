// Hides the strongest swear words and slurs before anyone reads them. Whole words only, so ordinary words are safe.
// It is a short list for six spoken languages, not a judge of what is said.
const LIST = {
  en: 'fuck\\w*|motherfuck\\w*|shit|shitty|bullshit|cunts?|nigg(?:er|a)s?|fagg?ots?|bitch(?:es)?|assholes?|whores?|retards?',
  es: 'mierda|put[ao]s?|hij[oa]s? de puta|joder|cabr[oó]n(?:es)?|co[ñn]o|maric[oó]n(?:es)?|pendej[oa]s?',
  fr: 'merde|putain|putes?|connards?|connasses?|salopes?|encul[ée]s?|p[ée]d[ée]s?',
  pt: 'merda|caralho|put[ao]s?|filh[oa]s? da puta|foda-se|foder|viados?',
  de: 'schei(?:ß|ss)e|arschl[oö]ch(?:er)?|fotzen?|hurensohn|schwuchteln?',
  it: 'merda|cazzo|puttan[ae]|stronz[oiae]|froci[oa]?|vaffanculo'
};
const RULES = Object.fromEntries(Object.entries(LIST).map(([k, v]) => [k, new RegExp(`(?<![\\p{L}\\p{N}])(?:${v})(?![\\p{L}\\p{N}])`, 'giu')]));
export const clean = (text, lang) => RULES[lang] ? text.replace(RULES[lang], w => w[0] + '***') : text;
