import assert from "node:assert/strict";
import { convoy } from "../../src/quest/games/convoy";

for (let level = 0; level < 10; level++) {
  for (const pace of [0.4, 0.6, 0.8, 1.44]) {
    const car = convoy(level);
    const tick = () => car.advance(pace / 60);
    function until(result: string) {
      for (let i = 0; i < 600; ++i) {
        const event = tick();
        if (event) {
          assert.equal(event, result);
          return;
        }
      }
      throw Error("No event for " + result);
    }
    for (const op of [
      "motor",
      "left",
      "right",
      "jump",
      "turbo",
      "bridge",
    ] as const) {
      car.begin(op, op, 0);
      const steps = car.debug().steps;
      for (let i = 0; i < steps; i++) {
        const dir = car.debug().required;
        if (!car.action() && (op !== "bridge" || i === 2)) {
          car.press(dir ? -dir : 1);
          until("crash");
          assert.equal(car.press(dir), false);
          until("retry");
          assert.equal(car.debug().index, i);
        }
        if (op === "jump" || op === "turbo") {
          assert(car.press(0));
          while (car.debug().remaining > (op === "jump" ? 0.8 : 1.2))
            assert.equal(tick(), undefined);
        }
        assert(car.press(dir));
        until(i === steps - 1 ? "finish" : "gate");
      }
      assert.equal(car.press(0), false);
      for (let i = 0; i < 200; i++) assert.equal(tick(), undefined);
    }
    console.log("PASS", level + 1, pace);
  }
}
