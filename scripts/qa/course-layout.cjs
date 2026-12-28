// The two field-course tapes were recorded with the unshuffled arrangement.
// Pin only fieldCourse's synchronous prop swaps. Leave all learning draws,
// answer positions, bonuses and every other random choice alone.
module.exports = function layoutForMovementTape() {
  const clone = window.structuredClone,
    random = Math.random;
  let swaps = 0;
  Math.random = () => (swaps > 0 && swaps-- ? 0.93 : random());
  window.structuredClone = function (...args) {
    const copy = clone(...args);
    if (
      (copy?.id === 2 && Array.isArray(copy.sections) && copy.sections.every((s) => Array.isArray(s.words))) ||
      (copy?.id === 4 && Array.isArray(copy.words) && copy.words.every((w) => Array.isArray(w[3])))
    ) {
      swaps =
        copy.id === 2
          ? copy.sections.reduce((n, s) => n + s.words.length, 0)
          : copy.words.reduce(
              (n, [, , , beats]) =>
                n +
                beats
                  .filter((b) => b.move !== "miss")
                  .reduce((sum, b) => sum + beats.filter((o) => o.move === "miss" && o.z === b.z).length, 0),
              0,
            );
      queueMicrotask(() => {
        swaps = 0;
      });
    }
    return copy;
  };
};
