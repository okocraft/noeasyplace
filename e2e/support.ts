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

/** The y of the floor blocks (grass) in the flat test world; bots stand at {@link FLOOR_Y} + 1. */
export const FLOOR_Y = -61;

/** A block position or a direction vector of the mineflayer client. */
type Vec = { x: number; y: number; z: number; offset(x: number, y: number, z: number): Vec };

/** A position relative to where the bot joined, so a scenario needs no absolute coordinates. */
export function around(bot: TestBot): (dx: number, y: number, dz: number) => Vec {
  const base = bot.raw.entity.position.floored() as unknown as Vec;
  return (dx, y, dz) => base.offset(dx, y - base.y, dz);
}

type Pos = { x: number; y: number; z: number };

/**
 * A right click on the top face of the block at `at`: it places the held block above it, or, when
 * `at` is an air position, is the easyplace packet the plugin cancels.
 */
export function click(bot: TestBot, at: Pos): void {
  bot.rightClickBlock(at.x, at.y, at.z);
}

/** Looks at the water surface of the block at `at` and uses the held item, as a client does for a lily pad. */
export async function useOnWater(bot: TestBot, at: Pos): Promise<void> {
  await bot.lookAt(at.x + 0.5, at.y + 0.8, at.z + 0.5);
  bot.useHeldItem();
}

/** Counts the blocks of one material at one position. */
export function countAt(env: E2eEnv, material: string, at: Pos): Promise<number> {
  return env.count(material, [at.x, at.y, at.z], [at.x, at.y, at.z]);
}
