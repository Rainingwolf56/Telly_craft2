package ir.tellycraft.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

/** Lightweight offline aim practice. Click the moving target during the 30-second round. */
public final class TellyAimTrainerScreen extends Screen {
    private static final long ROUND_MS = 30_000L;
    private static final int TARGET_RADIUS = 18;
    private final Screen parent;
    private long startedAt;
    private int hits;
    private int shots;
    private int phase;
    private boolean finished;

    public TellyAimTrainerScreen(Screen parent) {
        super(Text.literal("TELLY Aim Trainer"));
        this.parent = parent;
    }

    @Override public boolean shouldPause() { return false; }
    @Override protected void init() { startedAt = System.currentTimeMillis(); finished = false; }
    @Override public void close() { MinecraftClient.getInstance().setScreen(parent); }

    private long elapsed() { return Math.max(0L, System.currentTimeMillis() - startedAt); }
    private long remaining() { return Math.max(0L, ROUND_MS - elapsed()); }
    private int targetX() {
        double t = (elapsed() + phase * 430.0) / 1000.0;
        int amplitude = Math.max(30, Math.min(150, width / 3));
        return width / 2 + (int) (Math.sin(t * 1.7) * amplitude);
    }
    private int targetY() {
        double t = (elapsed() + phase * 270.0) / 1000.0;
        int amplitude = Math.max(24, Math.min(95, height / 5));
        return height / 2 + (int) (Math.cos(t * 2.15) * amplitude);
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        if (!finished && remaining() == 0) finished = true;
        context.fill(0, 0, width, height, 0xE90B0E17);
        context.fill(18, 18, width - 18, height - 18, 0xF0141928);
        context.fill(18, 18, width - 18, 21, 0xFF9B72FF);
        context.drawTextWithShadow(textRenderer, Text.literal("TELLY  /  AIM TRAINER"), 34, 34, 0xFFF4F5FA);
        String timer = finished ? "ROUND COMPLETE" : String.format(java.util.Locale.ROOT, "TIME  %02d:%02d", remaining() / 1000, (remaining() % 1000) / 10);
        context.drawTextWithShadow(textRenderer, Text.literal(timer), width - textRenderer.getWidth(timer) - 36, 34, 0xFFB99BFF);
        context.drawTextWithShadow(textRenderer, Text.literal("HITS  " + hits + "     SHOTS  " + shots + "     ACCURACY  " + accuracy() + "%"), 34, 54, 0xFFBFC6D8);

        if (!finished) {
            int x = targetX(), y = targetY();
            context.fill(x - TARGET_RADIUS - 3, y - TARGET_RADIUS - 3, x + TARGET_RADIUS + 3, y + TARGET_RADIUS + 3, 0xFF0B0E17);
            context.fill(x - TARGET_RADIUS, y - TARGET_RADIUS, x + TARGET_RADIUS, y + TARGET_RADIUS, 0xFFE65B78);
            context.fill(x - 11, y - 11, x + 11, y + 11, 0xFFF4F5FA);
            context.fill(x - 4, y - 4, x + 4, y + 4, 0xFF9B72FF);
            context.drawCenteredTextWithShadow(textRenderer, Text.literal("CLICK THE MOVING TARGET"), width / 2, height - 45, 0xFFBFC6D8);
        } else {
            context.drawCenteredTextWithShadow(textRenderer, Text.literal("ROUND COMPLETE"), width / 2, height / 2 - 30, 0xFFF4F5FA);
            context.drawCenteredTextWithShadow(textRenderer, Text.literal("Hits: " + hits + "   Shots: " + shots + "   Accuracy: " + accuracy() + "%"), width / 2, height / 2 - 8, 0xFFB99BFF);
            context.drawCenteredTextWithShadow(textRenderer, Text.literal("Click anywhere to run another round"), width / 2, height / 2 + 24, 0xFFBFC6D8);
        }
        context.drawTextWithShadow(textRenderer, Text.literal("ESC  ·  BACK TO TELLY"), 34, height - 30, 0xFF9AA4BB);
        super.render(context, mouseX, mouseY, delta);
    }

    private int accuracy() { return shots == 0 ? 0 : Math.round(hits * 100.0f / shots); }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        if (finished) { hits = 0; shots = 0; phase = 0; startedAt = System.currentTimeMillis(); finished = false; return true; }
        if (mouseY < 72 || mouseY > height - 50) return true;
        shots++;
        double dx = mouseX - targetX(), dy = mouseY - targetY();
        if (dx * dx + dy * dy <= TARGET_RADIUS * TARGET_RADIUS) { hits++; phase++; }
        return true;
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE || keyCode == GLFW.GLFW_KEY_RIGHT_SHIFT) { close(); return true; }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }
}
