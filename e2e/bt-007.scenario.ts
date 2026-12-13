import { scenario } from "@okocraft/paper-e2e";
import { ALICE, EASYPLACE_MESSAGE, FLOOR_Y, around, click, countAt } from "./support.ts";

/** The event another plugin cancels. */
const BREAK_EVENT = "org.bukkit.event.block.BlockBreakEvent";

/** How long the bot gets to see the `/gamemode creative` it needs for an instant break. */
const GAMEMODE_TIMEOUT_MS = 3_000;

/** The block is removed by a console command right after the cancelled break, well inside the 30-tick grace. */
const REMOVED_TIMEOUT_MS = 3_000;

export default scenario({
  id: "BT-007",
  title: "A cancelled break does not open the placement grace",
  bots: [ALICE],
  async run(env, t) {
    const alice = env.bot("Alice");
    const at = around(alice);
    const y = FLOOR_Y + 1;
    const spot = at(1, y, 1);
    await env.setBlock(spot.x, spot.y, spot.z, "minecraft:dirt");
    await env.hold("Alice", "stone", 1);
    env.server.command(`minecraft:gamemode creative ${alice.username}`);
    await env.waitUntil(() => alice.raw.game.gameMode === "creative", GAMEMODE_TIMEOUT_MS);
    await env.helper(`e2ecancel ${BREAK_EVENT}`);
    const mark = env.server.mark();

    await t.step("Alice breaks a block while another plugin cancels every break", async () => {
      await env.act(() => alice.leftClickBlock(spot.x, spot.y, spot.z), {
        until: () => env.server.since(mark).some((line) => line.includes("E2E CANCELLED")),
      });
      t.check({
        key: "break-cancelled",
        title: "The break was cancelled by the other plugin and the dirt stays",
        observed: {
          cancelled: env.server.since(mark).filter((line) => line.includes("E2E CANCELLED")).length,
          dirt: await countAt(env, "dirt", spot),
        },
        expect: {
          "a break was cancelled": env.server
            .since(mark)
            .some((line) => line.includes("E2E CANCELLED")),
          "the dirt stays": (await countAt(env, "dirt", spot)) === 1,
        },
      });
    });

    await t.step(
      "the block is removed by a command and Alice sends an easyplace click there",
      async () => {
        await env.setBlock(spot.x, spot.y, spot.z, "minecraft:air");
        await env.waitUntil(
          async () => (await countAt(env, "dirt", spot)) === 0,
          REMOVED_TIMEOUT_MS,
        );
        await env.act(() => click(alice, spot), { until: () => alice.messages.length > 0 });
        t.check({
          key: "no-grace",
          title:
            "The click gets the message and places nothing: the cancelled break opened no grace",
          observed: {
            messages: alice.received().messages,
            stone: await countAt(env, "stone", spot),
          },
          expect: {
            "one message":
              alice.received().messages.length === 1 &&
              alice.received().messages[0] === EASYPLACE_MESSAGE,
            "nothing was placed": (await countAt(env, "stone", spot)) === 0,
          },
        });
      },
    );
  },
});
