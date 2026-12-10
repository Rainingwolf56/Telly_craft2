package com.tellycraft;

import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.GuiButton;
import net.minecraft.client.gui.GuiScreen;

import java.io.IOException;

/** Telly_craft settings: per-module toggle, scale -/+, color, and drag-to-move on screen. */
public class ModMenuGui extends GuiScreen {
    private Module dragging;
    private int dx, dy;

    @Override public void initGui() {
        buttonList.clear();
        int i = 0;
        for (Module m : TellyCraft.modules.list) {
            int by = 34 + i * 22;
            buttonList.add(new GuiButton(i * 4,     8,   by, 96, 20, label(m)));
            buttonList.add(new GuiButton(i * 4 + 1, 108, by, 20, 20, "-"));
            buttonList.add(new GuiButton(i * 4 + 2, 130, by, 20, 20, "+"));
            buttonList.add(new GuiButton(i * 4 + 3, 152, by, 30, 20, "Col"));
            i++;
        }
    }

    private String label(Module m) { return m.name + ": " + (m.enabled ? "ON" : "OFF"); }

    @Override protected void actionPerformed(GuiButton b) {
        Module m = TellyCraft.modules.list.get(b.id / 4);
        switch (b.id % 4) {
            case 0: m.enabled = !m.enabled; b.displayString = label(m); break;
            case 1: m.scale = Math.max(0.5f, m.scale - 0.1f); break;
            case 2: m.scale = Math.min(2.5f, m.scale + 0.1f); break;
            case 3: m.colorIndex = (m.colorIndex + 1) % Module.COLORS.length; break;
        }
    }

    @Override protected void mouseClicked(int mx, int my, int btn) throws IOException {
        super.mouseClicked(mx, my, btn);
        if (btn != 0 || mx < 190) return;
        java.util.List<Module> l = TellyCraft.modules.list;
        for (int i = l.size() - 1; i >= 0; i--) {
            Module m = l.get(i);
            if (m.enabled && m.hit(mx, my)) { dragging = m; dx = mx - m.x; dy = my - m.y; return; }
        }
    }

    @Override protected void mouseClickMove(int mx, int my, int btn, long t) {
        if (dragging != null) { dragging.x = mx - dx; dragging.y = my - dy; }
    }

    @Override protected void mouseReleased(int mx, int my, int state) {
        super.mouseReleased(mx, my, state);
        dragging = null;
    }

    @Override public void drawScreen(int mx, int my, float pt) {
        drawRect(0, 0, 188, height, 0xC0101018);
        drawString(fontRendererObj, "Telly_craft", 8, 10, 0x55FFFF);
        drawString(fontRendererObj, "Drag HUD items on the right", 8, 22, 0xAAAAAA);
        for (Module m : TellyCraft.modules.list) {
            if (!m.enabled) continue;
            m.draw();
            int w = (int) (m.width() * m.scale), h = (int) (m.height() * m.scale);
            int c = 0xFF55FFFF;
            Gui.drawRect(m.x - 1, m.y - 1, m.x + w + 1, m.y, c);
            Gui.drawRect(m.x - 1, m.y + h, m.x + w + 1, m.y + h + 1, c);
            Gui.drawRect(m.x - 1, m.y, m.x, m.y + h, c);
            Gui.drawRect(m.x + w, m.y, m.x + w + 1, m.y + h, c);
        }
        super.drawScreen(mx, my, pt);
    }

    @Override public void onGuiClosed() { TellyCraft.modules.save(); }
    @Override public boolean doesGuiPauseGame() { return false; }
}
