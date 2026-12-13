import { scenario } from "@okocraft/paper-e2e";
import {
  ALICE,
  EASYPLACE_MESSAGE,
  FLOOR_Y,
  PLACE_WINDOW_MS,
  around,
  click,
  countAt,
  useOnWater,
} from "./support.ts";

// The vanilla rule: a lily pad needs a water source (also a waterlogged block, kelp, seagrass) or
// ice / frosted ice below it, frogspawn a water source below it. Each step builds one support
// block in the water row next to the bot and uses the item on it.
export default scenario({
  id: "BT-004",
  title: "Lily pad and frogspawn on every valid support are not cancelled",
  bots: [ALICE],
  async run(env, t) {
    const alice = env.bot("Alice");
    const at = around(alice);
    const y = FLOOR_Y + 1;

    await env.hold("Alice", "stone", 1);
    await env.act(() => click(alice, at(0, y, -1)), { until: () => alice.messages.length > 0 });
    t.check({
      key: "control",
      title: "The message channel works: an easyplace click is answered with the message",
      observed: { messages: alice.received().messages },
      expect: { "the message arrived": alice.received().messages[0] === EASYPLACE_MESSAGE },
    });

    await t.step("Alice uses lily_pad on water (lily-water)", async () => {
      const base = at(-2, FLOOR_Y, 1);
      const above = at(-2, y, 1);
      await env.setBlock(base.x, base.y, base.z, "minecraft:water");
      await env.hold("Alice", "lily_pad", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "lily_pad", above);
      t.check({
        key: "lily-water",
        title: "A lily_pad used on water is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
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

    await t.step("Alice uses lily_pad on ice (lily-ice)", async () => {
      const base = at(-1, FLOOR_Y, 1);
      const above = at(-1, y, 1);
      await env.setBlock(base.x, base.y, base.z, "minecraft:ice");
      await env.hold("Alice", "lily_pad", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "lily_pad", above);
      t.check({
        key: "lily-ice",
        title: "A lily_pad used on ice is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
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

    await t.step("Alice uses lily_pad on frosted ice (lily-frosted-ice)", async () => {
      const base = at(0, FLOOR_Y, 1);
      const above = at(0, y, 1);
      await env.setBlock(base.x, base.y, base.z, "minecraft:frosted_ice");
      await env.hold("Alice", "lily_pad", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "lily_pad", above);
      t.check({
        key: "lily-frosted-ice",
        title: "A lily_pad used on frosted ice is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "lily-frosted-ice-no-message",
        title: "Placing lily_pad on frosted ice sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses lily_pad on a waterlogged slab (lily-waterlogged)", async () => {
      const base = at(1, FLOOR_Y, 1);
      const above = at(1, y, 1);
      await env.setBlock(base.x, base.y, base.z, "minecraft:oak_slab[type=top,waterlogged=true]");
      await env.hold("Alice", "lily_pad", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "lily_pad", above);
      t.check({
        key: "lily-waterlogged",
        title: "A lily_pad used on a waterlogged slab is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "lily-waterlogged-no-message",
        title: "Placing lily_pad on a waterlogged slab sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses frogspawn on water (frogspawn-water)", async () => {
      const base = at(2, FLOOR_Y, 1);
      const above = at(2, y, 1);
      await env.setBlock(base.x, base.y, base.z, "minecraft:water");
      await env.hold("Alice", "frogspawn", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "frogspawn", above);
      t.check({
        key: "frogspawn-water",
        title: "A frogspawn used on water is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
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

    await t.step("Alice uses frogspawn on a waterlogged slab (frogspawn-waterlogged)", async () => {
      const base = at(-2, FLOOR_Y, 2);
      const above = at(-2, y, 2);
      await env.setBlock(base.x, base.y, base.z, "minecraft:oak_slab[type=top,waterlogged=true]");
      await env.hold("Alice", "frogspawn", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "frogspawn", above);
      t.check({
        key: "frogspawn-waterlogged",
        title: "A frogspawn used on a waterlogged slab is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "frogspawn-waterlogged-no-message",
        title: "Placing frogspawn on a waterlogged slab sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses frogspawn on kelp (frogspawn-kelp)", async () => {
      const base = at(-1, FLOOR_Y, 2);
      const above = at(-1, y, 2);
      await env.setBlock(base.x, base.y, base.z, "minecraft:kelp");
      await env.hold("Alice", "frogspawn", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "frogspawn", above);
      t.check({
        key: "frogspawn-kelp",
        title: "A frogspawn used on kelp is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "frogspawn-kelp-no-message",
        title: "Placing frogspawn on kelp sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses frogspawn on seagrass (frogspawn-seagrass)", async () => {
      const base = at(0, FLOOR_Y, 2);
      const above = at(0, y, 2);
      await env.setBlock(base.x, base.y, base.z, "minecraft:seagrass");
      await env.hold("Alice", "frogspawn", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "frogspawn", above);
      t.check({
        key: "frogspawn-seagrass",
        title: "A frogspawn used on seagrass is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "frogspawn-seagrass-no-message",
        title: "Placing frogspawn on seagrass sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses lily_pad on kelp (lily-kelp)", async () => {
      const base = at(1, FLOOR_Y, 2);
      const above = at(1, y, 2);
      await env.setBlock(base.x, base.y, base.z, "minecraft:kelp");
      await env.hold("Alice", "lily_pad", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "lily_pad", above);
      t.check({
        key: "lily-kelp",
        title: "A lily_pad used on kelp is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "lily-kelp-no-message",
        title: "Placing lily_pad on kelp sends no message",
        control: "control",
        window: {
          ms: PLACE_WINDOW_MS,
          reason: "the message would arrive within a tick of the click",
        },
        observe: () => ({ messages: alice.received().messages }),
        expect: ({ messages }) => ({ "no message": messages.length === 0 }),
      });
    });

    await t.step("Alice uses lily_pad on seagrass (lily-seagrass)", async () => {
      const base = at(2, FLOOR_Y, 2);
      const above = at(2, y, 2);
      await env.setBlock(base.x, base.y, base.z, "minecraft:seagrass");
      await env.hold("Alice", "lily_pad", 1);
      await env.act(() => useOnWater(alice, base));
      const placed = await countAt(env, "lily_pad", above);
      t.check({
        key: "lily-seagrass",
        title: "A lily_pad used on seagrass is placed on the surface",
        observed: { placed },
        expect: { "the item is on the surface": placed === 1 },
      });
      await t.checkAbsent({
        key: "lily-seagrass-no-message",
        title: "Placing lily_pad on seagrass sends no message",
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
