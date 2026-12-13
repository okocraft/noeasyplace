import { scenario } from "@okocraft/paper-e2e";
import {
  EASYPLACE_MESSAGE,
  FLOOR_Y,
  PLACE_WINDOW_MS,
  around,
  clickTop,
  countAt,
  easyPlace,
  hold,
  ready,
} from "./support.ts";

export default scenario({
  id: "BT-002",
  title: "Placing into a replaceable block or onto a slab is not cancelled",
  bots: ["Alice"],
  async run(env, t) {
    const alice = env.bot("Alice");
    await ready(env, alice);
    const at = around(alice);
    const y = FLOOR_Y + 1;
    const grass = at(1, y, 0);
    const slab = at(-1, y, 0);
    await env.setBlock(grass.x, grass.y, grass.z, "minecraft:short_grass");
    await env.setBlock(slab.x, slab.y, slab.z, "minecraft:oak_slab[type=bottom]");
    await hold(env, alice, "stone", 3);

    await t.step("Alice sends an easyplace click on air (control)", async () => {
      await env.act(() => easyPlace(alice, at(0, y, -1)), {
        until: () => alice.messages.length > 0,
      });
      t.check({
        key: "control",
        title: "The message channel works: an easyplace click is answered with the message",
        observed: { messages: alice.received().messages },
        expect: { "the message arrived": alice.received().messages[0] === EASYPLACE_MESSAGE },
      });
    });

    await t.step("Alice places a stone by clicking short grass", async () => {
      await env.act(() => clickTop(alice, grass));
      t.check({
        key: "grass",
        title: "Clicking short grass replaces it with the stone",
        observed: {
          stone: await countAt(env, "stone", grass),
          grass: await countAt(env, "short_grass", grass),
        },
        expect: {
          "the stone is there": (await countAt(env, "stone", grass)) === 1,
          "the grass is gone": (await countAt(env, "short_grass", grass)) === 0,
        },
      });
      await t.checkAbsent({
        key: "grass-no-message",
        title: "Placing into short grass sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice stacks a slab on a bottom slab", async () => {
      await hold(env, alice, "oak_slab", 2);
      await env.act(() => clickTop(alice, slab));
      const state = alice.raw.blockAt(slab as never) as unknown as {
        getProperties(): Record<string, unknown>;
      } | null;
      t.check({
        key: "slab",
        title: "Clicking the top of a bottom slab with a slab makes a double slab",
        observed: { type: state?.getProperties()["type"] },
        expect: { "the slab is double": state?.getProperties()["type"] === "double" },
      });
      await t.checkAbsent({
        key: "slab-no-message",
        title: "Stacking a slab sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });
  },
});
