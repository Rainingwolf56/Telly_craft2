package ir.tellycraft.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.entity.Entity;
import net.minecraft.entity.LivingEntity;
import net.minecraft.util.Util;
import org.lwjgl.glfw.GLFW;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.UUID;

/** Client-side PvP and movement telemetry. Values are local estimates, not server-confirmed results. */
public final class TellyStats {
    private static final Deque<Long> LEFT_CLICKS = new ArrayDeque<>();
    private static final Deque<Long> RIGHT_CLICKS = new ArrayDeque<>();
    private static boolean wasLeftDown;
    private static boolean wasRightDown;
    private static boolean wasBackDown;
    private static boolean wasForwardDown;
    private static boolean wasSprinting;
    private static UUID lastTarget;
    private static long lastAttackAt;
    private static long comboResetAt;
    private static int combo;
    private static int attacks;
    private static int deaths;
    private static int wTaps;
    private static int sTaps;
    private static int jumps;
    private static int airTicks;
    private static int longestAirTicks;
    private static double distanceTravelled;
    private static long sprintStartedAt;
    private static long sprintTotalMs;
    private static boolean wasOnGround = true;
    private static float speedBps;
    private static double lastX;
    private static double lastZ;
    private static boolean hasLastPosition;
    private static long sessionStartedAt;
    private static String lastWorldKey = "";
    private static float previousPlayerHealth = -1;
    private static float lastTargetHealth = -1;
    private static UUID watchedTarget;
    private static float lastDamage;
    private static long lastDamageAt;

    private TellyStats() {}

    public static void tick(MinecraftClient client) {
        if (client.getWindow() == null) return;
        long window = client.getWindow().getHandle();
        boolean leftDown = GLFW.glfwGetMouseButton(window, GLFW.GLFW_MOUSE_BUTTON_1) == GLFW.GLFW_PRESS;
        boolean rightDown = GLFW.glfwGetMouseButton(window, GLFW.GLFW_MOUSE_BUTTON_2) == GLFW.GLFW_PRESS;
        long now = Util.getMeasuringTimeMs();

        if (leftDown && !wasLeftDown) LEFT_CLICKS.addLast(now);
        if (rightDown && !wasRightDown) RIGHT_CLICKS.addLast(now);
        wasLeftDown = leftDown;
        wasRightDown = rightDown;
        prune(LEFT_CLICKS, now);
        prune(RIGHT_CLICKS, now);

        if (combo > 0 && now > comboResetAt) {
            combo = 0;
            lastTarget = null;
        }

        if (client.player == null || client.world == null) {
            hasLastPosition = false;
            previousPlayerHealth = -1;
            lastWorldKey = "";
            sessionStartedAt = 0;
            wasBackDown = false;
            wasForwardDown = false;
            wasSprinting = false;
            speedBps = 0;
            wasOnGround = true;
            airTicks = 0;
            sprintStartedAt = 0;
            return;
        }

        String worldKey = client.world.getRegistryKey().getValue().toString();
        if (!worldKey.equals(lastWorldKey)) {
            lastWorldKey = worldKey;
            sessionStartedAt = now;
            hasLastPosition = false;
            watchedTarget = null;
            lastTargetHealth = -1;
            attacks = 0;
            deaths = 0;
            wTaps = 0;
            sTaps = 0;
            jumps = 0;
            airTicks = 0;
            longestAirTicks = 0;
            distanceTravelled = 0;
            sprintTotalMs = 0;
            sprintStartedAt = 0;
            wasOnGround = true;
            combo = 0;
            lastTarget = null;
        }
        if (sessionStartedAt == 0) sessionStartedAt = now;

        double px = client.player.getX();
        double pz = client.player.getZ();
        if (hasLastPosition) {
            double dx = px - lastX;
            double dz = pz - lastZ;
            double moved = Math.sqrt(dx * dx + dz * dz);
            float instant = (float) (moved * 20.0);
            speedBps = speedBps * 0.72f + instant * 0.28f;
            if (moved < 3.0) distanceTravelled += moved;
        }
        lastX = px;
        lastZ = pz;
        hasLastPosition = true;

        boolean backDown = client.options.backKey.isPressed();
        if (backDown && !wasBackDown) sTaps++;
        wasBackDown = backDown;

        boolean forwardDown = client.options.forwardKey.isPressed();
        boolean sprinting = client.player.isSprinting();
        if (wasForwardDown && !forwardDown && (sprinting || wasSprinting)) wTaps++;
        wasForwardDown = forwardDown;
        wasSprinting = sprinting;

        boolean onGround = client.player.isOnGround();
        if (wasOnGround && !onGround) jumps++;
        if (!onGround) {
            airTicks++;
            longestAirTicks = Math.max(longestAirTicks, airTicks);
        } else {
            airTicks = 0;
        }
        wasOnGround = onGround;
        if (sprinting && sprintStartedAt == 0) sprintStartedAt = now;
        if (!sprinting && sprintStartedAt != 0) {
            sprintTotalMs += Math.max(0, now - sprintStartedAt);
            sprintStartedAt = 0;
        }

        float health = client.player.getHealth();
        if (previousPlayerHealth > 0 && health <= 0) deaths++;
        previousPlayerHealth = health;

        if (client.crosshairTarget instanceof net.minecraft.util.hit.EntityHitResult hit
                && hit.getEntity() instanceof LivingEntity living) {
            UUID id = living.getUuid();
            float currentHealth = Math.max(0, living.getHealth());
            if (!id.equals(watchedTarget)) {
                watchedTarget = id;
                lastTargetHealth = currentHealth;
            } else if (lastTargetHealth >= 0 && currentHealth < lastTargetHealth) {
                lastDamage = lastTargetHealth - currentHealth;
                lastDamageAt = now;
                if (lastTargetHealth > 0 && currentHealth <= 0) attacks = Math.max(attacks, 0);
                lastTargetHealth = currentHealth;
            }
        } else {
            watchedTarget = null;
            lastTargetHealth = -1;
        }
    }

    private static void prune(Deque<Long> clicks, long now) {
        while (!clicks.isEmpty() && now - clicks.peekFirst() > 1000L) clicks.removeFirst();
    }

    public static void registerAttack(Entity target) {
        if (target == null) return;
        long now = Util.getMeasuringTimeMs();
        UUID targetId = target.getUuid();
        attacks++;
        if (targetId.equals(lastTarget) && now - lastAttackAt <= 1200L) {
            combo = Math.min(combo + 1, 999);
        } else {
            combo = 1;
        }
        lastTarget = targetId;
        lastAttackAt = now;
        comboResetAt = now + 1300L;
    }

    public static int leftCps() { return LEFT_CLICKS.size(); }
    public static int rightCps() { return RIGHT_CLICKS.size(); }
    public static int combo() { return combo; }
    public static int attacks() { return attacks; }
    public static int deaths() { return deaths; }
    public static int wTaps() { return wTaps; }
    public static int sTaps() { return sTaps; }
    public static int jumps() { return jumps; }
    public static int airTicks() { return airTicks; }
    public static double distanceTravelled() { return distanceTravelled; }
    public static long sprintSeconds() {
        long total = sprintTotalMs;
        if (sprintStartedAt != 0) total += Math.max(0, Util.getMeasuringTimeMs() - sprintStartedAt);
        return total / 1000L;
    }
    public static long comboRemainingMs() { return Math.max(0, comboResetAt - Util.getMeasuringTimeMs()); }
    public static float speedBps() { return speedBps; }
    public static long sessionSeconds() { return sessionStartedAt == 0 ? 0 : (Util.getMeasuringTimeMs() - sessionStartedAt) / 1000L; }
    public static float lastDamage() { return lastDamage; }
    public static long damageAgeMs() { return lastDamageAt == 0 ? Long.MAX_VALUE : Util.getMeasuringTimeMs() - lastDamageAt; }
    public static boolean leftDown() { return wasLeftDown; }
    public static boolean rightDown() { return wasRightDown; }
}
