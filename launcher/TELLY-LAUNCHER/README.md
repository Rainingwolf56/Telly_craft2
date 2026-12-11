# TELLY Client 1.0.9

TELLY contains an Electron desktop launcher and a Minecraft Fabric in-game client.

## Minecraft versions
The version picker accepts only official Mojang `release` entries from Minecraft 1.8 onward. Snapshot, pre-release, Alpha and Beta entries are excluded in both the main process and the renderer. The online catalogue comes from Mojang's version manifest; a curated stable-release list is used when the manifest is unreachable.

**Important support boundary:** the native TELLY Fabric core in this package is built only for Minecraft Java 1.21.1. Other stable releases can be selected and launched with a compatible chosen loader, but are not represented as full TELLY in-game builds. The optional 1.8.9 server-protocol profile runs the 1.21.1 client and translates the connection protocol; it is not a native 1.8.9 client.

## In-game controls
- **Right Shift** is the only TELLY control-center shortcut. It opens the center in a live world and closes it when the menu is open. Left Shift is not assigned to this action.
- Press **C** to zoom while the Zoom module is enabled.
- The control center contains module categories and independent on/off switches. The selected module flags are stored in `config/telly-client.properties`.
- The Visuals tab includes Crosshair Lab controls for crosshair size, gap and color. Values persist across restarts.
- The Layout tab opens the draggable HUD editor. Balanced, PvP and Minimal profiles are available.

## Features included in 1.0.9
- Existing live HUD and PvP modules: FPS, CPS, ping, local combo/attack attempts, RAM, keystrokes, loaded-terrain minimap, coordinates, compass, armor/durability, potion effects, target HUD, reach estimate, attack cooldown, movement/session metrics, inventory counters and more.
- Skin Studio: 3D skin preview with a Walk Animation start/stop button.
- Aim Trainer: a local 30-second moving-target practice screen with hit, shot and accuracy counters.
- Session Analytics: a read-only view of local attack, combo, movement and session metrics.
- Cinematic Mode: hides TELLY's own overlays for screenshots/recording; it does not disable Minecraft's native HUD.
- Launcher: stable-release catalogue, accounts, server list, skins, resource packs, profiles, performance options, mods and console/log tools.

## Build and launch
1. Extract the complete ZIP.
2. Run `START-TELLY.cmd` on Windows.
3. Select a Minecraft account and choose **TELLY 1.21.1** for the native in-game core.
4. Launch. First run can prepare Java 21, Gradle, Fabric and dependencies; internet access is required for missing files.

## Technical limitations
- Accurate server TPS needs a server-side telemetry bridge; the client-only TPS field is unavailable and remains off by default.
- Combo and attack counters are local measurements, not server-confirmed hits or damage.
- Minimap samples chunks Minecraft has already loaded.
- Replay Studio, KillCam, Ghost replay, Config Cloud and some other roadmap concepts are not included as completed features in this 1.0.9 source. They must not be treated as working features yet.
- This build does not include Keybind Studio, Tournament or Showcase.

## Validation report
The Node.js launcher files and release-check script are syntax-checked. Archive integrity and internal version consistency are checked before packaging. This work environment has Java 21 and Node.js but cannot resolve the Gradle download host, has no installed Gradle distribution, and cannot run a Windows Electron launch or a live Minecraft session. Therefore a successful Fabric compilation, Windows setup build and in-game runtime are **not claimed as tested**. The package includes the build scripts so those runtime checks can be performed on Windows with internet access.
