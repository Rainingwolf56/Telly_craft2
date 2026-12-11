package ir.tellycraft.client.mixin;

import ir.tellycraft.client.TellyServers;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(MultiplayerScreen.class)
public abstract class MultiplayerScreenMixin {
    @Inject(method = "init", at = @At("HEAD"))
    private void telly$pinFeaturedServer(CallbackInfo ci) {
        TellyServers.ensurePinned(MinecraftClient.getInstance());
    }
}
