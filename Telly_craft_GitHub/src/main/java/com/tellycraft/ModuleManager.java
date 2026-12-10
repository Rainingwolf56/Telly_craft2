package com.tellycraft;

import com.tellycraft.modules.*;
import net.minecraft.client.Minecraft;
import net.minecraftforge.common.config.Configuration;

import java.io.File;
import java.util.ArrayList;
import java.util.List;

public class ModuleManager {
    public final List<Module> list = new ArrayList<Module>();
    private Configuration cfg;

    public ModuleManager() {
        list.add(new FpsModule());
        list.add(new CpsModule());
        list.add(new CoordsModule());
        list.add(new PingModule());
        list.add(new ArmorModule());
        list.add(new KeystrokesModule());
    }

    public void renderAll() {
        for (Module m : list) if (m.enabled) m.draw();
    }

    public void load() {
        cfg = new Configuration(new File(Minecraft.getMinecraft().mcDataDir, "config/tellycraft.cfg"));
        for (Module m : list) {
            m.enabled = cfg.get(m.name, "enabled", true).getBoolean();
            m.x = cfg.get(m.name, "x", m.x).getInt();
            m.y = cfg.get(m.name, "y", m.y).getInt();
            m.scale = (float) cfg.get(m.name, "scale", 1.0).getDouble();
            m.colorIndex = cfg.get(m.name, "color", 0).getInt();
        }
    }

    public void save() {
        for (Module m : list) {
            cfg.get(m.name, "enabled", true).set(m.enabled);
            cfg.get(m.name, "x", 0).set(m.x);
            cfg.get(m.name, "y", 0).set(m.y);
            cfg.get(m.name, "scale", 1.0).set((double) m.scale);
            cfg.get(m.name, "color", 0).set(m.colorIndex);
        }
        cfg.save();
    }
}
