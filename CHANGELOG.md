# TELLY Client 1.0.9

## Launcher and version catalogue
- Restrict the official Minecraft version picker to stable Mojang `release` entries from 1.8 onward, in both Electron main-process data handling and renderer filtering.
- Remove Snapshot, pre-release, Alpha and Beta categories from the version picker.
- Keep an offline fallback list of stable releases only.

## In-game client
- Keep **Right Shift** as the only TELLY control-center shortcut; Left Shift is not assigned.
- Add Crosshair Lab controls for persistent size, gap and color customization.
- Connect the Aim Trainer and Session Analytics cards to their working in-game screens.
- Add a local 30-second moving-target Aim Trainer with hit/shot/accuracy results.
- Add a read-only local Session Analytics panel.
- Add Cinematic Mode to hide TELLY overlays during screenshots/recording.
- Add 3D Skin Studio Walk Animation toggle using skinview3d's WalkingAnimation.

## Known scope limits
- Native in-game Fabric core remains limited to Minecraft Java 1.21.1.
- Aim Trainer and analytics are local tools; statistics are not server-confirmed.
- Replay Studio, KillCam, Ghost replay and Config Cloud remain future work.
- Windows packaging, Gradle compilation and live Minecraft runtime were not validated in this environment.
