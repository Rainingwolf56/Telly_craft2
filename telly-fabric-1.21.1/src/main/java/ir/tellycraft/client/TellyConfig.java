package ir.tellycraft.client;

import net.fabricmc.loader.api.FabricLoader;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Properties;

/** Persistent, independently toggleable TELLY client modules. */
public final class TellyConfig {
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("telly-client.properties");
    private static final Map<String, Boolean> MODULES = new LinkedHashMap<>();
    private static final Map<String, Integer> HUD_X = new LinkedHashMap<>();
    private static final Map<String, Integer> HUD_Y = new LinkedHashMap<>();
    private static final int[] CROSSHAIR_COLORS = {0xFFB99BFF, 0xFF55D6FF, 0xFFFF6B86, 0xFF8EE6B0, 0xFFFFFFFF};
    private static int crosshairSize = 7;
    private static int crosshairGap = 3;
    private static int crosshairColorIndex = 0;

    static {
        // Core HUD
        MODULES.put("fps", true);
        MODULES.put("cps", true);
        MODULES.put("ping", true);
        MODULES.put("combo", true);
        MODULES.put("memory", true);
        MODULES.put("keystrokes", true);
        MODULES.put("minimap", true);
        MODULES.put("coordinates", true);
        MODULES.put("direction", true);
        MODULES.put("tps", true);
        MODULES.put("armor", false);
        MODULES.put("armorDurability", false);
        MODULES.put("potions", false);
        MODULES.put("serverBrand", true);

        // Combat / PvP
        MODULES.put("targetHud", true);
        MODULES.put("reach", true);
        MODULES.put("attackCooldown", true);
        MODULES.put("crosshair", false);
        MODULES.put("hitCounter", true);
        MODULES.put("damageIndicator", true);
        MODULES.put("lowHealth", true);
        MODULES.put("lowDurability", false);
        MODULES.put("blockInfo", false);
        MODULES.put("itemInfo", false);
        MODULES.put("critIndicator", true);
        MODULES.put("targetPing", false);
        MODULES.put("targetHeldItem", false);
        MODULES.put("targetFacing", false);
        MODULES.put("comboTimer", false);
        MODULES.put("pearlCounter", false);
        MODULES.put("gappleCounter", false);
        MODULES.put("totemCounter", false);
        MODULES.put("arrowCounter", false);

        // Movement / session
        MODULES.put("speed", false);
        MODULES.put("sprintStatus", false);
        MODULES.put("wTap", false);
        MODULES.put("sTap", false);
        MODULES.put("sessionTimer", false);
        MODULES.put("sessionStats", false);
        MODULES.put("jumpCounter", false);
        MODULES.put("airTime", false);
        MODULES.put("distanceTracker", false);
        MODULES.put("sprintDuration", false);

        // World / visual helpers
        MODULES.put("biome", false);
        MODULES.put("worldTime", false);
        MODULES.put("zoom", true);
        MODULES.put("cinematicMode", false);
    }

    private TellyConfig() {}

    public static void load() {
        Properties properties = new Properties();
        if (Files.exists(FILE)) {
            try (InputStream input = Files.newInputStream(FILE)) {
                properties.load(input);
            } catch (IOException exception) {
                TellyClient.LOGGER.error("Could not load TELLY settings", exception);
            }
        }
        for (String key : MODULES.keySet()) {
            String value = properties.getProperty(key);
            if (value != null) MODULES.put(key, Boolean.parseBoolean(value));
        }
        crosshairSize = parseInt(properties.getProperty("crosshair.size"), 7, 4, 14);
        crosshairGap = parseInt(properties.getProperty("crosshair.gap"), 3, 1, 9);
        crosshairColorIndex = Math.floorMod(parseInt(properties.getProperty("crosshair.color"), 0, 0, CROSSHAIR_COLORS.length - 1), CROSSHAIR_COLORS.length);
        HUD_X.clear();
        HUD_Y.clear();
        for (String id : new String[]{"stats", "keystrokes", "minimap", "coordinates", "target"}) {
            parseLayout(properties, id, "x", HUD_X);
            parseLayout(properties, id, "y", HUD_Y);
        }
        // One-time migration also covers users upgrading from older TELLY builds.
        // Older configs did not carry a schema marker, so initialise the PvP preset
        // once, then preserve every later user toggle/layout change.
        if (!"1.0.1".equals(properties.getProperty("telly.configVersion"))) {
            applyProfile("pvp");
            TellyClient.LOGGER.info("TELLY settings migrated to 1.0.1: PvP HUD profile enabled once.");
        } else {
            save();
        }
    }

    public static boolean enabled(String key) {
        return MODULES.getOrDefault(key, false);
    }

    public static void toggle(String key) {
        if (!MODULES.containsKey(key)) return;
        MODULES.put(key, !enabled(key));
        save();
    }

    public static void set(String key, boolean value) {
        if (MODULES.containsKey(key)) {
            MODULES.put(key, value);
            save();
        }
    }

    private static int parseInt(String value, int fallback, int min, int max) {
        try { return Math.max(min, Math.min(max, Integer.parseInt(value))); }
        catch (NumberFormatException ignored) { return fallback; }
    }

    public static int crosshairSize() { return crosshairSize; }
    public static int crosshairGap() { return crosshairGap; }
    public static int crosshairColor() { return CROSSHAIR_COLORS[crosshairColorIndex]; }
    public static String crosshairColorName() {
        return switch (crosshairColorIndex) {
            case 1 -> "Cyan";
            case 2 -> "Rose";
            case 3 -> "Mint";
            case 4 -> "White";
            default -> "Purple";
        };
    }
    public static void cycleCrosshairSize() { crosshairSize = crosshairSize >= 14 ? 4 : crosshairSize + 1; save(); }
    public static void cycleCrosshairGap() { crosshairGap = crosshairGap >= 9 ? 1 : crosshairGap + 1; save(); }
    public static void cycleCrosshairColor() { crosshairColorIndex = (crosshairColorIndex + 1) % CROSSHAIR_COLORS.length; save(); }

    private static void parseLayout(Properties properties, String id, String axis, Map<String, Integer> target) {
        String value = properties.getProperty("hud." + id + "." + axis);
        if (value == null) return;
        try { target.put(id, Integer.parseInt(value)); }
        catch (NumberFormatException ignored) { /* Keep the built-in position. */ }
    }

    public static int layoutX(String id, int fallback) { return HUD_X.getOrDefault(id, fallback); }
    public static int layoutY(String id, int fallback) { return HUD_Y.getOrDefault(id, fallback); }

    public static void setLayout(String id, int x, int y) {
        if (!java.util.Set.of("stats", "keystrokes", "minimap", "coordinates", "target").contains(id)) return;
        HUD_X.put(id, Math.max(0, x));
        HUD_Y.put(id, Math.max(0, y));
    }

    public static void resetHudLayout() {
        HUD_X.clear();
        HUD_Y.clear();
        save();
    }

    private static void setAll(Map<String, Boolean> values) {
        values.forEach((key, value) -> {
            if (MODULES.containsKey(key)) MODULES.put(key, value);
        });
    }

    public static void save() {
        Properties properties = new Properties();
        properties.setProperty("telly.configVersion", "1.0.1");
        MODULES.forEach((key, value) -> properties.setProperty(key, value.toString()));
        properties.setProperty("crosshair.size", Integer.toString(crosshairSize));
        properties.setProperty("crosshair.gap", Integer.toString(crosshairGap));
        properties.setProperty("crosshair.color", Integer.toString(crosshairColorIndex));
        HUD_X.forEach((key, value) -> properties.setProperty("hud." + key + ".x", value.toString()));
        HUD_Y.forEach((key, value) -> properties.setProperty("hud." + key + ".y", value.toString()));
        try {
            Files.createDirectories(FILE.getParent());
            try (OutputStream output = Files.newOutputStream(FILE)) {
                properties.store(output, "TELLY Client module settings");
            }
        } catch (IOException exception) {
            TellyClient.LOGGER.error("Could not save TELLY settings", exception);
        }
    }

    public static void applyProfile(String profile) {
        Map<String, Boolean> values = new LinkedHashMap<>();
        switch (profile.toLowerCase()) {
            case "pvp" -> {
                MODULES.keySet().forEach(key -> values.put(key, false));
                values.put("fps", true);
                values.put("cps", true);
                values.put("ping", true);
                values.put("combo", true);
                values.put("memory", true);
                values.put("keystrokes", true);
                values.put("minimap", true);
                values.put("coordinates", true);
                values.put("direction", true);
                values.put("serverBrand", true);
                values.put("sessionTimer", true);
                values.put("sessionStats", true);
                values.put("targetHud", true);
                values.put("reach", true);
                values.put("attackCooldown", true);
                values.put("crosshair", true);
                values.put("hitCounter", true);
                values.put("damageIndicator", true);
                values.put("lowHealth", true);
                values.put("wTap", true);
                values.put("sTap", true);
                values.put("speed", true);
                values.put("armor", true);
                values.put("armorDurability", true);
                values.put("potions", true);
                values.put("sprintStatus", true);
                values.put("lowDurability", true);
                values.put("potions", true);
                // Accurate server TPS requires a server-side telemetry bridge; keep it opt-in.
                values.put("tps", false);
                values.put("critIndicator", true);
                values.put("targetPing", true);
                values.put("targetHeldItem", true);
                values.put("comboTimer", true);
                values.put("pearlCounter", true);
                values.put("gappleCounter", true);
                values.put("totemCounter", true);
                values.put("jumpCounter", true);
                values.put("airTime", true);
            }
            case "minimal" -> {
                MODULES.keySet().forEach(key -> values.put(key, false));
                values.put("fps", true);
                values.put("ping", true);
                values.put("coordinates", true);
            }
            default -> {
                MODULES.keySet().forEach(key -> values.put(key, false));
                for (String key : new String[]{"fps", "cps", "ping", "combo", "memory", "keystrokes",
                        "minimap", "coordinates", "direction", "tps", "serverBrand", "zoom",
                        "targetHud", "reach", "attackCooldown", "hitCounter", "lowHealth"}) {
                    values.put(key, true);
                }
            }
        }
        setAll(values);
        save();
    }
}
