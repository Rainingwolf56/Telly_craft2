package com.tellycraft.modules;

import com.tellycraft.TextModule;
import net.minecraft.util.MathHelper;

public class CoordsModule extends TextModule {
    public CoordsModule() { super("Coords", 4, 36); }
    @Override protected String text() {
        if (mc.thePlayer == null) return "XYZ";
        return "XYZ: " + MathHelper.floor_double(mc.thePlayer.posX) + " "
                + MathHelper.floor_double(mc.thePlayer.posY) + " "
                + MathHelper.floor_double(mc.thePlayer.posZ);
    }
}
