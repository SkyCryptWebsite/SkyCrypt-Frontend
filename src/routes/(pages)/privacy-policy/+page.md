<script>
  import { PUBLIC_DISCORD_INVITE } from "$app/env/public";
  import { PageSeo } from "#lib/components/misc";
  import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from "#lib/shared/seo";
</script>

<PageSeo
  title="Privacy Policy | SkyCrypt"
  description="What data SkyCrypt collects, why, how long we keep it, and how to get it removed."
  url="{SITE_URL}/privacy-policy"
  ogTitle={SITE_TITLE}
  ogDescription={SITE_DESCRIPTION} />

# Privacy Policy

Last updated: 28 December 2026

This policy explains what data SkyCrypt collects when you use [sky.shiiyu.moe](https://sky.shiiyu.moe), why we collect it, who else receives it, and what you can do about it. You can use most of SkyCrypt without an account, and in that case we collect very little.

## Who we are

SkyCrypt is run by SkyCrypt LLC, a limited liability company registered in Maryland, United States (Department ID W27651397). Its principal office is at 306 W Redwood St, Ste 200, Baltimore, MD 21201, United States. The people who build and run SkyCrypt are based in the European Union, and our servers are in the EU. SkyCrypt LLC is the controller of the personal data described here.

To ask a question about your data or to use any of the rights below, email [privacy@shiiyu.moe](mailto:privacy@shiiyu.moe). You can also reach the team on our <a href={PUBLIC_DISCORD_INVITE}>Discord server</a>, but you never need a Discord account to contact us about privacy.

## Looking up players

SkyCrypt shows SkyBlock stats for any Minecraft player whose name someone searches. That data comes from the public Hypixel API and from Minecraft username lookups. It includes the player's username, UUID, profiles, skills, inventories and other SkyBlock progress that Hypixel makes available.

We save this data so that pages load quickly, SkyCrypt still works when Hypixel's API doesn't, and we can rank players on our [leaderboards](/leaderboards):

- A short-term copy of what Hypixel and the username services send us. We keep profiles for 5 minutes, and nothing for more than 24 hours.
- The last full copy of each profile, including the inventories, museum and garden of its members. We delete it when nobody has used it for 90 days, or sooner if we need the space.
- Each player's username, UUID, Hypixel rank and linked social media, the profiles they are on, and numbers such as skill XP, collections, kills and networth. We keep these for as long as the profile exists in SkyBlock.
- From 1 January 2027, a snapshot of these numbers on the first day of every month, so we can show how a player's stats change over time. Snapshots don't contain inventories, and we keep them without an end date.

We also exchange player data from Hypixel with Elite, another SkyBlock stats site, so the leaderboards on both sites stay in sync. What we exchange is described under Who else receives your data below.

We cannot remove data from Hypixel. In SkyBlock you can turn off API access, and SkyCrypt will stop showing that data on your profile the next time it gets your stats from Hypixel. Leaderboards keep the last value we saw and show when it was last updated. You can ask us to take you off the leaderboards or to delete what we saved, as described under Your rights below.

## When you visit the site

When you load a page, our servers and Cloudflare, which sits in front of them, receive your IP address, your browser's user agent, and the page you asked for. We use this to deliver the page, to keep the site secure and to fix problems.

Our servers keep request logs with IP addresses for at most 7 days. Separate error and activity logs record the page, your browser type and your approximate location (country, and region or city where Cloudflare provides it), but not your IP address. If you are signed in, these logs also record your account ID, display name and role.

If something breaks in your browser, the page sends us the error message so we can fix it.

### Analytics

We use [Google Analytics](https://marketingplatform.google.com/about/analytics/) to count visits. It records the pages you view, the site that sent you, your browser, operating system, device type, screen size, language and approximate location, how far you scroll, and which links to other sites you click. Google uses your IP address to work out your approximate location but does not store it in Google Analytics. We do not record what you type.

Google Analytics sets cookies (`_ga` and `_ga_` followed by our ID) that recognise your browser when you come back, for up to two years. The script and the data it sends go through our own domain, but Google receives and processes them.

We also send Google Analytics the ads shown on a page, with the ad's position, size, the ad company that filled it and an estimate of what it earned, and whether a page detects an ad blocker.

If you are in the European Economic Area, the United Kingdom or Switzerland, Google Analytics only sets its cookies if you agree to it in the consent prompt. You can change your choice at any time with **Update consent preferences** in the footer.

### Storage in your browser

SkyCrypt saves some of your choices in your browser so the site remembers them. This data stays on your device and is not sent to us. It includes your favorite players, recent searches, settings, themes, enabled resource packs, light or dark mode, which newsroom posts and banners you have already seen or dismissed, and which tabs you had open.

If you sign in, we set a cookie that keeps you signed in. We also set a cookie for your enabled resource packs and one that remembers whether a sidebar is open. Google Analytics sets the cookies described under Analytics above. Our advertising partner and the ad companies it works with set their own cookies, described under Advertising below.

### Content loaded from other sites

Some images and features load directly from other services, which then receive your IP address:

- Player skins and heads come from nmsr.nickac.dev, and the 3D skin viewer looks up skins through sessionserver.mojang.com.
- Discord avatars load from Discord's image servers.
- Newsroom images and videos load from media.shiiyu.moe, which is stored on Cloudflare.
- A newsroom post can embed a video or audio player from YouTube, Vimeo, Streamable or Spotify. That service only receives your data on posts that contain such an embed.

### Advertising

SkyCrypt is free because it shows ads. The ads are run by [NitroPay](https://nitropay.com), which is operated by Overwolf Ltd.

NitroPay and the ad companies receive your IP address, browser and device type, language, approximate location, the page you are viewing and how you interact with the ads. They set cookies and similar identifiers in your browser so they can recognise your browser across websites, limit how often you see the same ad, measure ads and, where allowed, show ads based on your interests. NitroPay lists the ad companies it works with and explains how it handles this data in its [privacy policy](https://nitropay.com/privacy/).

If you are in the European Economic Area, the United Kingdom or Switzerland, NitroPay asks for your consent before ads are personalised or cookies that are not strictly necessary are used. You can change your choice at any time with **Update consent preferences** in the footer.

If you are in California, you can opt out of the sale or sharing of your personal information with **Do Not Sell My Personal Information** in the footer. Under US state privacy laws, letting ad companies use cookies for interest-based ads can count as a "sale" or "sharing" of personal information, even though no one pays us for your data.

You can also opt out of interest-based ads from many ad companies through the [NAI](https://optout.networkadvertising.org/?c=1), the [Digital Advertising Alliance](https://optout.aboutads.info) or, in Europe, [Your Online Choices](https://www.youronlinechoices.com).

Patreon supporters with a perk tier do not see ads.

## When you sign in

You sign in to SkyCrypt with Discord. Signing in creates a SkyCrypt account, which you need for the dashboard, Patreon perks and the developer API.

### From Discord

We ask Discord only for your basic profile. We store your Discord user ID, username and display name, and the images and badges on your profile: avatar, banner, avatar decoration and server tag. We do not receive your email address or your messages. We create a placeholder email address that contains your Discord ID, because our sign-in system requires one.

### Minecraft accounts

If you connect [MC-ID](https://mc-id.com), we store the UUID and username of each Minecraft account you have linked there, and which one is your main account. Your main Minecraft account is shown next to anything you publish on SkyCrypt, such as newsroom posts. Hovering over or tapping it shows your Discord display name, username and avatar.

### Patreon

If you connect Patreon to unlock supporter perks, we store your Patreon user ID, your membership status for the SkyCrypt campaign, how much you have pledged in total and your current pledge level. Patreon handles all payments; we never see your card or bank details. We do not store your Patreon email address.

The profile emoji you unlock with Patreon is shown publicly next to your Minecraft account on its stats page.

### Sign-in tokens and sessions

To keep these connections working, we store the access tokens Discord, MC-ID and Patreon give us. For each device you are signed in on, we store a session with its IP address and browser user agent. You can see and end your sessions in Dashboard, Settings. A session ends 7 days after you last used it.

### Bot protection

The sign-in page and the API access form use Cloudflare Turnstile to block bots. Turnstile receives your IP address and information about your browser.

### Developer API

If you request API access, we store your project name, use case, website and description, what you show us of a private project, where a mod keeps its key, the date you accepted the API rules, and any note our staff add when reviewing it. Once a key is issued, we store a hashed version of it, which cannot be turned back into the key, and its first few characters so you can recognize it. We also store its rate limit, how often it has been used and when it was last used.

### Comments and reactions

If you comment on a newsroom post, we store your comment, when you wrote or edited it and, if our staff reviewed it, their decision and note. A published comment is public and shows your main Minecraft account or, without one, your Discord display name. A comment that is waiting for review or was removed can only be seen by you and our staff.

If you react to a post or comment, we store which reaction you chose and when. Reactions are public too: anyone can see the names of the people who reacted most recently.

You can take back a reaction or delete a comment at any time, and edit a comment while it is published. If other people replied to a comment you delete, their replies stay, but your text and name are removed.

### Moderation

SkyCrypt staff can see your account details to review requests and handle abuse. If staff ban you, we store the reason and when the ban ends. Every staff action is recorded in an internal log, which names the staff member and the account affected.

When you request API access or a higher rate limit, an AI model checks what you wrote for things our staff should look at, such as too little information or a project that makes money. We send it your description or reason, the use case and where a mod keeps its key. We remove links and email addresses first, and we don't send your name, account or IP address, but the model does receive anything personal you write in the text itself. We store the result with your request. A staff member reviews every request and the AI does not decide anything.

Every comment is checked by AI too, when you post it and when you edit it. One model looks for things our [comment rules](/terms-of-service#comments-and-reactions) don't allow, and a second one looks for signs that someone may hurt themselves, so our staff can look at it first. They only receive the text of the comment. We remove web links and email addresses first, and we don't send your name, account or IP address. A comment that passes appears right away. If the check flags something or doesn't work, the comment waits until a staff member decides. The AI never removes a comment for good. We store the result with your comment.

To stop banned users from coming back on a new account, we compare the Minecraft accounts you link through MC-ID with the Minecraft accounts of banned users. If one matches, your account is banned automatically for as long as the original ban lasts, and the match is recorded in the staff log. Staff can review and lift these bans. A banned account keeps its Discord and Minecraft links while the ban lasts, so it can't be deleted and recreated with the same accounts.

## Why we use your data

We use your data for these reasons, which are our legal bases under the GDPR:

- To provide what you asked for, such as your account, linked accounts, Patreon perks, API keys, comments and reactions. This is necessary to provide the service you signed up for.
- To keep SkyCrypt secure and working, to check comments, to stop abuse and to fix errors. This is our legitimate interest in running a safe and reliable site.
- To understand how the site is used, through Google Analytics. Where the law requires it, such as in the European Economic Area, the United Kingdom and Switzerland, this relies on your consent. Elsewhere it is our legitimate interest in improving SkyCrypt.
- To show public SkyBlock stats from the Hypixel API, rank players on leaderboards and keep monthly snapshots. This is our legitimate interest in providing a stats viewer, using data players have made public through Hypixel.
- To show ads that pay for SkyCrypt. Personalised ads and advertising cookies rely on your consent, which you give or refuse in NitroPay's consent prompt. Delivering ads, preventing ad fraud and recording consent rely on our legitimate interest in funding a free site.

We never sell your data for money. Your account data, linked accounts and API details are not given to advertisers.

## Who else receives your data

We use these services to run SkyCrypt. Each one only receives the data it needs for its part:

- Hetzner hosts our servers and databases in the EU.
- Cloudflare protects and speeds up the site, runs Turnstile, and stores newsroom images and our database backups.
- Hypixel and Minecraft username services receive the names and UUIDs of players people look up, but no information about you.
- [Elite](https://eliteskyblock.com) receives the player, profile, garden and museum data that Hypixel sends us when someone looks up a player, and sends us the data it gets from Hypixel. We do this so the leaderboards on both sites stay in sync. We only exchange what Hypixel's API already provides, so Elite receives no information about you as a visitor or about your SkyCrypt account.
- GitHub receives the GitHub link in your API access request, so we can check that it opens.
- OpenRouter passes the text of API access and rate limit requests to TypeSafe, whose AI model checks it as described under Moderation above. We only use the option where neither keeps the text after the check, unless the law requires it.
- OpenRouter passes the text of comments to TypeSafe in the same way.
- OpenAI checks the text of comments for signs of self-harm. According to OpenAI, it doesn't keep the text after the check or use it to train its models.
- Google receives the data described under Analytics above and processes it for us under its terms for Google Analytics.
- NitroPay and the ad companies it works with receive the data described under Advertising above. They handle it under their own privacy policies.

Discord, MC-ID and Patreon are separate services that you choose to sign in with or connect. They send us the data described above, and they handle your data under their own privacy policies.

Cloudflare and Google are based in the United States. Our agreements with them cover data they handle for us, and both are certified under the EU-US Data Privacy Framework, which lets EU data be transferred to them. If that certification stops being valid, the European Commission's Standard Contractual Clauses apply instead.

Elite is run by Elite Network Development LLC, a company registered in Ohio, United States, so the player data we send it can leave the European Union. Elite handles that data under its own [privacy policy](https://eliteskyblock.com/privacy).

OpenRouter, TypeSafe and OpenAI are also based in the United States. OpenRouter and OpenAI handle this data for us under their data processing agreements, which include the Standard Contractual Clauses.

NitroPay and some of the ad companies it works with are based outside the European Union. These transfers rely on an adequacy decision by the European Commission or on its Standard Contractual Clauses.

## How long we keep your data

- Your account and everything connected to it stays until you delete your account.
- Sessions end 7 days after you last used them.
- Request logs with IP addresses are deleted after 7 days.
- Error and activity logs are deleted after 30 days.
- Google Analytics deletes data about individual visits after 14 months. Totals, such as the number of visits per day, are kept.
- Short-term copies of player data from Hypixel are deleted after at most 24 hours.
- The last full copy of a SkyBlock profile is deleted when nobody has used it for 90 days.
- Usernames, UUIDs and the numbers behind our leaderboards stay until we see that the SkyBlock profile was deleted. The numbers are removed about a week later, and the username and UUID after 180 days without a profile.
- Monthly snapshots of player stats are kept without an end date.
- We back up our database once a day and keep the 10 most recent backups, so each backup is deleted after about 10 days.
- The staff action log is kept after you delete your account so we can deal with abuse, but it is no longer linked to your account.
- Advertising cookies stay in your browser until they expire or you clear them. NitroPay keeps advertising data for at most five years, and each ad company sets its own retention period.

## Your rights

You can download a copy of your data, including your linked accounts, sessions, comments and reactions, in Dashboard, Settings. You can delete your account there too. Deleting it removes your account, your linked accounts, sessions, API keys, API requests, profile emojis, comments and reactions right away. Replies other people wrote to your comments stay, without your text or name. It can take up to 10 days before your data is also gone from our backups.

Under the GDPR you also have the right to correct or delete your data, to restrict or object to how we use it, and to receive it in a portable format. This includes the SkyBlock stats we saved about you, even if you never made an account. To use any of these rights, email us at [privacy@shiiyu.moe](mailto:privacy@shiiyu.moe). We answer within one month.

To change how ads use your data, use **Update consent preferences** or **Do Not Sell My Personal Information** in the footer. Which one you see depends on where you are. You can also contact NitroPay at [privacy.nitro@overwolf.com](mailto:privacy.nitro@overwolf.com) about data it holds.

If you are unhappy with how we handle your data, you can complain to your local data protection authority.

## Children

You need to be at least 13 years old to create a SkyCrypt account, which is also Discord's minimum age. Anyone can look up SkyBlock stats without an account. If you believe a child under 13 has created an account, email us and we will delete it.

## Changes to this policy

We will update this policy when SkyCrypt changes how it handles data. If a change affects you in a significant way, we will announce it in the [newsroom](/newsroom) before it takes effect. The date at the top shows when this policy last changed.
