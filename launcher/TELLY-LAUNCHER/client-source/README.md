# TELLY Fabric In-Game Core 1.0.9

Target: Minecraft Java 1.21.1 + Fabric, Java 21. Right Shift is the only TELLY control-center shortcut; C is hold-to-zoom when the Zoom module is enabled. Modules can be independently toggled from the control center and persist in `config/telly-client.properties`.

The in-game menu includes HUD, Combat, Movement, World, Visuals, Performance, Training, Analytics, Profiles, Layout and Settings. Visuals includes persistent Crosshair Lab size, gap and color settings. Training opens the local 30-second moving-target Aim Trainer. Analytics displays current-session local metrics.

Known limits: server TPS needs a server-side bridge; attacks and combo are local estimates; minimap samples loaded chunks; a native 1.21.1 JAR is not a build for other Minecraft versions.

Build requirements: JDK 21, Gradle 8.12.1, and internet access for Gradle, Minecraft, Yarn, Fabric and dependencies.
