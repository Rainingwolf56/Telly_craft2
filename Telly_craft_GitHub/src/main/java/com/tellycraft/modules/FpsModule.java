package com.tellycraft.modules;

import com.tellycraft.TextModule;
import net.minecraft.client.Minecraft;

public class FpsModule extends TextModule {
    public FpsModule() { super("FPS", 4, 4); }
    @Override protected String text() { return "FPS: " + Minecraft.getDebugFPS(); }
}
