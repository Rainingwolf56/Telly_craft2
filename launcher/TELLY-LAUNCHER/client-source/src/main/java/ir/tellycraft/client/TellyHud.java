package ir.tellycraft.client;

import net.minecraft.block.MapColor;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.render.RenderTickCounter;
import net.minecraft.entity.LivingEntity;
import net.minecraft.entity.effect.StatusEffectInstance;
import net.minecraft.item.ItemStack;
import net.minecraft.item.Items;
import net.minecraft.entity.player.PlayerEntity;
import net.minecraft.util.math.BlockPos;
import net.minecraft.world.Heightmap;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Live TELLY HUD. Modules render only when their persistent toggle is enabled. */
public final class TellyHud {
    private static final int PURPLE = 0xFF9B72FF;
    private static final int PANEL = 0xC9101421;
    private static final int PANEL_EDGE = 0xFF353047;
    private static final int TEXT = 0xFFF4F5FA;
    private static final int MUTED = 0xFF9AA4BB;
    private static final int MAP_SIZE = 13;
    private static final int TILE = 5;
    private static final int[][] MAP = new int[MAP_SIZE][MAP_SIZE];
    private static long lastMapUpdate;
    private static String lastWorldKey = "";

    private TellyHud() {}

    public static void render(DrawContext context, RenderTickCounter tickCounter) {
        MinecraftClient client = MinecraftClient.getInstance();
        if (client.player == null || client.world == null || client.options.hudHidden || TellyConfig.enabled("cinematicMode")) return;

        int width = context.getScaledWindowWidth();
        int height = context.getScaledWindowHeight();

        drawStats(context, client, TellyConfig.layoutX("stats", 8), TellyConfig.layoutY("stats", 8));
        if (TellyConfig.enabled("keystrokes")) drawKeystrokes(context, client,
                TellyConfig.layoutX("keystrokes", 8), TellyConfig.layoutY("keystrokes", height - 101));
        if (TellyConfig.enabled("minimap")) drawMiniMap(context, client,
                TellyConfig.layoutX("minimap", width - 95), TellyConfig.layoutY("minimap", 10));
        if (TellyConfig.enabled("coordinates")) drawCoordinates(context, client,
                TellyConfig.layoutX("coordinates", width - 178), TellyConfig.layoutY("coordinates", height - 34));
        if (TellyConfig.enabled("direction")) drawDirection(context, client.player, width - 178, height - 49);
        if (TellyConfig.enabled("armor") || TellyConfig.enabled("armorDurability")) {
            drawArmor(context, client, width / 2 - 38, height - 59);
        }
        if (TellyConfig.enabled("potions")) drawPotions(context, client, width - 178, height - 112);
        if (TellyConfig.enabled("targetHud") || TellyConfig.enabled("reach") || TellyConfig.enabled("damageIndicator")) {
            drawTargetHud(context, client, TellyConfig.layoutX("target", width - 194),
                    TellyConfig.layoutY("target", 142));
        }
        if (TellyConfig.enabled("blockInfo")) drawBlockInfo(context, client, width - 194, 228);
        if (TellyConfig.enabled("biome") || TellyConfig.enabled("worldTime")) drawWorldInfo(context, client, width - 178, 104);
        if (TellyConfig.enabled("itemInfo")) drawHeldItem(context, client, width / 2 + 72, height - 59);
        if (TellyConfig.enabled("attackCooldown")) drawAttackCooldown(context, client, width / 2, height / 2 + 18);
        if (TellyConfig.enabled("sprintStatus")) drawSprintStatus(context, client, 8, height - 119);
        if (TellyConfig.enabled("lowHealth") && client.player.getHealth() <= 6.0f) {
            centered(context, "LOW HEALTH", width / 2 - 45, 28, 90, 0xFFFF646E);
        }
        if (TellyConfig.enabled("lowDurability")) drawLowDurability(context, client, width / 2 - 65, height - 82);
        if (TellyClient.isZooming()) centered(context, "TELLY ZOOM", width / 2 - 38, 12, 76, PURPLE);
    }


    private static void drawStats(DrawContext context, MinecraftClient client, int x, int y) {
        List<Metric> metrics = new ArrayList<>();
        if (TellyConfig.enabled("fps")) metrics.add(new Metric("FPS", String.valueOf(client.getCurrentFps()), TEXT));
        if (TellyConfig.enabled("cps")) metrics.add(new Metric("CPS", TellyStats.leftCps() + " / " + TellyStats.rightCps(), TEXT));
        if (TellyConfig.enabled("ping")) metrics.add(new Metric("PING", ping(client) + " ms", TEXT));
        if (TellyConfig.enabled("combo")) metrics.add(new Metric("COMBO", String.valueOf(TellyStats.combo()), PURPLE));
        if (TellyConfig.enabled("hitCounter")) metrics.add(new Metric("ATTACKS", String.valueOf(TellyStats.attacks()), TEXT));
        if (TellyConfig.enabled("memory")) metrics.add(new Metric("RAM", memoryText(), TEXT));
        if (TellyConfig.enabled("tps")) metrics.add(new Metric("TPS", "N/A", 0xFFFFC56B));
        if (TellyConfig.enabled("speed")) metrics.add(new Metric("BPS", String.format(Locale.ROOT, "%.1f", TellyStats.speedBps()), TEXT));
        if (TellyConfig.enabled("wTap")) metrics.add(new Metric("W-TAP", String.valueOf(TellyStats.wTaps()), TEXT));
        if (TellyConfig.enabled("sTap")) metrics.add(new Metric("S-TAP", String.valueOf(TellyStats.sTaps()), TEXT));
        if (TellyConfig.enabled("sessionTimer")) metrics.add(new Metric("SESSION", formatDuration(TellyStats.sessionSeconds()), TEXT));
        if (TellyConfig.enabled("sessionStats")) metrics.add(new Metric("A / D", TellyStats.attacks() + " / " + TellyStats.deaths(), TEXT));
        if (TellyConfig.enabled("comboTimer")) metrics.add(new Metric("COMBO TIME", String.format(Locale.ROOT, "%.1fs", TellyStats.comboRemainingMs() / 1000.0), PURPLE));
        if (TellyConfig.enabled("jumpCounter")) metrics.add(new Metric("JUMPS", String.valueOf(TellyStats.jumps()), TEXT));
        if (TellyConfig.enabled("airTime")) metrics.add(new Metric("AIR TIME", String.format(Locale.ROOT, "%.1fs", TellyStats.airTicks() / 20.0), TEXT));
        if (TellyConfig.enabled("distanceTracker")) metrics.add(new Metric("DIST", String.format(Locale.ROOT, "%.0fm", TellyStats.distanceTravelled()), TEXT));
        if (TellyConfig.enabled("sprintDuration")) metrics.add(new Metric("SPRINT", formatDuration(TellyStats.sprintSeconds()), TEXT));
        if (TellyConfig.enabled("critIndicator")) {
            boolean critical = canCritical(client);
            metrics.add(new Metric("CRIT", critical ? "READY" : "WAIT", critical ? 0xFF8EE6B0 : MUTED));
        }
        if (TellyConfig.enabled("targetPing") || TellyConfig.enabled("targetHeldItem") || TellyConfig.enabled("targetFacing")) {
            PlayerEntity targetPlayer = focusedPlayer(client);
            if (targetPlayer != null) {
                if (TellyConfig.enabled("targetPing")) {
                    var entry = client.getNetworkHandler() == null ? null : client.getNetworkHandler().getPlayerListEntry(targetPlayer.getUuid());
                    metrics.add(new Metric("TARGET PING", entry == null ? "--" : entry.getLatency() + "ms", TEXT));
                }
                if (TellyConfig.enabled("targetHeldItem")) {
                    String held = targetPlayer.getMainHandStack().isEmpty() ? "EMPTY" : targetPlayer.getMainHandStack().getName().getString();
                    if (held.length() > 9) held = held.substring(0, 8) + "…";
                    metrics.add(new Metric("TARGET ITEM", held, TEXT));
                }
                if (TellyConfig.enabled("targetFacing")) metrics.add(new Metric("TARGET DIR", facing(targetPlayer), TEXT));
            }
        }
        if (TellyConfig.enabled("pearlCounter")) metrics.add(new Metric("PEARLS", String.valueOf(countItem(client, Items.ENDER_PEARL)), TEXT));
        if (TellyConfig.enabled("gappleCounter")) metrics.add(new Metric("GAPPLES", String.valueOf(countItem(client, Items.GOLDEN_APPLE) + countItem(client, Items.ENCHANTED_GOLDEN_APPLE)), TEXT));
        if (TellyConfig.enabled("totemCounter")) metrics.add(new Metric("TOTEMS", String.valueOf(countItem(client, Items.TOTEM_OF_UNDYING)), TEXT));
        if (TellyConfig.enabled("arrowCounter")) metrics.add(new Metric("ARROWS", String.valueOf(countItem(client, Items.ARROW) + countItem(client, Items.SPECTRAL_ARROW) + countItem(client, Items.TIPPED_ARROW)), TEXT));
        if (metrics.isEmpty()) return;

        int columns = 3;
        int cellW = 62;
        int cellH = 31;
        int rows = (metrics.size() + columns - 1) / columns;
        int totalW = columns * cellW + 8;
        int totalH = 25 + rows * cellH + 3;
        context.fill(x, y, x + totalW, y + totalH, PANEL);
        context.fill(x, y, x + totalW, y + 2, PURPLE);
        context.fill(x, y + 20, x + totalW, y + 21, PANEL_EDGE);
        String brand = TellyConfig.enabled("serverBrand") && client.getCurrentServerEntry() != null
                ? "TELLYCRAFT  /  LIVE HUD" : "TELLY CLIENT  /  LIVE HUD";
        text(context, brand, x + 7, y + 7, TEXT);

        for (int i = 0; i < metrics.size(); i++) {
            Metric metric = metrics.get(i);
            int col = i % columns;
            int row = i / columns;
            drawMetric(context, x + 4 + col * cellW, y + 24 + row * cellH, metric.label, metric.value, metric.valueColor);
        }
    }


    private static PlayerEntity focusedPlayer(MinecraftClient client) {
        if (client.crosshairTarget instanceof net.minecraft.util.hit.EntityHitResult hit
                && hit.getEntity() instanceof PlayerEntity player) return player;
        return null;
    }

    private static boolean canCritical(MinecraftClient client) {
        var player = client.player;
        return player != null && !player.isOnGround() && player.fallDistance > 0.0f
                && !player.isTouchingWater() && !player.isInLava() && !player.isClimbing()
                && !player.hasVehicle() && !player.isFallFlying();
    }

    private static String facing(net.minecraft.entity.Entity entity) {
        String[] directions = {"S", "SW", "W", "NW", "N", "NE", "E", "SE"};
        int octant = Math.floorMod(Math.round(entity.getYaw() / 45.0f), 8);
        return directions[octant];
    }

    private static int countItem(MinecraftClient client, net.minecraft.item.Item item) {
        int count = 0;
        for (ItemStack stack : client.player.getInventory().main) {
            if (stack.isOf(item)) count += stack.getCount();
        }
        for (ItemStack stack : client.player.getInventory().offHand) {
            if (stack.isOf(item)) count += stack.getCount();
        }
        return count;
    }

    private static String ping(MinecraftClient client) {
        if (client.getNetworkHandler() == null || client.player == null) return "--";
        var entry = client.getNetworkHandler().getPlayerListEntry(client.player.getUuid());
        return entry == null ? "--" : String.valueOf(Math.max(0, entry.getLatency()));
    }

    private static String memoryText() {
        Runtime runtime = Runtime.getRuntime();
        long used = (runtime.totalMemory() - runtime.freeMemory()) / 1024L / 1024L;
        long max = runtime.maxMemory() / 1024L / 1024L;
        return used + "/" + max + "M";
    }

    private static String formatDuration(long seconds) {
        long hours = seconds / 3600;
        long minutes = (seconds % 3600) / 60;
        long remaining = seconds % 60;
        return hours > 0 ? String.format(Locale.ROOT, "%d:%02d:%02d", hours, minutes, remaining)
                : String.format(Locale.ROOT, "%02d:%02d", minutes, remaining);
    }

    private static void drawMetric(DrawContext context, int x, int y, String label, String value, int valueColor) {
        context.fill(x, y, x + 58, y + 28, 0xA91C2130);
        text(context, label, x + 4, y + 3, MUTED);
        text(context, value, x + 4, y + 15, valueColor);
    }

    private static void drawKeystrokes(DrawContext context, MinecraftClient client, int x, int y) {
        int w = 24;
        int gap = 3;
        int h = 19;
        int center = x + w + gap;
        int secondRow = y + h + gap;
        int thirdRow = secondRow + h + gap;
        int fourthRow = thirdRow + h + gap;
        context.fill(x, y, x + 3 * w + 2 * gap + 10, y + 4 * h + 3 * gap + 8, PANEL);
        context.fill(x, y, x + 3 * w + 2 * gap + 10, y + 2, PURPLE);
        key(context, center, y + 4, w, h, "W", client.options.forwardKey.isPressed());
        key(context, x + 5, secondRow, w, h, "A", client.options.leftKey.isPressed());
        key(context, center, secondRow, w, h, "S", client.options.backKey.isPressed());
        key(context, center + w + gap, secondRow, w, h, "D", client.options.rightKey.isPressed());
        key(context, x + 5, thirdRow, w, h, "LS", client.options.sneakKey.isPressed());
        key(context, center, thirdRow, w, h, "SP", client.options.jumpKey.isPressed());
        key(context, center + w + gap, thirdRow, w, h, "SPR", client.options.sprintKey.isPressed());
        key(context, x + 5, fourthRow, w, h, "LMB", TellyStats.leftDown());
        key(context, center, fourthRow, w, h, "RMB", TellyStats.rightDown());
    }

    private static void key(DrawContext context, int x, int y, int w, int h, String label, boolean pressed) {
        context.fill(x, y, x + w, y + h, pressed ? 0xFF57418A : 0xFF252A39);
        context.fill(x, y, x + w, y + 2, pressed ? PURPLE : 0xFF454C60);
        centered(context, label, x, y + 6, w, pressed ? TEXT : MUTED);
    }

    private static void drawMiniMap(DrawContext context, MinecraftClient client, int x, int y) {
        updateMap(client);
        int mapPixels = MAP_SIZE * TILE;
        context.fill(x - 7, y - 5, x + mapPixels + 7, y + mapPixels + 22, PANEL);
        context.fill(x - 7, y - 5, x + mapPixels + 7, y - 3, PURPLE);
        text(context, "N", x + mapPixels / 2 - 2, y - 1, TEXT);
        for (int dz = 0; dz < MAP_SIZE; dz++) {
            for (int dx = 0; dx < MAP_SIZE; dx++) {
                int color = MAP[dz][dx];
                int px = x + dx * TILE;
                int py = y + 11 + dz * TILE;
                context.fill(px, py, px + TILE, py + TILE, color);
            }
        }
        int middle = MAP_SIZE / 2;
        context.fill(x + middle * TILE + 1, y + 11 + middle * TILE + 1,
                x + middle * TILE + TILE - 1, y + 11 + middle * TILE + TILE - 1, 0xFFFFF06A);
        text(context, "LOADED TERRAIN", x + 3, y + mapPixels + 13, MUTED);
    }

    private static void updateMap(MinecraftClient client) {
        long now = System.currentTimeMillis();
        String worldKey = client.world.getRegistryKey().getValue().toString();
        if (now - lastMapUpdate < 350 && worldKey.equals(lastWorldKey)) return;
        lastMapUpdate = now;
        lastWorldKey = worldKey;

        int centerX = client.player.getBlockX();
        int centerZ = client.player.getBlockZ();
        BlockPos.Mutable sample = new BlockPos.Mutable();
        for (int dz = 0; dz < MAP_SIZE; dz++) {
            for (int dx = 0; dx < MAP_SIZE; dx++) {
                int blockX = centerX + dx - MAP_SIZE / 2;
                int blockZ = centerZ + dz - MAP_SIZE / 2;
                if (!client.world.isChunkLoaded(blockX >> 4, blockZ >> 4)) {
                    MAP[dz][dx] = 0xFF262A36;
                    continue;
                }
                int topY = client.world.getTopY(Heightmap.Type.MOTION_BLOCKING, blockX, blockZ) - 1;
                if (topY < client.world.getBottomY()) {
                    MAP[dz][dx] = 0xFF262A36;
                    continue;
                }
                sample.set(blockX, topY, blockZ);
                MapColor mapColor = client.world.getBlockState(sample).getMapColor(client.world, sample);
                MAP[dz][dx] = 0xFF000000 | (mapColor.getRenderColor(MapColor.Brightness.NORMAL) & 0x00FFFFFF);
            }
        }
    }

    private static void drawCoordinates(DrawContext context, MinecraftClient client, int x, int y) {
        var pos = client.player.getPos();
        String coords = String.format(Locale.ROOT, "X %.1f  Y %.1f  Z %.1f", pos.x, pos.y, pos.z);
        int w = client.textRenderer.getWidth(coords) + 14;
        context.fill(x - 6, y - 5, x + w, y + 13, PANEL);
        text(context, coords, x, y, TEXT);
    }

    private static void drawDirection(DrawContext context, net.minecraft.entity.player.PlayerEntity player, int x, int y) {
        String[] directions = {"S", "SW", "W", "NW", "N", "NE", "E", "SE"};
        int octant = Math.floorMod(Math.round(player.getYaw() / 45.0f), 8);
        text(context, "FACING  " + directions[octant], x, y, PURPLE);
    }

    private static void drawArmor(DrawContext context, MinecraftClient client, int x, int y) {
        List<ItemStack> armor = new ArrayList<>();
        client.player.getArmorItems().forEach(armor::add);
        int width = armor.size() * 22 + 10;
        context.fill(x - 5, y - 4, x + width, y + 29, PANEL);
        int slot = 0;
        for (ItemStack stack : armor) {
            int itemX = x + slot * 22;
            context.drawItem(stack, itemX, y);
            if (stack.getCount() > 1) {
                String count = Integer.toString(stack.getCount());
                context.drawText(client.textRenderer, count, itemX + 17 - client.textRenderer.getWidth(count), y + 9, 0xFFFFFFFF, true);
            }
            if (TellyConfig.enabled("armorDurability") && !stack.isEmpty() && stack.getMaxDamage() > 0) {
                int remaining = Math.max(0, stack.getMaxDamage() - stack.getDamage());
                int percent = (int) (remaining * 100.0f / stack.getMaxDamage());
                int color = percent <= 15 ? 0xFFFF646E : percent <= 40 ? 0xFFFFC56B : 0xFF8EE6B0;
                centered(context, percent + "%", itemX - 1, y + 18, 19, color);
            }
            slot++;
        }
    }

    private static void drawPotions(DrawContext context, MinecraftClient client, int x, int y) {
        int index = 0;
        for (StatusEffectInstance effect : client.player.getStatusEffects()) {
            if (index >= 4) break;
            String name = effect.getEffectType().value().getName().getString();
            int seconds = Math.max(0, effect.getDuration() / 20);
            String line = name + "  " + (seconds / 60) + ":" + String.format(Locale.ROOT, "%02d", seconds % 60);
            context.fill(x - 6, y - 4 + index * 16, x + 164, y + 10 + index * 16, PANEL);
            text(context, line, x, y + index * 16, TEXT);
            index++;
        }
    }

    private static void drawTargetHud(DrawContext context, MinecraftClient client, int x, int y) {
        LivingEntity target = null;
        if (client.crosshairTarget instanceof net.minecraft.util.hit.EntityHitResult hit
                && hit.getEntity() instanceof LivingEntity living) target = living;
        if (target == null) {
            if (TellyConfig.enabled("targetHud")) {
                context.fill(x, y, x + 184, y + 45, PANEL);
                context.fill(x, y, x + 184, y + 2, PURPLE);
                text(context, "TARGET HUD", x + 8, y + 8, MUTED);
                text(context, "NO TARGET", x + 8, y + 24, TEXT);
            }
            if (TellyConfig.enabled("reach") && client.crosshairTarget != null) {
                double distance = client.player.getEyePos().distanceTo(client.crosshairTarget.getPos());
                String label = String.format(Locale.ROOT, "REACH  %.2f m", distance);
                int reachY = y + (TellyConfig.enabled("targetHud") ? 50 : 8);
                context.fill(x, reachY - 4, x + 184, reachY + 12, PANEL);
                text(context, label, x + 8, reachY, PURPLE);
            }
            return;
        }

        if (TellyConfig.enabled("targetHud")) {
            int panelHeight = TellyConfig.enabled("reach") || TellyConfig.enabled("damageIndicator") ? 65 : 48;
            context.fill(x, y, x + 184, y + panelHeight, PANEL);
            context.fill(x, y, x + 184, y + 2, PURPLE);
            String name = target.getName().getString();
            if (name.length() > 22) name = name.substring(0, 21) + "…";
            text(context, name, x + 8, y + 8, TEXT);
            float maxHealth = Math.max(1.0f, target.getMaxHealth());
            float health = Math.max(0.0f, target.getHealth());
            float ratio = Math.min(1.0f, health / maxHealth);
            int barX = x + 8;
            int barY = y + 24;
            context.fill(barX, barY, barX + 166, barY + 6, 0xFF33394B);
            context.fill(barX, barY, barX + Math.round(166 * ratio), barY + 6, ratio <= 0.3f ? 0xFFFF646E : 0xFF8EE6B0);
            text(context, String.format(Locale.ROOT, "%.1f / %.1f HP", health, maxHealth), x + 8, y + 35, MUTED);
            text(context, "ARMOR " + target.getArmor(), x + 112, y + 35, MUTED);
        }

        if (TellyConfig.enabled("reach")) {
            double distance = client.player.getEyePos().distanceTo(client.crosshairTarget.getPos());
            String label = String.format(Locale.ROOT, "REACH  %.2f m", distance);
            int reachY = y + (TellyConfig.enabled("targetHud") ? 51 : 8);
            context.fill(x, reachY - 4, x + 184, reachY + 12, PANEL);
            text(context, label, x + 8, reachY, PURPLE);
        }
        if (TellyConfig.enabled("damageIndicator") && TellyStats.damageAgeMs() < 1500) {
            String damage = String.format(Locale.ROOT, "RECENT HP CHANGE  %.1f", TellyStats.lastDamage());
            int damageY = y + (TellyConfig.enabled("targetHud") ? 68 : 25);
            context.fill(x, damageY - 4, x + 184, damageY + 12, PANEL);
            text(context, damage, x + 8, damageY, 0xFFFFC56B);
        }
    }

    private static void drawBlockInfo(DrawContext context, MinecraftClient client, int x, int y) {
        String value = "NO BLOCK TARGET";
        if (client.crosshairTarget instanceof net.minecraft.util.hit.BlockHitResult hit) {
            BlockPos pos = hit.getBlockPos();
            String block = client.world.getBlockState(pos).getBlock().getName().getString();
            value = block + "  " + pos.getX() + " " + pos.getY() + " " + pos.getZ();
        } else if (client.crosshairTarget instanceof net.minecraft.util.hit.EntityHitResult hit) {
            value = "ENTITY  " + hit.getEntity().getName().getString();
        }
        if (value.length() > 28) value = value.substring(0, 27) + "…";
        context.fill(x, y, x + 184, y + 20, PANEL);
        text(context, value, x + 7, y + 6, TEXT);
    }

    private static void drawWorldInfo(DrawContext context, MinecraftClient client, int x, int y) {
        int line = 0;
        if (TellyConfig.enabled("biome")) {
            String biome = client.world.getBiome(client.player.getBlockPos()).getKey()
                    .map(key -> key.getValue().toString()).orElse("unknown");
            if (biome.length() > 23) biome = biome.substring(biome.lastIndexOf(':') + 1);
            context.fill(x - 6, y - 3 + line * 16, x + 170, y + 11 + line * 16, PANEL);
            text(context, "BIOME  " + biome, x, y + line * 16, TEXT);
            line++;
        }
        if (TellyConfig.enabled("worldTime")) {
            long dayTime = Math.floorMod(client.world.getTimeOfDay(), 24000L);
            int hours = (int) ((dayTime / 1000L + 6L) % 24L);
            int minutes = (int) ((dayTime % 1000L) * 60L / 1000L);
            context.fill(x - 6, y - 3 + line * 16, x + 170, y + 11 + line * 16, PANEL);
            text(context, String.format(Locale.ROOT, "WORLD TIME  %02d:%02d", hours, minutes), x, y + line * 16, TEXT);
        }
    }

    private static void drawHeldItem(DrawContext context, MinecraftClient client, int x, int y) {
        ItemStack stack = client.player.getMainHandStack();
        String name = stack.isEmpty() ? "EMPTY HAND" : stack.getName().getString() + "  x" + stack.getCount();
        if (name.length() > 24) name = name.substring(0, 23) + "…";
        context.fill(x - 5, y - 4, x + 170, y + 20, PANEL);
        if (!stack.isEmpty()) context.drawItem(stack, x, y - 1);
        text(context, name, x + 20, y + 4, TEXT);
    }

    private static void drawAttackCooldown(DrawContext context, MinecraftClient client, int centerX, int centerY) {
        float progress = client.player.getAttackCooldownProgress(0.0f);
        int width = 64;
        int left = centerX - width / 2;
        context.fill(left, centerY, left + width, centerY + 7, PANEL);
        context.fill(left + 1, centerY + 1, left + 1 + Math.round((width - 2) * progress), centerY + 6, PURPLE);
        centered(context, "ATTACK " + Math.round(progress * 100) + "%", left - 12, centerY + 10, width + 24, TEXT);
    }

    public static void renderCustomCrosshair(DrawContext context) {
        drawCustomCrosshair(context, context.getScaledWindowWidth() / 2, context.getScaledWindowHeight() / 2);
    }

    private static void drawCustomCrosshair(DrawContext context, int centerX, int centerY) {
        int size = TellyConfig.crosshairSize();
        int gap = TellyConfig.crosshairGap();
        int thickness = Math.max(1, Math.min(3, size / 5));
        int color = TellyConfig.crosshairColor();
        int dark = 0xC9000000;
        // Draw a dark outline first, then the four independently adjustable arms.
        context.fill(centerX - thickness - 1, centerY - gap - size - 1,
                centerX + 1, centerY - gap + 1, dark);
        context.fill(centerX - thickness - 1, centerY + gap,
                centerX + 1, centerY + gap + size + 1, dark);
        context.fill(centerX - gap - size - 1, centerY - thickness - 1,
                centerX - gap + 1, centerY + 1, dark);
        context.fill(centerX + gap, centerY - thickness - 1,
                centerX + gap + size + 1, centerY + 1, dark);
        context.fill(centerX - thickness, centerY - gap - size,
                centerX, centerY - gap, color);
        context.fill(centerX - thickness, centerY + gap,
                centerX, centerY + gap + size, color);
        context.fill(centerX - gap - size, centerY - thickness,
                centerX - gap, centerY, color);
        context.fill(centerX + gap, centerY - thickness,
                centerX + gap + size, centerY, color);
        context.fill(centerX - 1, centerY - 1, centerX + 1, centerY + 1, 0xFFFFFFFF);
    }

    private static void drawSprintStatus(DrawContext context, MinecraftClient client, int x, int y) {
        boolean sprinting = client.player.isSprinting();
        context.fill(x, y, x + 95, y + 16, PANEL);
        text(context, sprinting ? "SPRINT  ON" : "SPRINT  OFF", x + 6, y + 4, sprinting ? 0xFF8EE6B0 : MUTED);
    }

    private static void drawLowDurability(DrawContext context, MinecraftClient client, int x, int y) {
        int lowest = 101;
        for (ItemStack stack : client.player.getArmorItems()) {
            if (stack.isEmpty() || stack.getMaxDamage() <= 0) continue;
            int remaining = Math.max(0, stack.getMaxDamage() - stack.getDamage());
            int percent = (int) (remaining * 100.0f / stack.getMaxDamage());
            lowest = Math.min(lowest, percent);
        }
        if (lowest <= 20) {
            String warning = "LOW ARMOR DURABILITY  " + lowest + "%";
            int width = client.textRenderer.getWidth(warning) + 14;
            context.fill(x, y, x + width, y + 18, PANEL);
            text(context, warning, x + 7, y + 5, 0xFFFF646E);
        }
    }

    private static void text(DrawContext context, String value, int x, int y, int color) {
        context.drawTextWithShadow(MinecraftClient.getInstance().textRenderer, net.minecraft.text.Text.literal(value), x, y, color);
    }

    private static void centered(DrawContext context, String value, int x, int y, int width, int color) {
        int textWidth = MinecraftClient.getInstance().textRenderer.getWidth(value);
        text(context, value, x + (width - textWidth) / 2, y, color);
    }

    private record Metric(String label, String value, int valueColor) {}
}
