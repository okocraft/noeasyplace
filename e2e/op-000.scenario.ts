import { scenario } from "@okocraft/paper-e2e";
import { ALICE } from "./support.ts";

/** A failure after the enable line would be logged within this time. */
const LATE_ERROR_WINDOW_MS = 1_000;

export default scenario({
  id: "OP-000",
  title: "NoEasyPlace enables and a player can join",
  bots: [ALICE],
  async run(env, t) {
    const logged = () => env.server.lines.filter((line) => line.includes("NoEasyPlace"));
    t.check({
      key: "enabled",
      title: "NoEasyPlace is enabled",
      observed: { pluginLines: logged() },
      expect: {
        "the plugin was enabled once":
          logged().filter((l) => l.includes("Enabling NoEasyPlace")).length === 1,
      },
    });
    await t.checkAbsent({
      key: "no-failure",
      title: "NoEasyPlace logs no error and is not disabled again",
      control: "enabled",
      window: {
        ms: LATE_ERROR_WINDOW_MS,
        reason: "a failure would be logged within this window",
      },
      observe: () => ({ pluginLines: logged() }),
      expect: ({ pluginLines }) => ({
        "no NoEasyPlace line is an error": pluginLines.every(
          (line) => !/\b(ERROR|SEVERE)\b/.test(line),
        ),
        "NoEasyPlace is not disabled": pluginLines.every(
          (line) => !line.includes("Disabling NoEasyPlace"),
        ),
      }),
    });
  },
});
