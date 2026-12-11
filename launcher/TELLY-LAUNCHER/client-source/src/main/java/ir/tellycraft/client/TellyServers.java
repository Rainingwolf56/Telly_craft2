package ir.tellycraft.client;

import net.minecraft.client.MinecraftClient;
import net.minecraft.client.network.ServerInfo;
import net.minecraft.client.option.ServerList;

/** Keeps the TELLYCRAFT network pinned to the first row of the Multiplayer list. */
public final class TellyServers {
    public static final String NAME = "TellyCraft";
    public static final String ADDRESS = "play.telycraft.ir";

    private TellyServers() {}

    public static void ensurePinned(MinecraftClient client) {
        if (client == null) return;
        ServerList list = new ServerList(client);
        list.loadFile();

        ServerInfo existing = list.get(ADDRESS);
        if (existing != null) list.remove(existing);

        ServerInfo telly = new ServerInfo(NAME, ADDRESS, ServerInfo.ServerType.OTHER);
        list.add(telly, false);
        for (int i = list.size() - 1; i > 0; i--) list.swapEntries(i, i - 1);
        list.saveFile();
    }
}
