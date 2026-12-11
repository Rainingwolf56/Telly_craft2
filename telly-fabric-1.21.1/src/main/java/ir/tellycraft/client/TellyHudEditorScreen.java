package ir.tellycraft.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayList;
import java.util.List;

/** Drag-and-drop editor for the main TELLY HUD panels. */
public final class TellyHudEditorScreen extends Screen {
    private static final int PURPLE = 0xFF9B72FF;
    private static final int PANEL = 0xEE141725;
    private static final int MUTED = 0xFF9AA4BB;
    private static final int WHITE = 0xFFF4F5FA;
    private final Screen parent;
    private final List<Panel> panels = new ArrayList<>();
    private String dragging = null;
    private int dragOffsetX;
    private int dragOffsetY;

    public TellyHudEditorScreen(Screen parent) {
        super(Text.literal("TELLY HUD Editor"));
        this.parent = parent;
    }

    @Override public boolean shouldPause() { return false; }
    @Override public void close() { MinecraftClient.getInstance().setScreen(parent); }

    private void buildPanels() {
        panels.clear();
        panels.add(new Panel("stats", "STATS HUD", TellyConfig.layoutX("stats", 8), TellyConfig.layoutY("stats", 8), 204, 80, TellyConfig.enabled("fps") || TellyConfig.enabled("cps") || TellyConfig.enabled("ping")));
        panels.add(new Panel("keystrokes", "KEYSTROKES", TellyConfig.layoutX("keystrokes", 8), TellyConfig.layoutY("keystrokes", height - 101), 104, 98, TellyConfig.enabled("keystrokes")));
        panels.add(new Panel("minimap", "MINI MAP", TellyConfig.layoutX("minimap", width - 95), TellyConfig.layoutY("minimap", 10), 88, 88, TellyConfig.enabled("minimap")));
        panels.add(new Panel("coordinates", "COORDINATES", TellyConfig.layoutX("coordinates", width - 178), TellyConfig.layoutY("coordinates", height - 34), 172, 28, TellyConfig.enabled("coordinates")));
        panels.add(new Panel("target", "TARGET HUD", TellyConfig.layoutX("target", width - 194), TellyConfig.layoutY("target", 142), 184, 70, TellyConfig.enabled("targetHud") || TellyConfig.enabled("reach")));
    }

    @Override
    public void render(DrawContext context, int mouseX, int mouseY, float delta) {
        context.fill(0, 0, width, height, 0xA8000000);
        buildPanels();
        context.fill(16, 16, width - 16, 66, PANEL);
        context.fill(16, 16, width - 16, 19, PURPLE);
        context.drawTextWithShadow(textRenderer, Text.literal("TELLY  /  HUD EDITOR"), 30, 29, WHITE);
        context.drawTextWithShadow(textRenderer, Text.literal("DRAG PANELS TO MOVE  ·  POSITIONS SAVE AUTOMATICALLY"), 30, 46, MUTED);

        for (Panel panel : panels) {
            if (!panel.enabled) {
                context.fill(panel.x, panel.y, panel.x + panel.w, panel.y + panel.h, 0x66222635);
                context.drawBorder(panel.x, panel.y, panel.w, panel.h, 0xFF626A7B);
                context.drawTextWithShadow(textRenderer, Text.literal(panel.label + "  ·  OFF"), panel.x + 7, panel.y + 8, MUTED);
                continue;
            }
            boolean selected = panel.id.equals(dragging) || mouseX >= panel.x && mouseX <= panel.x + panel.w && mouseY >= panel.y && mouseY <= panel.y + panel.h;
            context.fill(panel.x, panel.y, panel.x + panel.w, panel.y + panel.h, selected ? 0xDD322650 : 0xCC1A2030);
            context.fill(panel.x, panel.y, panel.x + panel.w, panel.y + 2, PURPLE);
            context.drawBorder(panel.x, panel.y, panel.w, panel.h, selected ? 0xFFFFC6FF : 0xFF725A9B);
            context.drawTextWithShadow(textRenderer, Text.literal(panel.label), panel.x + 7, panel.y + 8, WHITE);
            if (panel.id.equals("stats")) {
                context.drawTextWithShadow(textRenderer, Text.literal("FPS   CPS   PING   COMBO"), panel.x + 7, panel.y + 25, MUTED);
                context.drawTextWithShadow(textRenderer, Text.literal("RAM   SESSION   SPEED"), panel.x + 7, panel.y + 40, MUTED);
            } else if (panel.id.equals("keystrokes")) {
                context.drawTextWithShadow(textRenderer, Text.literal("W  A  S  D"), panel.x + 8, panel.y + 28, MUTED);
                context.drawTextWithShadow(textRenderer, Text.literal("LMB     SPACE     RMB"), panel.x + 8, panel.y + 47, MUTED);
            } else if (panel.id.equals("minimap")) {
                context.drawTextWithShadow(textRenderer, Text.literal("N"), panel.x + panel.w / 2 - 3, panel.y + 34, MUTED);
                context.drawBorder(panel.x + 14, panel.y + 27, panel.w - 28, panel.h - 38, 0xFF52617A);
            } else if (panel.id.equals("coordinates")) {
                context.drawTextWithShadow(textRenderer, Text.literal("X 120.0   Y 64.0   Z -35.0"), panel.x + 7, panel.y + 17, MUTED);
            } else if (panel.id.equals("target")) {
                context.drawTextWithShadow(textRenderer, Text.literal("Opponent  ·  HP 20.0"), panel.x + 7, panel.y + 27, MUTED);
                context.fill(panel.x + 7, panel.y + 43, panel.x + panel.w - 7, panel.y + 48, 0xFF49313F);
                context.fill(panel.x + 7, panel.y + 43, panel.x + panel.w - 40, panel.y + 48, 0xFF8EE6B0);
            }
        }
        int buttonX = width - 154;
        int buttonY = height - 42;
        context.fill(buttonX, buttonY, width - 16, buttonY + 25, 0xFF49366E);
        context.drawBorder(buttonX, buttonY, 138, 25, PURPLE);
        context.drawTextWithShadow(textRenderer, Text.literal("RESET POSITIONS"), buttonX + 12, buttonY + 8, WHITE);
        context.drawTextWithShadow(textRenderer, Text.literal("ESC  ·  BACK TO MODULES"), 22, height - 29, MUTED);
        super.render(context, mouseX, mouseY, delta);
    }

    @Override
    public boolean mouseClicked(double mouseX, double mouseY, int button) {
        if (button != 0) return super.mouseClicked(mouseX, mouseY, button);
        if (mouseX >= width - 154 && mouseX <= width - 16 && mouseY >= height - 42 && mouseY <= height - 17) {
            TellyConfig.resetHudLayout();
            return true;
        }
        buildPanels();
        for (Panel panel : panels) {
            if (panel.enabled && mouseX >= panel.x && mouseX <= panel.x + panel.w && mouseY >= panel.y && mouseY <= panel.y + panel.h) {
                dragging = panel.id;
                dragOffsetX = (int) mouseX - panel.x;
                dragOffsetY = (int) mouseY - panel.y;
                return true;
            }
        }
        return super.mouseClicked(mouseX, mouseY, button);
    }

    @Override
    public boolean mouseDragged(double mouseX, double mouseY, int button, double deltaX, double deltaY) {
        if (dragging == null || button != 0) return super.mouseDragged(mouseX, mouseY, button, deltaX, deltaY);
        Panel panel = panels.stream().filter(candidate -> candidate.id.equals(dragging)).findFirst().orElse(null);
        if (panel == null) return false;
        int x = Math.max(0, Math.min(width - panel.w, (int) mouseX - dragOffsetX));
        int y = Math.max(72, Math.min(height - panel.h - 12, (int) mouseY - dragOffsetY));
        TellyConfig.setLayout(dragging, x, y);
        return true;
    }

    @Override
    public boolean mouseReleased(double mouseX, double mouseY, int button) {
        if (button == 0 && dragging != null) { dragging = null; TellyConfig.save(); return true; }
        return super.mouseReleased(mouseX, mouseY, button);
    }

    @Override
    public boolean keyPressed(int keyCode, int scanCode, int modifiers) {
        if (keyCode == GLFW.GLFW_KEY_ESCAPE || keyCode == GLFW.GLFW_KEY_RIGHT_SHIFT) { close(); return true; }
        return super.keyPressed(keyCode, scanCode, modifiers);
    }

    private record Panel(String id, String label, int x, int y, int w, int h, boolean enabled) {}
}
