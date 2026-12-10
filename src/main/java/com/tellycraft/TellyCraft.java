package com.tellycraft;

import net.minecraft.client.Minecraft;
import net.minecraft.client.settings.KeyBinding;
import net.minecraftforge.client.event.MouseEvent;
import net.minecraftforge.client.event.RenderGameOverlayEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.fml.client.registry.ClientRegistry;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.common.Mod.EventHandler;
import net.minecraftforge.fml.common.event.FMLInitializationEvent;
import net.minecraftforge.fml.common.eventhandler.SubscribeEvent;
import net.minecraftforge.fml.common.gameevent.InputEvent;
import org.lwjgl.input.Keyboard;

@Mod(modid = "tellycraft", name = "Telly_craft", version = "1.0",
     clientSideOnly = true, acceptedMinecraftVersions = "[1.8.9]")
public class TellyCraft {
    public static ModuleManager modules;
    public static KeyBinding openMenu;

    @EventHandler
    public void init(FMLInitializationEvent e) {
        modules = new ModuleManager();
        modules.load();
        openMenu = new KeyBinding("Open Telly_craft menu", Keyboard.KEY_RSHIFT, "Telly_craft");
        ClientRegistry.registerKeyBinding(openMenu);
        MinecraftForge.EVENT_BUS.register(this);
    }

    @SubscribeEvent
    public void onKey(InputEvent.KeyInputEvent e) {
        if (openMenu.isPressed()) Minecraft.getMinecraft().displayGuiScreen(new ModMenuGui());
    }

    @SubscribeEvent
    public void onMouse(MouseEvent e) {
        if (!e.buttonstate) return;
        if (e.button == 0) CpsCounter.left();
        else if (e.button == 1) CpsCounter.right();
    }

    @SubscribeEvent
    public void onRender(RenderGameOverlayEvent.Post e) {
        if (e.type != RenderGameOverlayEvent.ElementType.ALL) return;
        Minecraft mc = Minecraft.getMinecraft();
        if (mc.gameSettings.showDebugInfo || mc.thePlayer == null) return;
        modules.renderAll();
    }
}
