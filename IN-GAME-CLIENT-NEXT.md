# TELLY In-Game Client 1.0.9

## Current packaged target
- Minecraft Java 1.21.1 + Fabric, Java 21.
- Right Shift is the only TELLY control-center shortcut.
- 47 unique registered module switches across HUD, Combat, Movement, World, Visuals, Performance and utility categories.
- Persistent module settings in `config/telly-client.properties`.
- Balanced, PvP and Minimal profiles, draggable HUD editor, Crosshair Lab controls, Aim Trainer, Session Analytics and Cinematic Mode.

## Skin Studio
- The launcher skin preview has a Walk Animation start/stop control backed by skinview3d's WalkingAnimation.

## Version policy
- Only Mojang stable `release` versions from 1.8 onward appear in the version picker.
- Snapshot, pre-release, Alpha and Beta entries are filtered out.
- The full native in-game core is currently built only for 1.21.1 + Fabric.

## Known technical boundaries
- Accurate server TPS requires an optional server-side telemetry bridge.
- Combo and attack counts are local attempts, not server-confirmed hits.
- Minimap samples chunks already loaded by Minecraft.
- The native core must be built and runtime-tested separately for each other Minecraft version.
- Gradle compilation and a live Minecraft run are not validated in the current environment.
