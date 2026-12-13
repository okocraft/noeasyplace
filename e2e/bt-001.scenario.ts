import { scenario } from "@okocraft/paper-e2e";
import {
  EASYPLACE_MESSAGE,
  FLOOR_Y,
  PLACE_WINDOW_MS,
  around,
  clickTop,
  easyPlace,
  heldCount,
  hold,
  ready,
} from "./support.ts";

const STONES = 10;

export default scenario({
  id: "BT-001",
  title: "An easyplace click is cancelled, a normal placement is not",
  bots: ["Alice"],
  async run(env, t) {
    const alice = env.bot("Alice");
    await ready(env, alice);
    const at = around(alice);
    const normal = at(1, FLOOR_Y + 1, 0);
    const easy = at(-1, FLOOR_Y + 1, 0);
    await hold(env, alice, "stone", STONES);

    await t.step("Alice places a stone against the floor (control)", async () => {
      await env.act(() => clickTop(alice, at(1, FLOOR_Y, 0)));
      const seen = alice.received();
      t.check({
        key: "normal",
        title: "A normal placement puts the block down and uses one stone",
        observed: {
          placed: await env.count(
            "stone",
            [normal.x, normal.y, normal.z],
            [normal.x, normal.y, normal.z],
          ),
          messages: seen.messages,
          held: heldCount(alice),
        },
        expect: {
          "the stone was placed":
            (await env.count(
              "stone",
              [normal.x, normal.y, normal.z],
              [normal.x, normal.y, normal.z],
            )) === 1,
          "one stone was used": heldCount(alice) === STONES - 1,
        },
      });
    });

    await t.step("Alice sends an easyplace click on air", async () => {
      await env.act(() => easyPlace(alice, easy), { until: () => alice.messages.length > 0 });
      const seen = alice.received();
      t.check({
        key: "easy-message",
        title: "An easyplace click gets the plugin's message exactly once",
        observed: { messages: seen.messages },
        expect: {
          "one message": seen.messages.length === 1,
          "the message is the easyplace error": seen.messages[0] === EASYPLACE_MESSAGE,
        },
      });
      await t.checkAbsent({
        key: "easy-not-placed",
        title: "An easyplace click places no block and uses no stone",
        control: "normal",
        window: { ms: PLACE_WINDOW_MS, reason: "the server answers a click within a tick" },
        observe: async () => ({
          placed: await env.count("stone", [easy.x, easy.y, easy.z], [easy.x, easy.y, easy.z]),
          held: heldCount(alice),
        }),
        expect: (o) => ({
          "no block was placed": o.placed === 0,
          "no stone was used": o.held === STONES - 1,
        }),
      });
    });

    await t.step(
      "Alice places a stone normally where the easyplace click was refused",
      async () => {
        await env.act(() => clickTop(alice, at(-1, FLOOR_Y, 0)));
        t.check({
          key: "normal-at-target",
          title:
            "The refused position accepts a normal placement, so the click itself was in reach",
          observed: {
            placed: await env.count("stone", [easy.x, easy.y, easy.z], [easy.x, easy.y, easy.z]),
          },
          expect: {
            "the stone was placed there":
              (await env.count("stone", [easy.x, easy.y, easy.z], [easy.x, easy.y, easy.z])) === 1,
          },
        });
        await t.checkAbsent({
          key: "normal-at-target-no-message",
          title: "The normal placement at that position sends no message",
          control: "easy-message",
          window: {
            ms: PLACE_WINDOW_MS,
            reason: "the message would arrive within a tick of the click",
          },
          observe: () => ({ messages: alice.received().messages }),
          expect: ({ messages }) => ({ "no message": messages.length === 0 }),
        });
      },
    );
  },
});
