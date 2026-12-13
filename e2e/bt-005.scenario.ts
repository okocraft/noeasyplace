import { scenario } from "@okocraft/paper-e2e";
import {
  ALICE,
  EASYPLACE_MESSAGE,
  FLOOR_Y,
  PLACE_WINDOW_MS,
  around,
  click,
  countAt,
} from "./support.ts";

/** The grace after a break is 30 ticks (1.5 s at 20 TPS); a click this long after is well outside it (60 ticks). */
const GRACE_EXPIRED_MS = 3_000;

/** A click this long after the break (10 ticks) is inside the grace; a wall-clock window of 30 ms would have expired. */
const WITHIN_GRACE_MS = 500;

/** How long the bot gets to see the `/gamemode creative` it needs for an instant break. */
const GAMEMODE_TIMEOUT_MS = 3_000;

export default scenario({
  id: "BT-005",
  title: "A placement right after the player broke that block is allowed",
  bots: [ALICE],
  async run(env, t) {
    const alice = env.bot("Alice");
    const at = around(alice);
    const y = FLOOR_Y + 1;
    const same = at(1, y, 1);
    const broken = at(-1, y, 1);
    const elsewhere = at(2, y, 0);
    const late = at(-2, y, 0);
    const delayed = at(2, y, 1);
    for (const p of [same, broken, late, delayed]) {
      await env.setBlock(p.x, p.y, p.z, "minecraft:dirt");
    }
    await env.hold("Alice", "stone", 1);
    env.server.command(`minecraft:gamemode creative ${alice.username}`);
    await env.waitUntil(() => alice.raw.game.gameMode === "creative", GAMEMODE_TIMEOUT_MS);

    await t.step("Alice sends an easyplace click on untouched air (control)", async () => {
      await env.act(() => click(alice, at(0, y, -1)), {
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
          alice.leftClickBlock(same.x, same.y, same.z);
          click(alice, same);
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
          alice.leftClickBlock(broken.x, broken.y, broken.z);
          click(alice, elsewhere);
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

    await t.step("Alice breaks a block and clicks on it a few ticks later", async () => {
      await env.act(() => alice.leftClickBlock(delayed.x, delayed.y, delayed.z));
      await t.pause(
        WITHIN_GRACE_MS,
        "the click has to come several ticks after the break, inside the 30-tick grace",
      );
      await env.act(() => click(alice, delayed));
      t.check({
        key: "delayed",
        title: "A click some ticks after the break replaces the broken block with the stone",
        observed: {
          stone: await countAt(env, "stone", delayed),
          dirt: await countAt(env, "dirt", delayed),
        },
        expect: {
          "the stone is there": (await countAt(env, "stone", delayed)) === 1,
          "the dirt is gone": (await countAt(env, "dirt", delayed)) === 0,
        },
      });
      await t.checkAbsent({
        key: "delayed-no-message",
        title: "Placing on the position broken some ticks ago sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice breaks a block and clicks on it much later", async () => {
      await env.act(() => alice.leftClickBlock(late.x, late.y, late.z));
      await t.pause(GRACE_EXPIRED_MS, "the 30-tick grace after the break has to be over");
      await env.act(() => click(alice, late), { until: () => alice.messages.length > 0 });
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
