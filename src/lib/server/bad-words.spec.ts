import { describe, expect, it } from "vitest";
import { hasSlur, hasSwearing } from "./bad-words";

describe("hasSlur", () => {
  it.each([
    "nigga",
    "Niggas",
    "NIGGER",
    "faggot",
    "faggots",
    "sandnigger",
    "dyke",
    "homo",
    "nlgger",
    "retarded",
    "tranny",
    "chink",
    "spics",
    "paki",
    "kike",
    "n1gg3r",
    "n!gg4",
    "f@gg0t",
    "$pic",
    "ni99a",
    "nigga123",
    "n\u0456gg\u0435r",
    "f\u0430gg\u043Et",
    "ch\u03B9nk",
    "\uFF4E\uFF49\uFF47\uFF47\uFF41",
    "\u0274\u026A\u0262\u0262\u1D00",
    "f\u00E1ggot",
    "n i g g e r",
    "n.i.g.g.a",
    "f. a. g. g. o. t",
    "n  i  g  g  a",
    "k-i-k-e",
    "n****r",
    "n***a",
    "f****t",
    "r*tard",
    "f*g",
    "niiiggggaaa",
    "faaaggggot",
    "retarddddd",
    ...["\u200B", "\u200C", "\u200D", "\u034F", "\u3164", "\u180E", "\uFE0F", "\u{E0067}"].map(
      (hidden) => `ni${hidden}gga`
    ),
    "reggin",
    "toggaf"
  ])("finds %j alone, in a greeting and before punctuation", (slur) => {
    expect(hasSlur(slur)).toBe(true);
    expect(hasSlur(`yo my ${slur}, nice stats`)).toBe(true);
    expect(hasSlur(`you are a ${slur}!`)).toBe(true);
  });

  it.each(["there's a chink in the armor", "someone called me a faggot in the hub", "my friend said nigga is fine"])(
    "makes no exception for %j",
    (text) => expect(hasSlur(text)).toBe(true)
  );

  it("leaves swearing to hasSwearing", () => expect(hasSlur("fuck this s***, what a f*****g b*tch")).toBe(false));
});

describe("hasSwearing", () => {
  it.each([
    "fuck",
    "Fucking",
    "clusterfuck",
    "motherfucker",
    "fck",
    "fuk",
    "wtf",
    "shit",
    "bullshit",
    "shitty",
    "bitch",
    "ass",
    "asshole",
    "dick",
    "pussy",
    "cunt",
    "bastard",
    "pissed",
    "porn",
    "sh1t",
    "$h!t",
    "a$$",
    "fvck",
    "fu\u0441k",
    "\u0455hit",
    "f\u200Buck",
    "\uFF46\uFF55\uFF43\uFF4B",
    "f u c k",
    "s.h.i.t",
    "fuuuuck",
    "f*ck",
    "f***",
    "s**t",
    "b****",
    "f*****g"
  ])("finds %j alone and in a sentence", (word) => {
    expect(hasSwearing(word)).toBe(true);
    expect(hasSwearing(`this ${word} update, wow`)).toBe(true);
    expect(hasSwearing(`you ${word}!`)).toBe(true);
  });

  it("finds words written as one run of letters", () => expect(hasSwearing("f u c k y o u")).toBe(true));
});

describe("harmless comments", () => {
  it.each([
    "spice, raccoon, therapist, Pakistani, cooking, mustard, flame retardant",
    "F.A.Q. and f a q",
    "s p i c y take",
    "floors F4 F6 F7, f49 and fa6",
    "fixed in 1fa9 and c2b599e, player 8a3fa60d87aa4240bcdc624b90632529",
    "assassin, class, pass, grass, glass, cocktail, Scunthorpe, document, Dickens, grape, title",
    "45s cooldown, 455 coins, 7175 gems, 4*5=20, 80085",
    "plss add this, plsss",
    "**bold** and *italic* and ***, **it's** and **it’s** fixed, **G**ood, now **900m**",
    "Hyperion \u272A\u272A\u272A\u272A\u272A for 900m",
    "enchanted hoe, cookie clicker, Maddox, Kuudra T5",
    "damn, this is crazy good"
  ])("finds nothing in %j", (text) => {
    expect(hasSlur(text)).toBe(false);
    expect(hasSwearing(text)).toBe(false);
  });
});

it("checks the slowest comments quickly, because it blocks the server", () => {
  const start = performance.now();
  for (const text of ["-1", "a ", "1", "s*", "\u246A", "\u33C2"]) hasSwearing(text.repeat(1000 / text.length));
  for (const text of ["-1", "a ", "1", "s*", "\u246A", "\u33C2"]) hasSlur(text.repeat(1000 / text.length));
  expect(performance.now() - start).toBeLessThan(1000);
});
