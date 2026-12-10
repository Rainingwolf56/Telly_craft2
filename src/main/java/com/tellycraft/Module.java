package com.tellycraft;

import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.FontRenderer;
import net.minecraft.client.renderer.GlStateManager;

public abstract class Module {
    public final String name;
    public boolean enabled = true;
    public int x, y;
    public float scale = 1f;
    public int colorIndex = 0;
    public static final int[] COLORS = {0xFFFFFF, 0x55FFFF, 0x55FF55, 0xFFFF55, 0xFF5555, 0xFF55FF, 0xFFAA00};

    protected final Minecraft mc = Minecraft.getMinecraft();

    public Module(String name, int x, int y) { this.name = name; this.x = x; this.y = y; }

    public int color() { return 0xFF000000 | COLORS[colorIndex % COLORS.length]; }
    protected FontRenderer font() { return mc.fontRendererObj; }

    public abstract int width();
    public abstract int height();
    protected abstract void drawContent();

    public void draw() {
        GlStateManager.pushMatrix();
        GlStateManager.translate(x, y, 0);
        GlStateManager.scale(scale, scale, 1f);
        drawContent();
        GlStateManager.popMatrix();
    }

    public boolean hit(int mx, int my) {
        return mx >= x && my >= y && mx <= x + width() * scale && my <= y + height() * scale;
    }
}
