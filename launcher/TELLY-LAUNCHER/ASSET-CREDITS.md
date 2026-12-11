# TELLY asset credits

The version selector uses actual Minecraft screenshots and official-style Minecraft key art hosted by Wikimedia Commons. These are not AI-generated images.

- Minecraft Alpha screenshot: https://commons.wikimedia.org/wiki/File:Minecraft_Alpha_screenshot.jpg
- Minecraft Beta 1.8.1 gameplay screenshot: https://commons.wikimedia.org/wiki/File:Minecraft_Beta_1.8.1_Gameplay_Screenshot.png
- Minecraft 1.18 mountains screenshot: https://commons.wikimedia.org/wiki/File:Minecraft_-_1.18_mountains.jpg
- Minecraft Trails & Tales art: https://commons.wikimedia.org/wiki/File:Minecraft_Trails_and_Tales_Art.png
- Minecraft 1.14 villagers screenshot: https://commons.wikimedia.org/wiki/File:Minecraft_-_1.14_villagers.jpg

Please review each Commons file page for author, license, and attribution details before redistributing assets separately.

## TELLY 0.3.2 custom home scene
- `assets/home-scene.svg`: hand-authored vector / pixel-block landscape created for TELLY; no generated text or AI imagery.
- `assets/steve-head.svg` and `assets/alex-head.svg`: simple hand-authored pixel avatars used only when no imported skin is selected.

- `assets/*-scene.svg`: hand-authored vector Minecraft-inspired landscapes used as local, offline artwork for version-family cards. These are not generated images and contain no lettering.


## Online-first 0.3.4 version update artwork
The version picker loads individual real Minecraft images from the following sources when online, with local vector scenes as offline fallbacks. Some Wikimedia images are licensed CC BY 3.0 and should retain attribution when redistributed; other third-party images remain hot-linked from their publishers.
- 1.12 World of Color image: https://d.player.one/en/full/166349/minecraft.jpg (image source page: https://backloggd.com/games/minecraft-world-of-color-update/)
- 1.13 Update Aquatic: https://upload.fr-minecraft.net/images/frminecraft/fr-minecraft_AGDM_63193ebe421c30ebffc9a97c47ee5fcb-header.jpg
- 1.14 Villagers: https://commons.wikimedia.org/wiki/File:Minecraft_-_1.14_villagers.jpg (Xbox México, CC BY 3.0)
- 1.15 Buzzy Bees: https://zabaminecraft.com/wp-content/uploads/2019/12/MINECRAFT-1-15-Buzzy-Bees.png
- 1.16 Nether: https://commons.wikimedia.org/wiki/File:Screenshot_from_the_Minecraft_Nether.png (Xbox México, CC BY 3.0)
- 1.17 Caves & Cliffs: https://www.windowscentral.com/sites/wpcentral.com/files/styles/w1600h900crop/public/field/image/2021/03/minecraft-caves-and-cliffs-update-mountain-generation-01.jpg
- 1.18 Mountains: https://commons.wikimedia.org/wiki/File:Minecraft_-_1.18_mountains.jpg (Xbox México, CC BY 3.0)
- 1.19 Deep Dark: https://commons.wikimedia.org/wiki/File:Minecraft_-_Deep_Dark.png (Xbox México, CC BY 3.0)
- 1.20 Trails & Tales: https://commons.wikimedia.org/wiki/File:Minecraft_Trails_and_Tales_Art.png
- 1.21 Tricky Trials: https://staticg.sportskeeda.com/editor/2024/05/632f5-17147248081229-1920.jpg?w=1045

## Official player templates
The default Steve and Alex skins are fetched from Mojang's official templates at `https://assets.mojang.com/SkinTemplates/steve.png` and `https://assets.mojang.com/SkinTemplates/alex.png`, then cached locally for future launches.


## TELLY 0.4.1 version update artwork (online-first)
- 1.2 Jungle: https://winfuture.de/news,67712.html (gameplay screenshot hosted by WinFuture)
- 1.5 Redstone: https://www.games-utilities.com/minecraft-1-5-jar-download-redstone-update-released/
- 1.6 Horse: https://e-aagh.net/2013/07/luck-of-the-draw-with-minecraft-1-6s-horse-update/
- 1.7 Floating islands: https://fr-minecraft.net/news-minecraft-757-minecraft-1-7-ajout-d-une-option-d-le-flottante.html
- 1.8 Bountiful: https://commons.wikimedia.org/wiki/File:Minecraft_Beta_1.8.1_Gameplay_Screenshot.png (Xbox México, CC BY 3.0)
- 1.9 Combat / End City: https://gaming.stackexchange.com/questions/260045/what-are-the-different-spawns-of-end-dungeons
- 1.10 Frostburn: https://fr-minecraft.net/news-minecraft-1751-minecraft-1-10-nouveau-mob-et-une-date-de-sortie.html
- 1.11 Exploration: https://minecraft.fandom.com/wiki/Java_Edition_1.11
- 1.13 Aquatic: https://medium.com/shockbyte/its-here-minecraft-update-aquatic-24663eacf4a
- 1.16 Nether: https://www.windowscentral.com/minecraft-guide-how-ride-and-control-striders-in-the-nether-update
- 1.19 Deep Dark: https://apexminecrafthosting.com/blog/all-features-added-in-minecraft-1-19-the-wild-update/
- 1.20 Cherry Grove: https://xboxers.com.br/trails-tales-o-som-das-cerejeiras-em-minecraft/

Each online image has an original hand-authored SVG scene as a local fallback. The fallback covers are separate for each update family and are not AI-generated.

## TELLY 0.4.1 effects
- Seasonal ambient particles are procedurally drawn at runtime on a transparent canvas; no external stock image or generated picture is used.
- Winter ambient wind and small ice chimes are synthesized locally with the Web Audio API. The user can mute them in the top bar or Settings.


## TELLY 0.4.2 — version artwork fallbacks and seasonal ambience
The following individual Release-family SVG scenes were drawn specifically for TELLY as offline fallbacks. They are simple hand-authored vector/pixel-inspired scenes, not AI-generated images: 1.0, 1.1, 1.3, 1.4, and 1.12–1.21. For 1.2 and 1.5–1.11, the fallbacks reuse the distinct update scenes already included in the 0.3.4 asset set.

Online artwork remains preferred in the version picker when it loads. Source URLs are listed in `renderer.js` in `VERSION_ONLINE_ART`.

Seasonal ambience particles and the quiet Winter soundscape are generated locally with Canvas and Web Audio. No audio or animation assets are fetched from third parties.

The player preview uses `skinview3d` 3.4.2; its documented controls and separate inner/outer skin layers are enabled for the full-body Skins page. The account avatar remains a head-only crop.

Online-first references newly added in 0.4.2:
- Minecraft 1.0 Ender Dragon gameplay image: `https://s.yimg.com/ny/api/res/1.2/N6Nladjrs2ompbrLVmmsyg--/YXBwaWQ9aGlnaGxhbmRlcjt3PTk2MDtoPTU0MDtjZj13ZWJw/https%3A/media.zenfs.com/en/gamesradar_237/95d4ee89a5155b2e195c6a5b106bd4b3`
- Minecraft 1.4 Pretty Scary update gameplay image: `https://assets.content.technologyadvice.com/634865596501956236_e04302d3b6.webp`
