# Game Test Guidelines

## Scope

These tests provide the in-game coverage needed before releasing NoEasyPlace. A PASS means that the plugin's user-visible behavior works on the current Paper runtime:

- A block placement whose clicked block is the placed block itself (the click an "easyplace mode" client mod sends) is cancelled, the block is not placed and the player gets the error message.
- Normal placements and the vanilla placements that look the same to the plugin (replaceable targets, slab stacking, powder snow bucket, lily pad and frogspawn on every support vanilla accepts) are not cancelled.
- A placement right after the player broke that block (within the 30 ms window of one client action) is allowed; a placement elsewhere or long after, or after a break another plugin cancelled, is cancelled.
- The error message is English or Japanese, following the client's language.
- No NoEasyPlace-related runtime exceptions occur.

The tests below are automated in [`e2e/`](e2e), one scenario file per plan item (`OP-000`, `BT-001` to `BT-007`). They run on a real Paper server with bot players: build the plugin with `./gradlew build`, then run `paper-e2e run` in `e2e/` (the version of `paper-e2e` is pinned in `e2e/e2e.config.json`; see its [README](https://github.com/okocraft/public-ops/tree/main/paper-e2e)), or start the `E2E` workflow before a release. The bots imitate the easyplace click with the raw placement packet; the real client mod is not run.

## Core Behaviors

### CB-001: Easyplace cancel
Description:
A `BlockPlaceEvent` whose block equals its against block and whose replaced block is air is cancelled, and the player receives the red message `noeasyplace.error.easyplace-unavailable` once, in the client's language (English: `Placing blocks with easyplace mode is not available.`, Japanese: `easyplacemodeでのブロック設置は利用できません。`).
Importance:
This is the plugin's only feature.
Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### CB-002: Normal placement untouched
Description:
A placement against a neighbouring block (the placed block differs from the against block) is not cancelled and sends no message.
Importance:
A false cancel would stop players from building.
Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### CB-003: Replaceable target exemption
Description:
When the replaced block is not air (short grass, a bottom slab being stacked), the plugin does not cancel, because vanilla produces the same block/against pair.
Importance:
A false cancel would break ordinary building.
Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### CB-004: Item exemptions
Description:
`POWDER_SNOW` always passes. `LILY_PAD` passes over a water source (water, a waterlogged block, kelp, seagrass; judged by the fluid below) or over `ICE` / `FROSTED_ICE`; `FROGSPAWN` passes over a water source (the vanilla `mayPlaceOn` rules; Paper fires the event for these items with the placement position as the against block; see DP-001).
Importance:
Without them these items could not be placed at all.
Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### CB-005: Break-then-place grace
Description:
`BlockBreakEvent` records the position the player broke; a placement at the same position within 30 ms of wall-clock time (`System.nanoTime`) is allowed; that tolerates the break and place packets of one client action. Another position, a time after the window, or a break that another plugin cancelled (the handler ignores cancelled breaks) is cancelled.
Importance:
It lets the "replace" flow of some clients work.
Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`
- `src/main/java/net/okocraft/noeasyplace/BreakHistory.java`

### CB-006: Bedrock exemption and quit cleanup
Description:
Players whose UUID has most significant bits 0 (Floodgate) are never checked; `PlayerQuitEvent` removes the break record.
Importance:
Bedrock players cannot use easyplace mode.
Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### CB-007: Localized message
Description:
The error message is a translatable message (English default in Java, Japanese in `languages/ja.properties`, administrator-editable copies in `plugins/NoEasyPlace/languages/`); the client's locale selects the language.
Importance:
The message was hard-coded Japanese before.
Related code:
- `src/main/java/net/okocraft/noeasyplace/Messages.java`
- `src/main/java/net/okocraft/noeasyplace/Main.java`

## Platform Dependency Points

### DP-001: `BlockPlaceEvent` block / against semantics
Platform:
Paper | Bukkit API

Usage:
`getBlock`, `getBlockAgainst`, `getBlockReplacedState`, `World#getFluidData` (the fluid below a lily pad or frogspawn). For lily pad, frogspawn and powder snow, Paper fires the event with the placed block as the against block.

Affected behaviors:
- CB-001
- CB-002
- CB-003
- CB-004

Regression risks:
- The against block of those items changes, so ordinary items are cancelled or the exemptions stop being needed.
- Easyplace clicks no longer produce equal blocks.

Relevant APIs / concepts:
- `BlockPlaceEvent`, `Block#equals`, `BlockState#getType`

Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### DP-002: `BlockBreakEvent` and `PlayerQuitEvent`
Platform:
Paper | Bukkit API

Usage:
The break record (a `System.nanoTime` timestamp; no tick API is used, because the tick counter is per region on Folia) is written on `BlockBreakEvent` (not when cancelled) and removed on `PlayerQuitEvent`.

Affected behaviors:
- CB-005
- CB-006

Regression risks:
- The break event stops reaching the plugin or fires after the place event for the same tick.
- A cancelled break opens the grace again.

Relevant APIs / concepts:
- `BlockBreakEvent`, `PlayerQuitEvent`

Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### DP-003: Adventure message delivery
Platform:
Paper

Usage:
`Player#sendMessage` with the translatable `MessageKey`, rendered through the Adventure global translator.

Affected behaviors:
- CB-001
- CB-007

Regression risks:
- The message is not delivered, its text changes or it is not translated for the client's locale.

Relevant APIs / concepts:
- `MessageKey`, `GlobalTranslator`

Related code:
- `src/main/java/net/okocraft/noeasyplace/PlayerListener.java`

### DP-004: Plugin metadata and loading
Platform:
Paper | Bukkit API

Usage:
`plugin.yml` declares the main class, API version and Folia support.

Affected behaviors:
- CB-001
- CB-002
- CB-003
- CB-004
- CB-005

Regression risks:
- The plugin fails to enable or does not register its listener.

Relevant APIs / concepts:
- `plugin.yml`, `JavaPlugin`

Related code:
- `src/main/resources/plugin.yml`
- `src/main/java/net/okocraft/noeasyplace/Main.java`

## Baseline Smoke Tests

Every scenario places blocks around the position where the bot joined (nothing in the scenarios teleports the bot) and answers the server's pending teleport first (`ready`, see Test Design Notes). Each "no message" claim is checked against a control in the same scenario: an easyplace click that is answered with the message.

### OP-000: NoEasyPlace enables and a player can join

Purpose:
Verify that the plugin enables on the current Paper runtime and that a player can join.

Pass criteria:
- The server log shows NoEasyPlace enabled once.
- No NoEasyPlace-related error line appears in the server log and the plugin is not disabled again.

Covers:
- DP-004

### BT-001: An easyplace click is cancelled, a normal placement is not

Purpose:
Verify the plugin's main behavior and that the same bot can place normally.

Setup:
1. Log in survival player A holding 10 stone.

Operation:
1. A places a stone against the floor (normal placement; the control).
2. A sends an easyplace click (the raw placement packet targeting an air block).
3. A places a stone normally at the position the easyplace click targeted.

Pass criteria:
- Step 1 places the stone and uses one stone.
- Step 2 gives A exactly one message with the easyplace error text, places no block, and uses no stone.
- Step 3 places the stone (so the click in step 2 was in reach) and sends no message.

Covers:
- CB-001
- CB-002
- DP-001
- DP-003

### BT-002: Placing into a replaceable block or onto a slab is not cancelled

Purpose:
Verify the replaceable-target exemption.

Setup:
1. Short grass and a bottom oak slab next to A; A holds stone, then oak slabs.

Operation:
1. A sends an easyplace click on air (control).
2. A places a stone by clicking the short grass.
3. A clicks the top of the bottom slab while holding a slab.

Pass criteria:
- Step 1 gives the message.
- Step 2 replaces the grass with stone and sends no message.
- Step 3 makes a double slab and sends no message.

Covers:
- CB-003
- DP-001

### BT-003: A powder snow bucket placement is not cancelled

Purpose:
Verify the powder snow exemption.

Operation:
1. A sends an easyplace click on air (control).
2. A clicks the floor with a powder snow bucket.

Pass criteria:
- Step 1 gives the message.
- Step 2 puts powder snow down and sends no message.

Covers:
- CB-004 (powder snow)
- DP-001

### BT-004: Lily pad and frogspawn on every valid support are not cancelled

Purpose:
Verify the lily pad and frogspawn exemptions on every support vanilla accepts (the fluid below decides, not the block type).

Operation:
1. A sends an easyplace click on air (control).
2. A looks at the support surface and uses a lily pad on: water, ice, frosted ice, a waterlogged slab, kelp, seagrass; and frogspawn on: water, a waterlogged slab, kelp, seagrass (one position each).

Pass criteria:
- Step 1 gives the message.
- Each use of step 2 places the item on the surface and sends no message.

Covers:
- CB-004
- DP-001

### BT-005: A placement right after the player broke that block is allowed

Purpose:
Verify the break-then-place grace (30 ms) and its limits.

Setup:
1. Creative player A holding stone; dirt at three positions.

Operation:
1. A sends an easyplace click on untouched air (control).
2. A sends a break and an easyplace click on the same position in one batch.
3. A breaks one block and clicks on another position in one batch.
4. A breaks a block, waits 1 second and clicks on it.

Pass criteria:
- Step 1 gives the message.
- Step 2 replaces the dirt with stone and sends no message.
- Step 3 breaks the dirt, gives the message, and places nothing at the other position.
- Step 4 gives the message and places nothing (the time limit; this step alone does not show that the location is compared).

Covers:
- CB-005
- DP-001
- DP-002 (`BlockBreakEvent`)

### BT-006: The error message follows the client's language

Purpose:
Verify the English and the Japanese message.

Setup:
1. Survival player A with locale `en_US` and player B with locale `ja_JP`, each holding stone.

Operation:
1. A sends an easyplace click on air.
2. B sends an easyplace click on air.

Pass criteria:
- A gets exactly the English message.
- B gets exactly the Japanese message.

Covers:
- CB-001
- CB-007
- DP-003

### BT-007: A cancelled break does not open the placement grace

Purpose:
Verify that only a break that happened opens the grace.

Setup:
1. Creative player A; dirt next to A; the helper plugin cancels every `BlockBreakEvent` (as another plugin would).

Operation:
1. A breaks the dirt (cancelled; the dirt stays).
2. The dirt is removed with a console command and A sends an easyplace click at that position within the grace.

Pass criteria:
- Step 1: the helper logs a cancelled break and the dirt is still there.
- Step 2: A gets the message and nothing is placed. (BT-005 step 2 is the control: the same sequence with a break that happens opens the grace.)

Covers:
- CB-005
- DP-002 (`BlockBreakEvent`)

## Not Automated

- CB-006 Bedrock exemption: bots log in with name-based offline UUIDs, which never have most significant bits 0. Quit cleanup: its only effect is internal.
- The exact 30 ms boundary (it depends on server scheduling). Step 2 of BT-005 relies on the break and the click, sent back to back by the bot, being handled within 30 ms.
- Placement of lily pad or frogspawn over a block that is no valid support: vanilla refuses before any event, so no plugin behavior is involved.
- Datapack-changed support tags and another plugin cancelling the placement first.
- The real easyplace client mod: the raw placement packet stands in for its click.

## Notes

- A vanilla client that clicks a block the server already removed is told it used easyplace mode.

## Test Design Notes

- Bots join near the world spawn; scenarios build around the join position and never teleport. The harness drops the bot's movement packets after the first teleport answer, and the server ignores block placements while it waits for the answer to a teleport. Without `ready` in `e2e/support.ts` (which sends that answer) placements were refused always after `env.teleport` and intermittently right after join in probe runs; the cause of the intermittent case was not isolated. This belongs in the harness. Without it a refused click looks exactly like a plugin cancel, so every cancel check also asserts the message and has a normal placement as control.
- The message language follows the client's locale, so every bot declares its locale (`ALICE` in `e2e/support.ts` is `en_US`; BT-006 adds a `ja_JP` bot).
- Clicks must stay within reach; the scenarios use positions within three blocks of the bot.

## Maintenance Rules

Update this file when:

- A Core Behavior is added, removed, or changed.
- The plugin's dependency on Minecraft or Paper changes.
- A new regression is found.
- A held case is resolved (then automate it).
