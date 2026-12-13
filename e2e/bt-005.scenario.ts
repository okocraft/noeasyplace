import { scenario } from "@okocraft/paper-e2e";
import {
  EASYPLACE_MESSAGE,
  FLOOR_Y,
  PLACE_WINDOW_MS,
  around,
  countAt,
  hold,
  ready,
  sendBreak,
  sendEasyPlace,
} from "./support.ts";

/** The plugin's grace after a break is 30 ms; this is far longer, so a click after it is out of the grace. */
const GRACE_EXPIRED_MS = 1_500;

/** How long the bot gets to see the `/gamemode creative` it needs for an instant break. */
const GAMEMODE_TIMEOUT_MS = 3_000;

export default scenario({
  id: "BT-005",
  title: "A placement right after the player broke that block is allowed",
  bots: ["Alice"],
  async run(env, t) {
    const alice = env.bot("Alice");
    await ready(env, alice);
    const at = around(alice);
    const y = FLOOR_Y + 1;
    const same = at(1, y, 1);
    const broken = at(-1, y, 1);
    const elsewhere = at(2, y, 0);
    const late = at(-2, y, 0);
    for (const p of [same, broken, late]) {
      await env.setBlock(p.x, p.y, p.z, "minecraft:dirt");
    }
    await hold(env, alice, "stone", 1);
    env.server.command(`gamemode creative ${alice.username}`);
    await env.waitUntil(() => alice.raw.game.gameMode === "creative", GAMEMODE_TIMEOUT_MS);

    await t.step("Alice sends an easyplace click on untouched air (control)", async () => {
      await env.act(() => sendEasyPlace(alice, at(0, y, -1)), {
        until: () => alice.messages.length > 0,
      });
      t.check({
        key: "control",
        title:
          "An easyplace click on a block the player did not break is answered with the message",
        observed: { messages: alice.received().messages },
        expect: { "the message arrived": alice.received().messages[0] === EASYPLACE_MESSAGE },
      });
    });

    await t.step(
      "Alice breaks a block and clicks on the same position in the same packet batch",
      async () => {
        await env.act(() => {
          sendBreak(alice, same);
          sendEasyPlace(alice, same);
        });
        t.check({
          key: "same-spot",
          title: "The block that was just broken is replaced by the stone",
          observed: {
            stone: await countAt(env, "stone", same),
            dirt: await countAt(env, "dirt", same),
          },
          expect: {
            "the stone is there": (await countAt(env, "stone", same)) === 1,
            "the dirt is gone": (await countAt(env, "dirt", same)) === 0,
          },
        });
        await t.checkAbsent({
          key: "same-spot-no-message",
          title: "Placing on the just-broken position sends no message",
          control: "control",
          window: {
            ms: PLACE_WINDOW_MS,
            reason: "the message would arrive within a tick of the click",
          },
          observe: () => ({ messages: alice.received().messages }),
          expect: ({ messages }) => ({ "no message": messages.length === 0 }),
        });
      },
    );

    await t.step("Alice breaks one block and clicks on another position", async () => {
      await env.act(
        () => {
          sendBreak(alice, broken);
          sendEasyPlace(alice, elsewhere);
        },
        { until: () => alice.messages.length > 0 },
      );
      const seen = alice.received();
      t.check({
        key: "other-spot",
        title:
          "A click on a position other than the broken one gets the message and places nothing",
        observed: {
          messages: seen.messages,
          brokenDirt: await countAt(env, "dirt", broken),
          stone: await countAt(env, "stone", elsewhere),
        },
        expect: {
          "one message": seen.messages.length === 1 && seen.messages[0] === EASYPLACE_MESSAGE,
          "the block was broken": (await countAt(env, "dirt", broken)) === 0,
          "nothing was placed at the other position":
            (await countAt(env, "stone", elsewhere)) === 0,
        },
      });
    });

    await t.step("Alice breaks a block and clicks on it much later", async () => {
      await env.act(() => sendBreak(alice, late));
      await t.pause(GRACE_EXPIRED_MS, "the 30 ms grace after the break has to be over");
      await env.act(() => sendEasyPlace(alice, late), { until: () => alice.messages.length > 0 });
      const seen = alice.received();
      t.check({
        key: "expired",
        title: "A click long after the break gets the message and places nothing",
        observed: {
          messages: seen.messages,
          dirt: await countAt(env, "dirt", late),
          stone: await countAt(env, "stone", late),
        },
        expect: {
          "one message": seen.messages.length === 1 && seen.messages[0] === EASYPLACE_MESSAGE,
          "the block was broken": (await countAt(env, "dirt", late)) === 0,
          "nothing was placed": (await countAt(env, "stone", late)) === 0,
        },
      });
    });
  },
});
