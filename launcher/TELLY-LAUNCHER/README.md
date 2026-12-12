# TELLY Client 1.0.10

The launcher's native TELLY profile is **Minecraft Java 1.8.9 + Forge**.

- TELLY 1.8.9 launches the actual 1.8.9 game runtime.
- The TELLY Forge JAR is bundled with the Windows launcher under resources/tellycraft-1.8.9.jar and copied into the managed mods folder.
- No Fabric API, ViaFabricPlus, Modrinth CDN, or Gradle client compilation is required at game-launch time.
- Forge is selected automatically for the TELLY profile; Java 8 is selected by the version compatibility rules.
- Right Shift is the only in-game control-center shortcut. Left Shift is not assigned.

The current Forge 1.8.9 JAR provides FPS, left/right CPS, coordinates, ping, armor HUD, and keystrokes. The menu supports toggling modules and adjusting scale, color, and HUD positions. This is the initial native 1.8.9 base; additional planned modules are not claimed as implemented yet.

Other stable Minecraft versions remain available as standard launcher profiles, but the native TELLY core is currently built only for 1.8.9.

Run npm install and npm run check in this folder. The Windows release workflow bundles the freshly built Forge JAR into the Electron installer. A successful CI build is not a substitute for testing the installer and joining a live 1.8.9 world on Windows.
