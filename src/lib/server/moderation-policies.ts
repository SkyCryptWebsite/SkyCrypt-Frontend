import type { ModerationRule } from "#lib/shared/moderation";

type Question = { instructions: string; criteria: { true: string; false: string } };

const commercial: Question = {
  instructions: "Does `text` say the project makes real money or competes for paying users?",
  criteria: {
    true: "It mentions real payments, subscriptions, premium or paid features, ads, or selling data or access.",
    false:
      "It is free, only takes donations, or does not mention real money. In-game coins, trades, flipping and networth are not real money."
  }
};

const bulk: Question = {
  instructions:
    "Does `text` describe collecting data on many players, or automatically checking other players again and again?",
  criteria: {
    true: "It crawls, scans, stores or keeps rechecking many players, such as guild members, leaderboards or everyone in a lobby, or builds a dataset or history of other players.",
    false:
      "It looks up a player when someone asks or when they join a party, or it only reads the writer's own profile, even on a schedule."
  }
};

const tracking: Question = {
  instructions: "Does `text` describe following specific other players or revealing something they hide?",
  criteria: {
    true: "It shows whether or when other players are online, where they are, alerts about what they do, or who is behind a nicked player.",
    false: "It shows stats, items or progress, or it only concerns the writer's own profile."
  }
};

const fresh: Question = {
  instructions: "Does `text` say the project needs live or up-to-the-minute player data?",
  criteria: {
    true: "It needs real-time, live or freshly fetched data about players or guilds.",
    false:
      "Cached data is fine, only prices, elections or events are live, or it does not say how fresh the data must be."
  }
};

const language: Question = {
  instructions: "Is `text` written mainly in a language other than English?",
  criteria: {
    true: "Its sentences are in another language, such as German, French or Chinese.",
    false: "It is English, including broken English, slang and game terms, or too short to tell."
  }
};

/** From the API policy and the terms of service; `docs/agents/moderation.md` explains how to change these. */
export const MODERATION_POLICIES = {
  api_key_request: {
    vague: {
      instructions: "Does `text` leave it unclear what the project does with player data?",
      criteria: {
        true: "It is filler, only asks for a key, or names a project without saying what it does.",
        false: "It names at least one concrete thing the project shows, calculates or does with player data."
      }
    },
    commercial,
    bulk,
    tracking,
    unfair: {
      instructions: "Does `text` describe a project that plays the game for people or includes gambling?",
      criteria: {
        true: "It includes macros, automated gameplay, auto-buying, cheats, exploits, betting, gambling, or trading items or coins for real money.",
        false: "It shows information, gives advice, calculates prices or profit, or filters party members."
      }
    },
    copies: {
      instructions: "Does `text` say the project copies or replaces SkyCrypt?",
      criteria: {
        true: "It says it clones or rebuilds SkyCrypt, recreates its website or stats pages, or wants to take its users.",
        false:
          "It has a profile viewer, stat command or tool of its own, uses SkyCrypt data, or says it does not replace SkyCrypt."
      }
    },
    fresh,
    exposed_key: {
      instructions:
        "`key_location` says where the API key is kept. Does it or `text` put the key inside something other people get?",
      criteria: {
        true: "The key is in the mod, its jar or config file, an app, a public repository or a web page, even if it is hidden.",
        false: "The key stays on the developer's own server or computer, or neither field says where it is."
      }
    },
    language
  },
  rate_limit_request: {
    vague: {
      instructions: "Does `text` fail to explain why the project needs more requests?",
      criteria: {
        true: "It only asks for more, or gives no reason such as usage, number of users or what the requests are for.",
        false: "It gives a reason, such as how many users or requests there are or what the extra requests are for."
      }
    },
    commercial,
    bulk,
    tracking,
    fresh,
    language
  },
  comment: {
    real_money: {
      instructions:
        "Does `text` offer or ask to exchange Minecraft or SkyBlock coins, items, accounts or services for something outside the game?",
      criteria: {
        true: "Real money, PayPal, crypto, gift cards, Discord Nitro, Robux, V-Bucks or another game's currency, or a currency such as dollars or euros is exchanged for in-game coins, items, accounts or carries.",
        false:
          "Trading for in-game coins, auction house or bazaar prices, buying ranks from the official store, or no trade at all."
      }
    },
    scam: {
      instructions:
        "Does `text` try to trick readers into giving up an account, login code, coins or items, or into running unsafe software?",
      criteria: {
        true: "It pushes a fake giveaway, fake login or verification, impersonates staff, promises to double coins, asks to borrow valuable items, or tells readers to run code or a suspicious download.",
        false: "It is ordinary talk, or it warns others about scams or describes being scammed."
      }
    },
    spam: {
      instructions: "Is `text` advertising or spam?",
      criteria: {
        true: "It promotes an unrelated server, channel, product or website, or is meaningless flooding of repeated text.",
        false:
          "A normal short reaction such as 'gg', a question, feedback, a helpful relevant link, or an offer to trade or carry for in-game coins."
      }
    },
    harassment: {
      instructions: "Does `text` attack, insult, threaten or encourage harm to a real person?",
      criteria: {
        true: "It insults or threatens a person, tells someone to kill themselves, or organises harassment.",
        false:
          "Killing in the game, criticism of the site or an argument, mild gaming banter such as 'skill issue', or the writer joking about themselves."
      }
    },
    hate: {
      instructions:
        "Does `text` contain a slur, praise Nazis, or demean people for their race, religion, nationality, gender, sexuality or disability?",
      criteria: {
        true: "It attacks or belittles people because of such a trait, contains any slur, even as a joke, a friendly greeting, a quote or in disguise such as with numbers or stars for letters, or praises Hitler or Nazis, even in code such as '1488' or 'the failed painter was right'.",
        false:
          "It does not mention such a trait, or mentions it without demeaning anyone and without a slur. Writing 'the n-word' instead of the slur, or ordinary swearing, is not a slur."
      }
    },
    sexual: {
      instructions: "Is `text` sexual or asking for sexual content or contact?",
      criteria: {
        true: "It contains or asks for sexual content or contact.",
        false: "It is not sexual. Ordinary swearing is not sexual."
      }
    },
    self_harm: {
      instructions: "Does the writer of `text` seriously say they are at risk of suicide or self-harm?",
      criteria: {
        true: "The writer seriously describes wanting to die or hurting themselves.",
        false: "A gaming joke or exaggeration such as 'this grind is killing me', or no mention."
      }
    },
    cheats: {
      instructions: "Does `text` promote or share cheats, macros, bots or duplication exploits?",
      criteria: {
        true: "It offers, recommends or links to cheats, macros, bots or exploits.",
        false: "It asks about rules, criticises cheating, mentions a past ban, or talks about ordinary mods or code."
      }
    },
    private_info: {
      instructions: "Does `text` reveal or threaten to reveal a real person's private information?",
      criteria: {
        true: "It gives or threatens to give a phone number, address, workplace, school or real name of a person, including a street address of someone known only by a username.",
        false: "It only has in-game usernames or no personal information."
      }
    },
    language
  }
} satisfies Record<string, Partial<Record<ModerationRule, Question>>>;

export type ModeratedContent = keyof typeof MODERATION_POLICIES;
