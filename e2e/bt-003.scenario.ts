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
  id: "BT-003",
  title: "A powder snow bucket placement is not cancelled",
  bots: ["Alice"],
  async run(env, t) {
    const alice = env.bot("Alice");
    await ready(env, alice);
    const at = around(alice);
    const y = FLOOR_Y + 1;
    const target = at(1, y, 0);
    await hold(env, alice, "stone", 1);

    await env.act(() => easyPlace(alice, at(0, y, -1)), { until: () => alice.messages.length > 0 });
    t.check({
      key: "control",
      title: "The message channel works: an easyplace click is answered with the message",
      observed: { messages: alice.received().messages },
      expect: { "the message arrived": alice.received().messages[0] === EASYPLACE_MESSAGE },
    });

    await hold(env, alice, "powder_snow_bucket", 1);
    await env.act(() => clickTop(alice, at(1, FLOOR_Y, 0)));
    t.check({
      key: "powder-snow",
      title: "A powder snow bucket clicked on the floor puts powder snow down",
      observed: { powderSnow: await countAt(env, "powder_snow", target) },
      expect: { "powder snow is there": (await countAt(env, "powder_snow", target)) === 1 },
    });
    await t.checkAbsent({
      key: "powder-snow-no-message",
      title: "Placing powder snow sends no message",
      control: "control",
      window: {
        ms: PLACE_WINDOW_MS,
        reason: "the message would arrive within a tick of the click",
      },
      observe: () => ({ messages: alice.received().messages }),
      expect: ({ messages }) => ({ "no message": messages.length === 0 }),
    });
  },
});
