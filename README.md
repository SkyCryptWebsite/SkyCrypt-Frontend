<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="static/img/logo_black.avif">
    <img alt="SkyCrypt 🍣" height="96px" src="static/img/logo.avif">
  </picture>
</p>
<h1 align="center">A Hypixel SkyBlock Profile Viewer</h1>

<p align='center'>
  <a href="https://www.patreon.com/shiiyu"><img alt="Sponsor" src="https://img.shields.io/badge/sponsor-30363D?style=for-the-badge&logo=GitHub-Sponsors&logoColor=#white" /></a>
  &nbsp;
  <a href="https://github.com/SkyCryptWebsite/SkyCrypt-Frontend/stargazers"><img alt="GitHub Repo stars" src="https://img.shields.io/github/stars/SkyCryptWebsite/SkyCrypt-Frontend?style=for-the-badge" /></a>
  &nbsp;
  <a href="https://github.com/SkyCryptWebsite/SkyCrypt-Frontend/actions/workflows/deploy.yml"><img alt="GitHub Repo stars" src="https://img.shields.io/github/actions/workflow/status/SkyCryptWebsite/SkyCrypt-Frontend/deploy.yml?branch=prod&style=for-the-badge" /></a>
</p>

A website that provides per-player information about the game Hypixel SkyBlock.

Originally inspired by [LeaPhant's skyblock-stats](https://github.com/LeaPhant/skyblock-stats).

- **Website**: https://sky.shiiyu.moe
- **Beta**: turn on Beta Version in the settings on the website
- **Backend**: [SkyCrypt-Backend](https://github.com/SkyCryptWebsite/SkyCrypt-Backend)

---

This repo is built from the ground up to replace the [original SkyCrypt](https://github.com/SkyCryptWebsite/SkyCrypt) for a more modern and maintainable codebase.

---

<h2 align="center">Screenshot</h2>

![Screenshot](static/img/screenshots/desktop.avif)

<h2 align="center">Browser Support</h2>

| Browser                | Minimum version | Released   |
| ---------------------- | --------------- | ---------- |
| Chrome                 | 111             | March 2023 |
| Safari (macOS and iOS) | 16.4            | March 2023 |
| Firefox                | 128             | July 2024  |

<h2 align="center">Contributing</h2>

You are free to report bugs or contribute to this project. Just open <a href="../../issues">Issues</a> or <a href="../../pulls">Pull Requests</a> and the team will look into them.

Refer to the <a href="/CONTRIBUTING.md">CONTRIBUTING.md</a> file for more information on how to contribute.

> [!TIP]
> Contributions are not limited to code. Making suggestions, reporting bugs, and sharing the project with others are all forms of contribution that are highly appreciated.

<h2 align="center">Licensing</h2>

SkyCrypt Frontend uses a split license model:

| Material                                                                                                                                                          | License                                                         | Notes                                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Source code, documentation, configuration, build scripts, and original non-excepted assets introduced or modified from the June 2026 license-change commit onward | [GNU AGPLv3](./LICENSE)                                         | Network use of modified versions must provide users access to the corresponding source code.                                                                                                   |
| Earlier versions and pre-change contributions previously released under MIT                                                                                       | MIT                                                             | Existing MIT grants are preserved and are not revoked by this transition.                                                                                                                      |
| SkyCrypt brand/logo assets                                                                                                                                        | [All rights reserved](./LICENSES/LicenseRef-SkyCrypt-Brand.txt) | Use only to refer or link to SkyCrypt. Deployments of SkyCrypt must use their own branding. Listed in [`NOTICE`](./NOTICE) and [`static/BRAND_ASSETS_LICENSE`](./static/BRAND_ASSETS_LICENSE). |
| Third-party libraries, resources, APIs, fonts, and textures                                                                                                       | Their respective licenses                                       | See upstream projects and package metadata for their terms.                                                                                                                                    |

The brand assets are:

- `static/apple-touch-icon.png`
- `static/favicon-96x96.png`
- `static/favicon.ico`
- `static/favicon.png`
- `static/favicon.svg`
- `static/web-app-manifest-192x192.png`
- `static/web-app-manifest-512x512.png`
- `static/img/skycrypt-logo.avif`
- `static/img/skycrypt-logo.png`
- `static/img/logo.avif`
- `static/img/logo_black.avif`
- `static/img/newsroom.avif`

Unless a file has a more specific license notice, new contributions to this repository are accepted under GNU AGPLv3.

<h2 align="center">Credits</h2>

Original Site: [sky.lea.moe](https://sky.lea.moe/) by LeaPhant

### Used Resources

#### Custom Textures:

- [FurfSky Reborn](https://modrinth.com/resourcepack/furfsky-reborn) by The Reborn Team
- [Hypixel Plus](https://modrinth.com/resourcepack/hypixel-plus) by ic22487
- [Default Minecraft Textures](https://www.minecraft.net/) by Mojang
- [Minecraft Glint Animation](https://hypixelskyblock.minecraft.wiki/images/Mcglint.gif) by Hypixel SkyBlock Wiki
- [Empty Item Slot Textures](/static/img/textures/item/empty-slots) by ic22487

#### Background Image:

- Resource Pack: [Dandelion](https://www.planetminecraft.com/texture_pack/16x132-dandelion-cute-and-swirly/) by Steelfeathers
- Shaders: [Sildur's Vibrant Shaders](https://sildurs-shaders.github.io/) by Sildur

#### Tools, Libraries, and APIs:

- 3D Skin View: [skinview3d](https://github.com/bs-community/skinview3d/) by BS-Community
- Networth: [SkyHelper Networth](https://github.com/SkyCryptWebsite/SkyHelper-Networth-Go) by SkyHelper
- Player Heads: [SkyBlock](https://hypixel.net) by Hypixel
- Player Data: [Hypixel API](https://api.hypixel.net) by Hypixel
- Game Data: [NotEnoughUpdates-REPO](https://github.com/NotEnoughUpdates/NotEnoughUpdates-REPO) by NEU
