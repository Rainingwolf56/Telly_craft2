package ir.tellycraft.client.mixin;

import ir.tellycraft.client.TellyConfig;
import ir.tellycraft.client.TellyHud;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.hud.InGameHud;
import net.minecraft.client.render.RenderTickCounter;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/** Replaces Minecraft's vanilla crosshair only while the TELLY crosshair module is enabled. */
@Mixin(InGameHud.class)
public abstract class InGameHudMixin {
    @Inject(method = "renderCrosshair", at = @At("HEAD"), cancellable = true)
    private void telly$replaceVanillaCrosshair(DrawContext context, RenderTickCounter tickCounter, CallbackInfo ci) {
        MinecraftClient client = MinecraftClient.getInstance();
        if (TellyConfig.enabled("crosshair") && !TellyConfig.enabled("cinematicMode") && !client.options.hudHidden) {
            ci.cancel();
            TellyHud.renderCustomCrosshair(context);
        }
    }
}
