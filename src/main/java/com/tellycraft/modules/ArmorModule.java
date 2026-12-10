package com.tellycraft.modules;

import com.tellycraft.Module;
import net.minecraft.client.renderer.GlStateManager;
import net.minecraft.client.renderer.RenderHelper;
import net.minecraft.item.ItemStack;

public class ArmorModule extends Module {
    public ArmorModule() { super("Armor", 4, 120); }
    @Override public int width()  { return 60; }
    @Override public int height() { return 72; }

    @Override protected void drawContent() {
        if (mc.thePlayer == null) return;
        RenderHelper.enableGUIStandardItemLighting();
        for (int i = 0; i < 4; i++) {
            ItemStack s = mc.thePlayer.inventory.armorItemInSlot(3 - i);
            if (s == null) continue;
            int yy = i * 18;
            mc.getRenderItem().renderItemAndEffectIntoGUI(s, 0, yy);
            if (s.isItemStackDamageable()) {
                int left = s.getMaxDamage() - s.getItemDamage();
                font().drawStringWithShadow(String.valueOf(left), 20, yy + 5, color());
            }
        }
        RenderHelper.disableStandardItemLighting();
        GlStateManager.disableLighting();
    }
}
