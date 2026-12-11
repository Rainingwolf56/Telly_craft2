package ir.tellycraft.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** TELLY's in-game module manager and profile selector. */
public final class TellyMenuScreen extends Screen {
    private static final int PURPLE = 0xFF9B72FF;
    private static final int PANEL = 0xF0141724;
    private static final int CARD = 0xFF1B2030;
    private static final int MUTED = 0xFF9AA4BB;
    private static final int WHITE = 0xFFF4F5FA;

    private static final Map<String, List<Module>> CATEGORIES = new LinkedHashMap<>();
    static {
        CATEGORIES.put("HUD", List.of(
                new Module("fps", "FPS Counter", "Live frames per second"),
                new Module("cps", "CPS Counter", "Left and right clicks per second"),
                new Module("ping", "Ping Display", "Your latency to the connected server"),
                new Module("combo", "Combo Counter", "Local attack streak against one target"),
                new Module("memory", "RAM Monitor", "Used and maximum Java heap"),
                new Module("keystrokes", "Keystrokes", "WASD, jump, sneak, sprint and mouse buttons"),
                new Module("minimap", "Mini Map", "Top-down view of nearby loaded terrain"),
                new Module("coordinates", "Coordinates", "World XYZ position"),
                new Module("direction", "Compass", "Current facing direction"),
                new Module("armor", "Armor HUD", "Equipped armor item icons"),
                new Module("armorDurability", "Armor Durability", "Remaining durability for equipped armor"),
                new Module("potions", "Potion Effects", "Active effects and remaining time"),
                new Module("serverBrand", "TELLY Branding", "TELLY identity on the live stats panel"),
                new Module("tps", "Server TPS Slot", "Requires the optional TellyCraft server telemetry bridge")
        ));
        CATEGORIES.put("Combat", List.of(
                new Module("targetHud", "Target HUD", "Target name, health bar and armor status"),
                new Module("reach", "Reach Display", "Distance to the entity or block under your crosshair"),
                new Module("attackCooldown", "Attack Cooldown", "Minecraft attack-strength meter"),
                new Module("crosshair", "TELLY Crosshair", "Purple four-line crosshair overlay"),
                new Module("hitCounter", "Attack Counter", "Count local attack attempts (not server-confirmed hits)"),
                new Module("damageIndicator", "Damage Indicator", "Recent health change on the focused target"),
                new Module("lowHealth", "Low Health Alert", "Warning when your health is critical"),
                new Module("lowDurability", "Low Durability Alert", "Warn when equipped armor is nearly broken"),
                new Module("blockInfo", "Target Info", "Block or entity currently under your crosshair"),
                new Module("itemInfo", "Held Item HUD", "Name and amount of the item in your main hand"),
                new Module("critIndicator", "Critical Indicator", "Shows when your current movement can produce a critical hit"),
                new Module("targetPing", "Target Ping", "Latency for a player currently under your crosshair"),
                new Module("targetHeldItem", "Target Held Item", "Shows the focused player's held item"),
                new Module("targetFacing", "Target Direction", "Shows which cardinal direction the focused player faces"),
                new Module("comboTimer", "Combo Timer", "Time remaining before the local combo counter resets"),
                new Module("pearlCounter", "Ender Pearl Counter", "Counts ender pearls in your inventory"),
                new Module("gappleCounter", "Golden Apple Counter", "Counts golden apples in your inventory"),
                new Module("totemCounter", "Totem Counter", "Counts totems in your inventory"),
                new Module("arrowCounter", "Arrow Counter", "Counts arrows in your inventory")
        ));
        CATEGORIES.put("Movement", List.of(
                new Module("speed", "Speedometer", "Estimated horizontal blocks per second"),
                new Module("sprintStatus", "Sprint Status", "Shows whether sprinting is active"),
                new Module("wTap", "W-Tap Counter", "Counts forward-key releases while sprinting"),
                new Module("sTap", "S-Tap Counter", "Counts backward-key press events"),
                new Module("sessionTimer", "Session Timer", "Time since joining the current world or server"),
                new Module("sessionStats", "Session Stats", "Local attack attempts and deaths this session"),
                new Module("jumpCounter", "Jump Counter", "Counts jumps during the current session"),
                new Module("airTime", "Air Time", "Shows current time spent airborne"),
                new Module("distanceTracker", "Distance Tracker", "Accumulates horizontal distance traveled"),
                new Module("sprintDuration", "Sprint Timer", "Tracks total sprint time during the session"),
                new Module("zoom", "Zoom", "Hold C to zoom; original FOV is restored")
        ));
        CATEGORIES.put("World", List.of(
                new Module("biome", "Biome Display", "Current biome identifier"),
                new Module("worldTime", "World Clock", "In-game time of day"),
                new Module("blockInfo", "Block Target Info", "Block name and coordinates under the crosshair"),
                new Module("coordinates", "World Coordinates", "Exact XYZ position")
        ));
        CATEGORIES.put("Visuals", List.of(
                new Module("minimap", "Mini Map", "Loaded nearby terrain only"),
                new Module("crosshair", "Custom Crosshair", "TELLY purple crosshair overlay"),
                new Module("damageIndicator", "Damage Feedback", "Brief recent damage value on Target HUD"),
                new Module("cinematicMode", "Cinematic Mode", "Hide TELLY overlays for clean screenshots and recordings")
        ));
        CATEGORIES.put("Performance", List.of(
                new Module("fps", "FPS Monitor", "Live client frame rate"),
                new Module("memory", "Memory Monitor", "Current and maximum Java heap"),
                new Module("tps", "Server TPS Slot", "Requires an optional TELLY server bridge")
        ));
        CATEGORIES.put("Training", List.of());
        CATEGORIES.put("Analytics", List.of());
        CATEGORIES.put("Profiles", List.of());
        CATEGORIES.put("Layout", List.of());
        CATEGORIES.put("Settings", List.of(
                new Module("serverBrand", "TELLY Branding", "Show TELLY identity in the live stats header"),
                new Module("zoom", "Zoom Key", "Default key: C"),
                new Module("minimap", "Mini Map", "Uses chunks already loaded by Minecraft")
        ));
    }

    private final Screen parent;
    private String activeCategory = "HUD";
    private int scrollOffset;
    private final List<HitBox> hitBoxes = new ArrayList<>();

    public TellyMenuScreen(Screen parent) {
        super(Text.literal("TELLY Client"));
        this.parent = parent;
    }

    @Override public boolean shouldPause() { return false; }
    @Override public void close() { MinecraftClient.getInstance().setScreen(parent); }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xB9000000);
        int panelW = Math.max(480, Math.min(760, width - 32));
        int panelH = Math.max(320, Math.min(450, height - 32));
        int left = (width - panelW) / 2;
        int top = (height - panelH) / 2;

        context.fill(left, top, left + panelW, top + panelH, PANEL);
        context.fill(left, top, left + panelW, top + 3, PURPLE);
        context.fill(left, top, left + 172, top + panelH, 0xFF10131E);
        context.fill(left + 172, top + 64, left + panelW, top + 65, 0xFF303548);

        drawText(context, "TELLY", left + 20, top + 19, WHITE, true);
        drawText(context, "CLIENT CONTROL CENTER", left + 20, top + 37, PURPLE, false);
        drawText(context, "1.0.9  /  PVP CORE 1.21.1", left + 20, top + panelH - 28, MUTED, false);

        hitBoxes.clear();
        int navY = top + 82;
        int navIndex = 0;
        for (String category : CATEGORIES.keySet()) {
            int y = navY + navIndex * 29;
            boolean selected = category.equals(activeCategory);
            if (selected) {
                context.fill(left + 11, y - 6, left + 160, y + 23, 0xFF29213D);
                context.fill(left + 11, y - 6, left + 14, y + 23, PURPLE);
            }
            drawText(context, category, left + 25, y + 2, selected ? WHITE : MUTED, selected);
            hitBoxes.add(new HitBox(left + 11, y - 6, left + 160, y + 23, category, false));
            navIndex++;
        }

        drawText(context, activeCategory.toUpperCase(), left + 194, top + 23, WHITE, true);
        drawText(context, categorySubtitle(activeCategory), left + 194, top + 43, MUTED, false);

        if (activeCategory.equals("Training")) {
            drawProfile(context, left + 194, top + 88, "OPEN AIM TRAINER", "30-second target practice · hits, misses and accuracy", "open-aim-trainer", mouseX, mouseY);
            drawText(context, "A LOCAL PRACTICE MODE · NO SERVER REQUIRED", left + 207, top + 170, PURPLE, true);
            drawText(context, "Targets move continuously; click them before time runs out.", left + 207, top + 190, MUTED, false);
        } else if (activeCategory.equals("Analytics")) {
            drawProfile(context, left + 194, top + 88, "OPEN SESSION ANALYTICS", "Your local combat and movement statistics", "open-session-analytics", mouseX, mouseY);
            drawText(context, "LOCAL TELEMETRY ONLY", left + 207, top + 170, PURPLE, true);
            drawText(context, "Attack counts are local attempts, not server-confirmed hits.", left + 207, top + 190, MUTED, false);
        } else if (activeCategory.equals("Profiles")) {
            drawProfile(context, left + 194, top + 88, "BALANCED", "Full HUD with stats, map and combat helpers", "balanced", mouseX, mouseY);
            drawProfile(context, left + 194, top + 158, "PVP", "Combat HUD, target info, movement and armor", "pvp", mouseX, mouseY);
            drawProfile(context, left + 194, top + 228, "MINIMAL", "Only essential performance and position data", "minimal", mouseX, mouseY);
        } else if (activeCategory.equals("Layout")) {
            drawProfile(context, left + 194, top + 88, "OPEN HUD EDITOR", "Drag FPS, Keystrokes, Mini Map, Target HUD and Coordinates", "open-layout-editor", mouseX, mouseY);
            drawProfile(context, left + 194, top + 158, "RESET HUD POSITIONS", "Restore the default positions for every editable HUD panel", "reset-layout", mouseX, mouseY);
            drawText(context, "MODULES ARE SAVED AUTOMATICALLY", left + 207, top + 244, PURPLE, true);
            drawText(context, "Use Right Shift any time during a match to return here.", left + 207, top + 264, MUTED, false);
        } else {
            List<Module> modules = CATEGORIES.getOrDefault(activeCategory, List.of());
            int startY = top + 82;
            int rowH = 48;
            int visibleRows = Math.max(1, (panelH - 137) / rowH);
            int maxOffset = Math.max(0, modules.size() - visibleRows);
            scrollOffset = Math.min(scrollOffset, maxOffset);
            for (int i = scrollOffset; i < modules.size() && i < scrollOffset + visibleRows; i++) {
                Module module = modules.get(i);
                int y = startY + (i - scrollOffset) * rowH;
                context.fill(left + 194, y, left + panelW - 20, y + 39, CARD);
                drawText(context, module.title, left + 207, y + 7, WHITE, true);
                drawText(context, module.description, left + 207, y + 23, MUTED, false);
                boolean enabled = TellyConfig.enabled(module.key);
                int toggleLeft = left + panelW - 88;
                context.fill(toggleLeft, y + 9, toggleLeft + 66, y + 30, enabled ? 0xFF49366E : 0xFF34394B);
                context.fill(toggleLeft + (enabled ? 46 : 4), y + 12, toggleLeft + (enabled ? 62 : 20), y + 27,
                        enabled ? PURPLE : 0xFF8A91A4);
                drawText(context, enabled ? "ON" : "OFF", toggleLeft - 29, y + 15, enabled ? PURPLE : MUTED, true);
                hitBoxes.add(new HitBox(toggleLeft - 34, y + 5, toggleLeft + 72, y + 34, module.key, true));
            }
            if (modules.size() > visibleRows) {
                drawText(context, "SCROLL FOR MORE  ·  " + (scrollOffset + 1) + "–" + Math.min(modules.size(), scrollOffset + visibleRows) + "/" + modules.size(),
                        left + panelW - 250, top + panelH - 57, MUTED, false);
            }
            if (activeCategory.equals("Visuals")) {
                int controlY = top + panelH - 78;
                int gap = 8;
                int controlW = Math.max(94, (panelW - 220 - gap * 2) / 3);
                drawSetting(context, left + 194, controlY, controlW, "SIZE  " + TellyConfig.crosshairSize(), "crosshair-size", mouseX, mouseY);
                drawSetting(context, left + 194 + controlW + gap, controlY, controlW, "GAP  " + TellyConfig.crosshairGap(), "crosshair-gap", mouseX, mouseY);
                drawSetting(context, left + 194 + (controlW + gap) * 2, controlY, controlW, "COLOR  " + TellyConfig.crosshairColorName(), "crosshair-color", mouseX, mouseY);
            }
        }

        int footerY = top + panelH - 38;
        context.fill(left + 188, footerY - 5, left + panelW - 14, footerY - 4, 0xFF303548);
        drawText(context, "RIGHT SHIFT  ·  OPEN / CLOSE", left + 195, footerY + 8, MUTED, false);
        drawText(context, "ESC  ·  BACK", left + panelW - 110, footerY + 8, PURPLE, false);
        super.render(context, mouseX, mouseY, delta);
    }

    private void drawSetting(DrawContext context, int x, int y, int controlW, String label, String action,
                             int mouseX, int mouseY) {
        int right = x + controlW;
        boolean hovered = mouseX >= x && mouseX <= right && mouseY >= y && mouseY <= y + 34;
        context.fill(x, y, right, y + 34, hovered ? 0xFF302744 : CARD);
        context.fill(x, y, x + 2, y + 34, PURPLE);
        drawText(context, label, x + 8, y + 12, WHITE, true);
        hitBoxes.add(new HitBox(x, y, right, y + 34, action, false));
    }

    private void drawProfile(DrawContext context, int x, int y, String title, String subtitle, String profile,
                             int mouseX, int mouseY) {
        int right = Math.min(x + 475, width - 24);
        boolean hovered = mouseX >= x && mouseX <= right && mouseY >= y && mouseY <= y + 55;
        context.fill(x, y, right, y + 55, hovered ? 0xFF272D42 : CARD);
        context.fill(x, y, x + 3, y + 55, PURPLE);
        drawText(context, title, x + 15, y + 10, WHITE, true);
        drawText(context, subtitle, x + 15, y + 29, MUTED, false);
        hitBoxes.add(new HitBox(x, y, right, y + 55, profile, false));
    }

    @Override
    public boolean mouseScrolled(double mouseX, double mouseY, double horizontalAmount, double verticalAmount) {
        int count = CATEGORIES.getOrDefault(activeCategory, List.of()).size();
        int panelH = Math.max(320, Math.min(450, height - 32));
        int visibleRows = Math.max(1, (panelH - 137) / 48);
        if (count > visibleRows) {
            scrollOffset = Math.max(0, Math.min(count - visibleRows, scrollOffset + (verticalAmount < 0 ? 1 : -1)));
            return true;
        }
        return super.mouseScrolled(mouseX, mouseY, horizontalAmount, verticalAmount);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        for (HitBox box : hitBoxes) {
            if (mouseX >= box.x1 && mouseX <= box.x2 && mouseY >= box.y1 && mouseY <= box.y2) {
                if (box.toggle) TellyConfig.toggle(box.value);
                else if (CATEGORIES.containsKey(box.value)) { activeCategory = box.value; scrollOffset = 0; }
                else if (box.value.equals("balanced") || box.value.equals("pvp") || box.value.equals("minimal")) {
                    TellyConfig.applyProfile(box.value);
                } else if (box.value.equals("open-aim-trainer")) {
                    MinecraftClient.getInstance().setScreen(new TellyAimTrainerScreen(this));
                } else if (box.value.equals("open-session-analytics")) {
                    MinecraftClient.getInstance().setScreen(new TellyAnalyticsScreen(this));
                } else if (box.value.equals("crosshair-size")) {
                    TellyConfig.cycleCrosshairSize();
                } else if (box.value.equals("crosshair-gap")) {
                    TellyConfig.cycleCrosshairGap();
                } else if (box.value.equals("crosshair-color")) {
                    TellyConfig.cycleCrosshairColor();
                } else if (box.value.equals("open-layout-editor")) {
                    MinecraftClient.getInstance().setScreen(new TellyHudEditorScreen(this));
                } else if (box.value.equals("reset-layout")) {
                    TellyConfig.resetHudLayout();
                }
                return true;
            }
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE || keyCode == GLFW.GLFW_KEY_RIGHT_SHIFT) {
            close();
            return true;
        }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private String categorySubtitle(String category) {
        return switch (category) {
            case "HUD" -> "Toggle the live information shown while you play.";
            case "Combat" -> "Target, reach, cooldown and combat feedback modules.";
            case "Movement" -> "Movement telemetry, sprint tracking and session tools.";
            case "World" -> "Biome, time, target block and position information.";
            case "Visuals" -> "Map and small visual overlays.";
            case "Performance" -> "Client performance and memory monitors.";
            case "Training" -> "Practice aiming in an offline moving-target range.";
            case "Analytics" -> "Review local session performance and movement metrics.";
            case "Profiles" -> "Switch the whole module setup in one click.";
            case "Layout" -> "Move your HUD panels and save their positions.";
            case "Settings" -> "Client identity and module shortcuts.";
            default -> "TELLY Client modules.";
        };
    }

    private void drawText(DrawContext context, String value, int x, int y, int color, boolean bold) {
        context.drawTextWithShadow(textRenderer, Text.literal(value), x, y, color);
    }

    private record Module(String key, String title, String description) {}
    private record HitBox(int x1, int y1, int x2, int y2, String value, boolean toggle) {}
}
