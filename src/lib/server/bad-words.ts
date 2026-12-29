import { uncloak } from "#lib/shared/comments";

// Stems also match inside longer words, so keep them out of common ones. The last line of slurs is reversed.
const SLURS = `
  nigger nigga niga nig niglet nlgger nlgga niqqer niqqa ni99er ni99a ni66er ni66a wigger fagot fa99ot fag faggy
  tranny trannie shemale dyke homo retard retarded tard spastic spaz mongoloid chink chingchong chinaman jap gook
  spic spick kike beaner wetback coon negro paki pajeet raghead towelhead jigaboo kaffir dago wop gypsy gyppo
  reggin aggin toggaf
`;
const SLUR_STEMS = "nigg faggot";
const SWEARING = `
  fuk fuking fukin wtf stfu gtfo omfg lmfao idgaf shyt ass dumbass jackass fatass badass smartass arse dick dickhead cock
  cunt pussy pussies piss pissed pissing bastard twat wank wanker wanking prick bollocks bugger douche douchebag tits titties
  boob penis vagina dildo cum jizz horny hentai milf rape raped raping rapist
`;
const SWEARING_STEMS = "fuck fck fcuk phuck shit bitch btch asshole arsehole slut whore porn blowjob cocksuck";

const LEETSPEAK: Record<string, string> = {
  a: "4@",
  b: "8",
  e: "3",
  i: "1!|",
  l: "1!|",
  o: "0",
  s: "5$",
  t: "7",
  u: "v"
};

// A star hides exactly one letter, or f*****g would count as the slur f*g.
const spellings = (list: string) =>
  list
    .trim()
    .split(/\s+/)
    .map((word) =>
      [...word]
        .map((letter, index) => {
          const written = `[${letter}${LEETSPEAK[letter] ?? ""}]+`;
          return index && index < word.length - 1 ? String.raw`(?:${written}|\*)` : written;
        })
        .join("")
    )
    .join("|");

const matcher = (words: string, stems: string) =>
  String.raw`(?<!\p{L})(?:${spellings(words)})[sz5$]*(?!\p{L})|${spellings(stems)}`;

const SLUR = new RegExp(matcher(SLURS, SLUR_STEMS), "gu");
// The last part finds f*** and b****.
const SWEAR = new RegExp(String.raw`${matcher(SWEARING, SWEARING_STEMS)}|(?<![\p{L}\p{N}*'’])[a-z]\*{2,}`, "gu");
const SPLIT_LETTERS = /(?<![a-z0-9])[a-z0-9@$!|]([^a-z0-9]{1,3})[a-z0-9@$!|](?:\1[a-z0-9@$!|])+(?![a-z0-9])/gu;

function finds(pattern: RegExp, text: string) {
  const plain = uncloak(text).replace(SPLIT_LETTERS, (run: string, separator: string) => {
    const word = run.split(separator).join("");
    // The "a" in "a s l u r" joins the run, so try its endings too. Longer ones would block the server.
    return [word, ...Array.from({ length: 20 }, (_, length) => word.slice(-length - 1))].join(" ");
  });
  // With digits it needs two real letters: "45s" is a time, not "ass".
  return (plain.match(pattern) ?? []).some((match) => /[a-z].*[a-z]|^\D+$/.test(match));
}

export const hasSlur = (text: string) => finds(SLUR, text);
export const hasSwearing = (text: string) => finds(SWEAR, text);
