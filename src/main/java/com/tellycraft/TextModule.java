package com.tellycraft;

import net.minecraft.client.gui.Gui;

public abstract class TextModule extends Module {
    public TextModule(String name, int x, int y) { super(name, x, y); }
    protected abstract String text();

    @Override public int width()  { return font().getStringWidth(text()) + 6; }
    @Override public int height() { return 12; }

    @Override protected void drawContent() {
        Gui.drawRect(0, 0, width(), height(), 0x70000000);
        font().drawStringWithShadow(text(), 3, 2, color());
    }
}
