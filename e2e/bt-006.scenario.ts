import { scenario } from "@okocraft/paper-e2e";
import {
  ALICE,
  EASYPLACE_MESSAGE,
  EASYPLACE_MESSAGE_JA,
  FLOOR_Y,
  around,
  click,
} from "./support.ts";

/** A Japanese-language client; the other bots of this plugin's scenarios are English. */
const BOB_JA = { username: "Bob", locale: "ja_JP" } as const;

export default scenario({
  id: "BT-006",
  title: "The error message follows the client's language",
  bots: [ALICE, BOB_JA],
  async run(env, t) {
    const alice = env.bot("Alice");
    const bob = env.bot("Bob");
    await env.hold("Alice", "stone", 1);
    await env.hold("Bob", "stone", 1);

    await t.step("Alice (en_US) sends an easyplace click", async () => {
      await env.act(() => click(alice, around(alice)(0, FLOOR_Y + 1, -1)), {
        until: () => alice.messages.length > 0,
      });
      t.check({
        key: "english",
        title: "An English client gets the English message",
        observed: { messages: alice.received().messages },
        expect: {
          "exactly the English message":
            alice.received().messages.length === 1 &&
            alice.received().messages[0] === EASYPLACE_MESSAGE,
        },
      });
    });

    await t.step("Bob (ja_JP) sends an easyplace click", async () => {
      await env.act(() => click(bob, around(bob)(0, FLOOR_Y + 1, -1)), {
        until: () => bob.messages.length > 0,
      });
      t.check({
        key: "japanese",
        title: "A Japanese client gets the Japanese message",
        observed: { messages: bob.received().messages },
        expect: {
          "exactly the Japanese message":
            bob.received().messages.length === 1 &&
            bob.received().messages[0] === EASYPLACE_MESSAGE_JA,
        },
      });
    });
  },
});
