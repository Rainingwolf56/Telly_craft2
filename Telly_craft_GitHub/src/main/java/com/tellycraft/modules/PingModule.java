package com.tellycraft.modules;

import com.tellycraft.TextModule;
import net.minecraft.client.network.NetworkPlayerInfo;

public class PingModule extends TextModule {
    public PingModule() { super("Ping", 4, 52); }
    @Override protected String text() {
        if (mc.thePlayer == null || mc.getNetHandler() == null) return "Ping: -";
        NetworkPlayerInfo info = mc.getNetHandler().getPlayerInfo(mc.thePlayer.getUniqueID());
        return "Ping: " + (info == null ? "-" : info.getResponseTime() + "ms");
    }
}
