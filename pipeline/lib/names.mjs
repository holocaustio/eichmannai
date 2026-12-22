// Name keys shared by resolve.mjs and build-graph.mjs: one place decides when
// two mentions carry the same name.
export const GROUP = {
  PERSON: "PERSON", FAMILY: "FAMILY",
  PLACE: "PLACE", COMMUNITY: "PLACE",
  ORGANIZATION: "ORG", MILITARY_UNIT: "ORG", INSTITUTION: "ORG", BUSINESS: "ORG",
  DOCUMENT: "DOC", EXHIBIT: "DOC", PHOTOGRAPH: "DOC", PUBLICATION: "DOC", WORK: "DOC", OBJECT: "DOC",
  EVENT: "EVENT"
};
// Display group of a record. GROUP above decides which mentions may share a record and is
// left as it is (changing it would change resolution keys and need resolve.mjs again).
// This only says what a record is shown as: a group of people is not a place, and an
// object or a song is not a document.
export const DISPLAY_GROUP = { COMMUNITY: "COLLECTIVE", OBJECT: "OBJECT", WORK: "WORK" };
export const displayGroup = (group, type) => DISPLAY_GROUP[type] || group;
export const TITLES = /\b(dr|mr|mrs|ms|miss|prof|professor|rabbi|judge|colonel|col|captain|capt|major|general|lieutenant|lt|sergeant|sgt|ss|obersturmbannfuhrer|sturmbannfuhrer|hauptsturmfuhrer|obersturmfuhrer|untersturmfuhrer|standartenfuhrer|oberfuhrer|brigadefuhrer|gruppenfuhrer|obergruppenfuhrer|reichsfuhrer|minister|count|baron|the|herr|frau)\b\.?/g;
export function fold(s) {
  return (s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/ß/g, "ss").replace(/ł/g, "l").replace(/[’'`"“”]/g, "").replace(/[^a-z0-9/ ]+/g, " ")
    .replace(/^the /, "").replace(/\s+/g, " ").trim();
}
// people only: ranks and titles are not part of the name ("SS-Obersturmbannführer Eichmann")
export function personFold(s) {
  const f = fold(s);
  const out = f.replace(TITLES, " ").replace(/\s+/g, " ").trim();
  // a woman named by surname alone ("Mrs. Brand") is not the man of that surname
  return /^(mrs|ms|miss|frau)\b/.test(f) && !out.includes(" ") ? `${out} (f)` : out;
}
// spelling-variant fold for surnames: the same name in Polish, German, Yiddish, Hebrew transliteration
export function soundFold(s) {
  return personFold(s).replace(/sch/g, "sh").replace(/sz/g, "sh").replace(/cz/g, "ch").replace(/tz/g, "z").replace(/w/g, "v")
    .replace(/ph/g, "f").replace(/ck/g, "k").replace(/c(?=[aou])/g, "k").replace(/y/g, "i").replace(/ie|ei|ee/g, "i")
    .replace(/oe|ö/g, "o").replace(/ue|ü/g, "u").replace(/ae|ä/g, "e").replace(/h(?![aeiou])/g, "").replace(/(.)\1+/g, "$1")
    .replace(/(man|mann)$/, "man");
}
export const UNNAMED = /(\b(unnamed|unknown|anonymous|unidentified)\b|'s\b|’s\b|^(a|an|her|his|my|their|the|one|two|three|several|some|other|another)\b)/i;
export function isUnnamed(m) {
  if (!["PERSON", "FAMILY"].includes(m.entityType)) return false;
  const n = (m.displayNameEn || "").trim();
  return UNNAMED.test(n) || !/^[A-ZÀ-ɏ]/.test(n);
}
export function nameKey(m) {
  const g = GROUP[m.entityType] || "OTHER";
  const ex = (m.displayNameEn + " " + (m.originalName || "")).match(/\b([TN])\s*\/\s*(\d+)\b/);
  if (g === "DOC" && ex) return `DOC:exhibit ${ex[1]}/${ex[2]}`;
  return `${g}:${g === "PERSON" || g === "FAMILY" ? personFold(m.displayNameEn) : fold(m.displayNameEn)}`;
}


// Generic words: "the ghetto", "a German officer", "the Judenrat" name a different
// thing in every testimony. Such a name is resolved only inside its testimony.
const GENERIC = new Set(("a an the of in at on from to for and with by near outside inside its their our my his her " +
  "ghetto ghettos camp camps gas chamber chambers crematorium crematoria barracks barrack block blocks hut huts ramp platform station railway railroad " +
  "train trains wagon wagons car cars truck trucks lorry lorries square street streets road yard courtyard cellar attic bunker bunkers forest forests wood woods " +
  "field fields pit pits grave graves cemetery river bridge town towns city village villages district quarter area region country border house houses home " +
  "building buildings office offices headquarters factory factories workshop workshops hospital hospitals school schools synagogue synagogues prison prisons jail " +
  "police policeman policemen guard guards soldier soldiers officer officers man men woman women child children boy boys girl girls people persons " +
  "army troops forces unit units militia partisans partisan underground council councils committee committees community communities congregation " +
  "judenrat judenrate aeltestenrat jewish jews jew german germans nazi nazis ukrainian ukrainians lithuanian lithuanians polish poles pole hungarian hungarians " +
  "russian russians soviet latvian latvians czech slovak austrian romanian romanians dutch french greek italian bulgarian croatian " +
  "large small big little old new main central local municipal city's upper lower first second third main labor labour work works transport transports " +
  "document documents letter letters order orders report reports list lists book books photograph photographs picture pictures card cards certificate certificates " +
  "pass passes permit permits file files statement statements affidavit affidavits exhibit exhibits note notes telegram telegrams map maps").split(" "));
export function isGeneric(m) {
  const g = GROUP[m.entityType];
  if (!g || g === "PERSON" || g === "FAMILY" || g === "EVENT") return false;
  const toks = fold(m.displayNameEn).split(" ").filter(Boolean);
  return toks.length > 0 && toks.every((t) => GENERIC.has(t));
}
const KIN = /\b(father|mother|brother|sister|son|daughter|uncle|aunt|wife|husband|grandfather|grandmother|grandson|granddaughter|cousin|nephew|niece|child|children|parents|family|friend|fiancee?|in-law|stepfather|stepmother)\s+of\b/i;
const NATIONAL = new Set(["german", "jewish", "polish", "ukrainian", "lithuanian", "hungarian", "russian", "soviet", "czech", "slovak", "austrian", "dutch", "french", "greek",
  "italian", "romanian", "latvian", "estonian", "bulgarian", "croatian", "serbian", "danish", "norwegian", "belgian", "british", "american", "nazi", "ss", "gestapo", "sd", "sipo"]);
export function isUnnamedPerson(m) {
  if (!["PERSON", "FAMILY"].includes(m.entityType)) return false;
  const n = (m.displayNameEn || "").trim();
  if (UNNAMED.test(n) || !/^[A-ZÀ-ɏ]/.test(n) || KIN.test(n)) return true;
  // "German officer", "SS man": only nationality or service words are capitalised
  const caps = n.split(/[\s-]+/).filter((t) => /^[A-ZÀ-ɏ]/.test(t)).map((t) => fold(t));
  return caps.length > 0 && caps.every((t) => NATIONAL.has(t) || GENERIC.has(t));
}
// The resolution key for a mention in a testimony: null for an unnamed person
// (kept inside its passage), testimony-scoped for a generic name, global otherwise.
export function resolutionKey(m, witnessId) {
  if (m.entityType === "EVENT" || isUnnamedPerson(m)) return null;
  const k = nameKey(m);
  if (k.endsWith(":")) return null;
  if (!k.startsWith("DOC:exhibit") && isGeneric(m)) return k.replace(":", `:@${witnessId}:`);
  return k;
}
