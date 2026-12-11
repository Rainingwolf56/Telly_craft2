package ir.tellycraft.client;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.rendering.v1.HudRenderCallback;
import net.fabricmc.fabric.api.client.screen.v1.ScreenEvents;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.GameMenuScreen;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFWImage;
import org.lwjgl.system.MemoryStack;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.nio.ByteBuffer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.lwjgl.glfw.GLFW;

public final class TellyClient implements ClientModInitializer {
    public static final String MOD_ID = "telly_client";
    public static final Logger LOGGER = LoggerFactory.getLogger("TELLY Client");
    public static KeyBinding OPEN_MENU;
    public static KeyBinding ZOOM_KEY;
    private static Integer previousFov;
    private static boolean windowBrandApplied;

    public static boolean isZooming() {
        return previousFov != null;
    }

    @Override
    public void onInitializeClient() {
        TellyConfig.load();
        OPEN_MENU = KeyBindingHelper.registerKeyBinding(new KeyBinding(
                "key.telly_client.open_menu",
                InputUtil.Type.KEYSYM,
                GLFW.GLFW_KEY_RIGHT_SHIFT,
                "category.telly_client"
        ));
        ZOOM_KEY = KeyBindingHelper.registerKeyBinding(new KeyBinding(
                "key.telly_client.zoom",
                InputUtil.Type.KEYSYM,
                GLFW.GLFW_KEY_C,
                "category.telly_client"
        ));

        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            TellyStats.tick(client);
            applyWindowBrand(client);
            boolean zoomWanted = TellyConfig.enabled("zoom") && ZOOM_KEY.isPressed()
                    && client.player != null && client.currentScreen == null;
            if (zoomWanted) {
                if (previousFov == null) previousFov = client.options.getFov().getValue();
                client.options.getFov().setValue(Math.min(previousFov, 30));
            } else if (previousFov != null) {
                client.options.getFov().setValue(previousFov);
                previousFov = null;
            }
            while (OPEN_MENU.wasPressed()) {
                if (client.currentScreen == null) client.setScreen(new TellyMenuScreen(null));
            }
        });

        HudRenderCallback.EVENT.register(TellyHud::render);

        ScreenEvents.AFTER_INIT.register((client, screen, scaledWidth, scaledHeight) -> {
            if (screen instanceof TitleScreen) {
                TellyServers.ensurePinned(client);
                screen.addDrawableChild(net.minecraft.client.gui.widget.ButtonWidget.builder(
                        Text.literal("PLAY TELLYCRAFT"), button -> {
                            TellyServers.ensurePinned(client);
                            client.setScreen(new MultiplayerScreen(screen));
                        }).dimensions((screen.width - 156) / 2, 8, 156, 20).build());
                screen.addDrawableChild(net.minecraft.client.gui.widget.ButtonWidget.builder(
                        Text.literal("TELLY CLIENT"), button -> client.setScreen(new TellyMenuScreen(screen)))
                        .dimensions((screen.width - 156) / 2, 32, 156, 20).build());
            } else if (screen instanceof GameMenuScreen) {
                screen.addDrawableChild(net.minecraft.client.gui.widget.ButtonWidget.builder(
                        Text.literal("TELLY CLIENT"), button -> client.setScreen(new TellyMenuScreen(screen)))
                        .dimensions((screen.width - 156) / 2, 8, 156, 20).build());
            }
        });

        String installedVersion = net.fabricmc.loader.api.FabricLoader.getInstance()
                .getModContainer(MOD_ID)
                .map(container -> container.getMetadata().getVersion().getFriendlyString())
                .orElse("unknown");
        LOGGER.info("TELLY_CORE_READY | version={} | minecraft=1.21.1 | loader=Fabric | modules=47", installedVersion);
        try {
            java.nio.file.Path marker = net.fabricmc.loader.api.FabricLoader.getInstance().getGameDir()
                    .resolve("logs").resolve("telly-client-runtime.txt");
            java.nio.file.Files.createDirectories(marker.getParent());
            java.nio.file.Files.writeString(marker,
                    "TELLY_CORE_READY\nversion=" + installedVersion + "\nminecraft=1.21.1\nloader=Fabric\n",
                    java.nio.charset.StandardCharsets.UTF_8);
        } catch (java.io.IOException exception) {
            LOGGER.warn("TELLY core loaded, but the runtime marker could not be written.", exception);
        }
    }

    private static void applyWindowBrand(MinecraftClient client) {
        if (windowBrandApplied || client.getWindow() == null || client.getWindow().getHandle() == 0L) return;
        try (InputStream smallStream = TellyClient.class.getResourceAsStream("/assets/telly_client/telly-icon-16.png");
             InputStream largeStream = TellyClient.class.getResourceAsStream("/assets/telly_client/telly-icon-32.png")) {
            if (smallStream == null || largeStream == null) throw new IllegalStateException("TELLY icon assets are missing.");
            BufferedImage small = ImageIO.read(smallStream);
            BufferedImage large = ImageIO.read(largeStream);
            try (MemoryStack stack = MemoryStack.stackPush()) {
                GLFWImage.Buffer icons = GLFWImage.malloc(2, stack);
                icons.get(0).set(small.getWidth(), small.getHeight(), rgba(stack, small));
                icons.get(1).set(large.getWidth(), large.getHeight(), rgba(stack, large));
                org.lwjgl.glfw.GLFW.glfwSetWindowIcon(client.getWindow().getHandle(), icons);
            }
            client.getWindow().setTitle("TELLY Client  |  TellyCraft");
            windowBrandApplied = true;
            LOGGER.info("TELLY window icon and title applied.");
        } catch (Exception exception) {
            LOGGER.warn("Could not apply TELLY window branding; continuing with the default icon.", exception);
            windowBrandApplied = true;
        }
    }

    private static ByteBuffer rgba(MemoryStack stack, BufferedImage image) {
        ByteBuffer pixels = stack.malloc(image.getWidth() * image.getHeight() * 4);
        for (int y = 0; y < image.getHeight(); y++) {
            for (int x = 0; x < image.getWidth(); x++) {
                int argb = image.getRGB(x, y);
                pixels.put((byte) ((argb >> 16) & 0xFF));
                pixels.put((byte) ((argb >> 8) & 0xFF));
                pixels.put((byte) (argb & 0xFF));
                pixels.put((byte) ((argb >> 24) & 0xFF));
            }
        }
        return pixels.flip();
    }
}
