const assert = require("node:assert/strict");
const { verdict } = require("./game-bot.cjs");

const win = { over: true, endWin: true, progress: 11, goal: 11, lives: 3 };
assert.equal(verdict(win, 0), "FINISHED");
assert.equal(verdict({ ...win, endWin: false, progress: 6, lives: 0 }, 0), "LOSS");
assert.equal(verdict({ ...win, endWin: false }, 0), "LOSS");
assert.equal(verdict({ ...win, progress: 10 }, 0), "INCOMPLETE");
assert.equal(verdict({ ...win, progress: 0, goal: 0 }, 0), "INCOMPLETE");
assert.equal(verdict({ ...win, over: false }, 0), "TIMEOUT");
assert.equal(verdict(null, 0), "NO_SESSION");
assert.equal(verdict(win, 1), "ERROR");
console.log("PASS eight bot verdict checks");
