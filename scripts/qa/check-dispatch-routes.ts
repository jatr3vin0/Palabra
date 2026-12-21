import assert from "node:assert/strict";
import { harbor } from "../../src/quest/games/harbor";
import { convoy } from "../../src/quest/games/convoy";
import { dispatchRoutes } from "../../src/quest/games/dispatchRoutes";
import { pilgrimLook } from "../../src/quest/draw";

const look = pilgrimLook("boy", 0, 2, {});
const port = harbor(look, look);
const doors = [124, 354, 594];
const paths = new Set<string>();
const courses = new Set<string>();
const favors = new Set<string>();
for (const [level, route] of dispatchRoutes.entries()) {
  paths.add(JSON.stringify(route.bridges));
  favors.add([route.coins, route.armor, route.cloak].join());
  const car = convoy(level);
  car.begin("bridge", "", 4);
  const course = [];
  for (let i = 0; i < car.debug().steps; i++) {
    const dir = car.debug().required;
    course.push(dir);
    assert(car.press(dir));
    for (let k = 0; k < 200; k++) {
      const event = car.advance(1 / 60);
      if (event) {
        assert.equal(event, i < car.debug().steps - 1 ? "gate" : "finish");
        break;
      }
    }
  }
  courses.add(course.join());
  for (const [goal, x] of doors.entries()) {
    for (const pace of [0.4, 0.8, 1.44]) {
      const tick = () => port.advance(pace / 60, true);
      port.start("redGate", goal, level);
      assert.equal(port.route(), route);
      assert(!port.signal());
      const beacon = route.bridges[route.signal][0];
      port.steer({ x: beacon, y: 828 });
      let event;
      for (let f = 0; f < 650 && !port.signal(); f++) event = tick();
      assert.equal(event, "signal");
      assert.equal(port.arrival(), 0);
      // Movement after the beacon uses the marked bridge and follows its slope.
      port.steer({ x, y: 651 });
      for (let f = 0; f < 6 && port.position().bridge < 0; f++) {
        const step = tick();
        assert(step === undefined || step === "coin");
      }
      assert.equal(port.position().bridge, route.signal);
      const [near, far] = route.bridges[route.signal];
      for (let f = 0; f < 650 && port.position().y > 745; f++) tick();
      const { x: midX, y: midY } = port.position();
      assert(
        Math.abs(midX - (near + ((far - near) * (828 - midY)) / 177)) < 0.001,
      );
      for (let f = 0; f < 650 && event !== "win"; f++) event = tick();
      assert.equal(event, "win");
      assert(port.signal());
      port.start("redGate", goal, level);
      assert(!port.signal());
      port.steer({ x: doors[(goal + 1) % doors.length], y: 651 });
      for (let f = 0; f < 650 && event !== "trap"; f++) event = tick();
      assert.equal(event, "trap");
      assert.equal(port.arrival(), 0);
    }
  }
  console.log("PASS", level + 1, route.name);
}
assert.equal(paths.size, 10);
assert.equal(favors.size, 10);
assert.equal(courses.size, 10);
