package ir.tellycraft.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

import java.util.Locale;

/** Read-only analytics for the current local game session. */
public final class TellyAnalyticsScreen extends Screen {
    private final Screen parent;
    public TellyAnalyticsScreen(Screen parent) { super(Text.literal("TELLY Session Analytics")); this.parent = parent; }
    @Override public boolean shouldPause() { return false; }
    @Override public void close() { MinecraftClient.getInstance().setScreen(parent); }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xE90B0E17);
        int panelW = Math.min(620, width - 36), panelH = Math.min(430, height - 36);
        int x = (width - panelW) / 2, y = (height - panelH) / 2;
        context.fill(x, y, x + panelW, y + panelH, 0xF0141928);
        context.fill(x, y, x + panelW, y + 3, 0xFF9B72FF);
        context.drawTextWithShadow(textRenderer, Text.literal("TELLY  /  SESSION ANALYTICS"), x + 22, y + 20, 0xFFF4F5FA);
        context.drawTextWithShadow(textRenderer, Text.literal("CURRENT WORLD / SERVER SESSION"), x + 22, y + 40, 0xFF9AA4BB);
        String[][] stats = {
            {"ATTACK ATTEMPTS", String.valueOf(TellyStats.attacks())},
            {"CURRENT COMBO", String.valueOf(TellyStats.combo())},
            {"LEFT / RIGHT CPS", TellyStats.leftCps() + " / " + TellyStats.rightCps()},
            {"LOCAL DEATH COUNT", String.valueOf(TellyStats.deaths())},
            {"W-TAPS / S-TAPS", TellyStats.wTaps() + " / " + TellyStats.sTaps()},
            {"JUMPS", String.valueOf(TellyStats.jumps())},
            {"AIR TIME", String.format(Locale.ROOT, "%.1f s", TellyStats.airTicks() / 20.0)},
            {"DISTANCE", String.format(Locale.ROOT, "%.1f blocks", TellyStats.distanceTravelled())},
            {"SESSION TIME", formatTime(TellyStats.sessionSeconds())},
            {"MOVEMENT SPEED", String.format(Locale.ROOT, "%.1f blocks/s", TellyStats.speedBps())}
        };
        int cols = 2, gap = 10, cellW = (panelW - 44 - gap) / cols, cellH = 48;
        for (int i = 0; i < stats.length; i++) {
            int col = i % cols, row = i / cols, cx = x + 22 + col * (cellW + gap), cy = y + 76 + row * (cellH + 8);
            context.fill(cx, cy, cx + cellW, cy + cellH, 0xFF202638);
            context.drawTextWithShadow(textRenderer, Text.literal(stats[i][0]), cx + 10, cy + 8, 0xFF9AA4BB);
            context.drawTextWithShadow(textRenderer, Text.literal(stats[i][1]), cx + 10, cy + 25, 0xFFF4F5FA);
        }
        context.drawTextWithShadow(textRenderer, Text.literal("Note: attacks are local attempts, not server-confirmed hits or wins."), x + 22, y + panelH - 42, 0xFFFFC56B);
        context.drawTextWithShadow(textRenderer, Text.literal("ESC / RIGHT SHIFT  ·  BACK"), x + 22, y + panelH - 23, 0xFF9AA4BB);
        super.render(context, mouseX, mouseY, delta);
    }

    private String formatTime(long seconds) {
        return String.format(Locale.ROOT, "%02d:%02d:%02d", seconds / 3600, (seconds % 3600) / 60, seconds % 60);
    }

    @Override public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE || keyCode == GLFW.GLFW_KEY_RIGHT_SHIFT) { close(); return true; }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }
}
