package net.okocraft.noeasyplace;

import org.bukkit.Fluid;
import org.bukkit.Material;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;
import org.bukkit.event.player.PlayerQuitEvent;
import org.jetbrains.annotations.NotNull;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

class PlayerListener implements Listener {

    // The break and the placement packets of one client action arrive within a tick or two of each
    // other; this only tolerates that. It is wall-clock time on purpose: the server tick counter is
    // per region on Folia and cannot be read outside a ticking region.
    private static final long BREAK_GRACE_NANOS = TimeUnit.MILLISECONDS.toNanos(30L);

    private final Map<UUID, BreakHistory> broken = new ConcurrentHashMap<>();

    @EventHandler
    private void onPlayerQuit(PlayerQuitEvent event) {
        broken.remove(event.getPlayer().getUniqueId());
    }

    // MONITOR: record only breaks that really happened, whatever priority another plugin cancels at.
    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    private void onBlockBreak(@NotNull BlockBreakEvent event) {
        broken.put(
                event.getPlayer().getUniqueId(),
                new BreakHistory(System.nanoTime(), event.getBlock().getLocation())
        );
    }

    @EventHandler(ignoreCancelled = true)
    private void onBlockPlace(@NotNull BlockPlaceEvent event) {
        // BE cannot use easyplacemode
        if (event.getPlayer().getUniqueId().getMostSignificantBits() == 0L) {
            return;
        }

        // player may use easyplacemode when block and against-block are same
        if (!event.getBlock().equals(event.getBlockAgainst())) {
            return;
        }

        if (!event.getBlockReplacedState().getType().isAir()) {
            return;
        }

        switch (event.getBlock().getType()) {
            case POWDER_SNOW -> {
                return;
            }
            case LILY_PAD -> {
                Block downBlock = event.getBlock().getRelative(BlockFace.DOWN);
                if (isWaterSource(downBlock) || isIce(downBlock)) {
                    return;
                }
            }
            case FROGSPAWN -> {
                if (isWaterSource(event.getBlock().getRelative(BlockFace.DOWN))) {
                    return;
                }
            }
        }

        BreakHistory bh = broken.get(event.getPlayer().getUniqueId());
        if (bh != null && bh.checkLocation(event.getBlock().getLocation()) && System.nanoTime() - bh.nanoTime < BREAK_GRACE_NANOS) {
            return;
        }

        event.setCancelled(true);
        event.getPlayer().sendMessage(Messages.EASYPLACE_UNAVAILABLE);
    }

    // Vanilla LilyPadBlock / FrogspawnBlock#mayPlaceOn: the fluid below must be a water source;
    // the lily pad also accepts ice and frosted ice. The fluid above is the (air) block being placed.
    private static boolean isWaterSource(@NotNull Block support) {
        return support.getWorld().getFluidData(support.getLocation()).getFluidType() == Fluid.WATER;
    }

    private static boolean isIce(@NotNull Block support) {
        return support.getType() == Material.ICE || support.getType() == Material.FROSTED_ICE;
    }
}
