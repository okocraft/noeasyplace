import type { E2eEnv, TestBot } from "@okocraft/paper-e2e";

/** The plugin's answer to an easyplace click, exactly as it sends it. */
export const EASYPLACE_MESSAGE = "easyplacemodeでのブロック設置は利用できません。";

/** The server answers a placement click within a tick; a "nothing placed" check reads after this window. */
export const PLACE_WINDOW_MS = 1_000;

/** The window of every "no message" check: the message would arrive within a tick of the click. */
export const NO_MESSAGE_WINDOW = {
  ms: PLACE_WINDOW_MS,
  reason: "the message would arrive within a tick of the click",
};

/** How long the bot waits for a `give` to show up in its inventory. */
const GIVE_TIMEOUT_MS = 3_000;

/** The y of the floor blocks (grass) in the flat test world; bots stand at {@link FLOOR_Y} + 1. */
export const FLOOR_Y = -61;

/** A block position or a direction vector of the mineflayer client. */
type Vec = { x: number; y: number; z: number; offset(x: number, y: number, z: number): Vec };

/**
 * A position relative to where the bot joined. Placements after `env.teleport` are refused by the
 * server in this harness, so every scenario builds around the join position instead.
 */
export function around(bot: TestBot): (dx: number, y: number, dz: number) => Vec {
  const base = bot.raw.entity.position.floored() as unknown as Vec;
  return (dx, y, dz) => base.offset(dx, y - base.y, dz);
}

type Placer = {
  blockAt(p: Vec): unknown;
  equip(item: unknown, slot: string): Promise<void>;
  inventory: { items(): { name: string; count: number }[] };
  lookAt(p: Vec, force: boolean): Promise<void>;
  activateItem(): void;
};

function placer(bot: TestBot): Placer {
  return bot.raw as unknown as Placer;
}

/** Gives the bot exactly `count` of an item, in the main hand. */
export async function hold(env: E2eEnv, bot: TestBot, item: string, count: number): Promise<void> {
  env.server.command(`clear ${bot.username}`);
  env.server.command(`give ${bot.username} minecraft:${item} ${count}`);
  const p = placer(bot);
  const arrived = await env.waitUntil(
    () =>
      p.inventory.items().length === 1 &&
      p.inventory.items()[0]?.name === item &&
      p.inventory.items()[0]?.count === count,
    GIVE_TIMEOUT_MS,
  );
  if (!arrived) {
    throw new Error(`the ${item} did not arrive in the inventory of ${bot.username}`);
  }
  await p.equip(p.inventory.items()[0], "hand");
}

export function heldCount(bot: TestBot): number {
  return placer(bot).inventory.items()[0]?.count ?? 0;
}

/** Right-clicks the top face of the block at `at`, as a client does to place a block above it. */
export async function clickTop(bot: TestBot, at: Vec): Promise<void> {
  const p = placer(bot);
  const up = at.offset(0, 1, 0);
  const face = { x: up.x - at.x, y: up.y - at.y, z: up.z - at.z } as Vec;
  const raw = bot.raw as unknown as Record<
    string,
    (ref: unknown, face: Vec, o: object) => Promise<void>
  >;
  const place = raw["_genericPlace"];
  if (place === undefined) {
    throw new Error("mineflayer no longer has the generic placement used to send the click");
  }
  await place(p.blockAt(at), face, { swingArm: "right" });
}

/**
 * An easyplace click: the click targets the (air) position where the block should appear, so the
 * placed block and the block it was placed against are the same.
 */
export async function easyPlace(bot: TestBot, at: Vec): Promise<void> {
  await clickTop(bot, at);
}

/** Looks at the water surface of the block at `at` and uses the held item, as a client does for a lily pad. */
export async function useOnWater(bot: TestBot, at: Vec): Promise<void> {
  const p = placer(bot);
  await p.lookAt(at.offset(0.5, 0.8, 0.5), true);
  p.activateItem();
}

/** Counts the blocks of one material at one position. */
export function countAt(env: E2eEnv, material: string, at: Vec): Promise<number> {
  return env.count(material, [at.x, at.y, at.z], [at.x, at.y, at.z]);
}

type Raw = { write(name: string, data: object): void };

function client(bot: TestBot): Raw {
  const raw = bot.raw as unknown as Record<string, Raw>;
  const c = raw["_client"];
  if (c === undefined) {
    throw new Error("the bot has no protocol client");
  }
  return c;
}

let sequence = 1000;

/** Sends the packet of a creative-mode break (instant) of the block at `at`. */
export function sendBreak(bot: TestBot, at: Vec): void {
  client(bot).write("block_dig", { status: 0, location: at, face: 1, sequence: ++sequence });
}

/** Sends an easyplace click on the position `at` without waiting (no look, no round trip). */
export function sendEasyPlace(bot: TestBot, at: Vec): void {
  client(bot).write("block_place", {
    location: at,
    direction: 1,
    hand: 0,
    cursorX: 0.5,
    cursorY: 1,
    cursorZ: 0.5,
    insideBlock: false,
    sequence: ++sequence,
    worldBorderHit: false,
  });
}

/** How long the server gets to process the position answer below. */
const POSITION_ANSWER_MS = 500;

/**
 * Answers the server's pending teleport with the bot's own position. The harness drops the bot's
 * movement packets after the first teleport, and the server ignores block placements while it waits
 * for that answer, so without this a placement is refused silently and looks like a plugin cancel.
 * The original `write` is taken from the prototype because the harness replaced the instance's.
 */
export async function ready(env: E2eEnv, bot: TestBot): Promise<void> {
  const raw = bot.raw as unknown as Record<string, object>;
  const c = raw["_client"] as { write: unknown } | undefined;
  if (c === undefined) {
    throw new Error("the bot has no protocol client");
  }
  const original = Object.getPrototypeOf(c).write as (
    this: unknown,
    name: string,
    data: object,
  ) => void;
  const { x, y, z } = bot.raw.entity.position;
  original.call(c, "position_look", {
    x,
    y,
    z,
    yaw: 0,
    pitch: 0,
    flags: { onGround: true, hasHorizontalCollision: undefined },
  });
  await env.act(() => undefined, { timeoutMs: POSITION_ANSWER_MS });
}
