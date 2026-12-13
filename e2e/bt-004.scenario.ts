import { scenario } from "@okocraft/paper-e2e";
import {
  EASYPLACE_MESSAGE,
  FLOOR_Y,
  PLACE_WINDOW_MS,
  around,
  countAt,
  easyPlace,
  hold,
  ready,
  useOnWater,
} from "./support.ts";

export default scenario({
  id: "BT-004",
  title: "Lily pad and frogspawn on a valid support are not cancelled",
  bots: ["Alice"],
  async run(env, t) {
    const alice = env.bot("Alice");
    await ready(env, alice);
    const at = around(alice);
    const y = FLOOR_Y + 1;

    await hold(env, alice, "stone", 1);
    await env.act(() => easyPlace(alice, at(0, y, -1)), { until: () => alice.messages.length > 0 });
    t.check({
      key: "control",
      title: "The message channel works: an easyplace click is answered with the message",
      observed: { messages: alice.received().messages },
      expect: { "the message arrived": alice.received().messages[0] === EASYPLACE_MESSAGE },
    });

    await t.step("Alice uses lily_pad on water", async () => {
      const support = at(-2, FLOOR_Y, 1);
      const above = at(-2, y, 1);
      await env.setBlock(support.x, support.y, support.z, "minecraft:water");
      await hold(env, alice, "lily_pad", 1);
      await env.act(() => useOnWater(alice, support));
      t.check({
        key: "lily-water",
        title: "A lily_pad used on water is placed on the surface",
        observed: { placed: await countAt(env, "lily_pad", above) },
        expect: { "the item is on the surface": (await countAt(env, "lily_pad", above)) === 1 },
      });
      await t.checkAbsent({
        key: "lily-water-no-message",
        title: "Placing lily_pad on water sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses lily_pad on ice", async () => {
      const support = at(-1, FLOOR_Y, 1);
      const above = at(-1, y, 1);
      await env.setBlock(support.x, support.y, support.z, "minecraft:ice");
      await hold(env, alice, "lily_pad", 1);
      await env.act(() => useOnWater(alice, support));
      t.check({
        key: "lily-ice",
        title: "A lily_pad used on ice is placed on the surface",
        observed: { placed: await countAt(env, "lily_pad", above) },
        expect: { "the item is on the surface": (await countAt(env, "lily_pad", above)) === 1 },
      });
      await t.checkAbsent({
        key: "lily-ice-no-message",
        title: "Placing lily_pad on ice sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses lily_pad on waterlogged slab", async () => {
      const support = at(1, FLOOR_Y, 1);
      const above = at(1, y, 1);
      await env.setBlock(
        support.x,
        support.y,
        support.z,
        "minecraft:oak_slab[type=top,waterlogged=true]",
      );
      await hold(env, alice, "lily_pad", 1);
      await env.act(() => useOnWater(alice, support));
      t.check({
        key: "lily-waterlogged",
        title: "A lily_pad used on waterlogged slab is placed on the surface",
        observed: { placed: await countAt(env, "lily_pad", above) },
        expect: { "the item is on the surface": (await countAt(env, "lily_pad", above)) === 1 },
      });
      await t.checkAbsent({
        key: "lily-waterlogged-no-message",
        title: "Placing lily_pad on waterlogged slab sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses frogspawn on water", async () => {
      const support = at(2, FLOOR_Y, 1);
      const above = at(2, y, 1);
      await env.setBlock(support.x, support.y, support.z, "minecraft:water");
      await hold(env, alice, "frogspawn", 1);
      await env.act(() => useOnWater(alice, support));
      t.check({
        key: "frogspawn-water",
        title: "A frogspawn used on water is placed on the surface",
        observed: { placed: await countAt(env, "frogspawn", above) },
        expect: { "the item is on the surface": (await countAt(env, "frogspawn", above)) === 1 },
      });
      await t.checkAbsent({
        key: "frogspawn-water-no-message",
        title: "Placing frogspawn on water sends no message",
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
