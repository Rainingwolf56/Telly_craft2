package com.tellycraft.modules;

import com.tellycraft.CpsCounter;
import com.tellycraft.Module;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.settings.KeyBinding;
import org.lwjgl.input.Keyboard;
import org.lwjgl.input.Mouse;

public class KeystrokesModule extends Module {
    public KeystrokesModule() { super("Keystrokes", 4, 190); }
    @Override public int width()  { return 58; }
    @Override public int height() { return 76; }

    private boolean down(KeyBinding k) {
        int c = k.getKeyCode();
        return c < 0 ? Mouse.isButtonDown(c + 100) : Keyboard.isKeyDown(c);
    }

    private void box(int bx, int by, int w, int h, String label, boolean on) {
        Gui.drawRect(bx, by, bx + w, by + h, on ? 0xB0FFFFFF : 0x70000000);
        int tc = on ? 0xFF000000 : color();
        font().drawString(label, bx + (w - font().getStringWidth(label)) / 2, by + (h - 8) / 2, tc);
    }

    @Override protected void drawContent() {
        box(20, 0, 18, 18, "W", down(mc.gameSettings.keyBindForward));
        box(0, 20, 18, 18, "A", down(mc.gameSettings.keyBindLeft));
        box(20, 20, 18, 18, "S", down(mc.gameSettings.keyBindBack));
        box(40, 20, 18, 18, "D", down(mc.gameSettings.keyBindRight));
        box(0, 40, 28, 18, "L " + CpsCounter.getLeft(), Mouse.isButtonDown(0));
        box(30, 40, 28, 18, "R " + CpsCounter.getRight(), Mouse.isButtonDown(1));
        box(0, 60, 58, 14, "SPACE", down(mc.gameSettings.keyBindJump));
    }
}
