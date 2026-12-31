// Optional separate-device cohort. The original shared-phone family is unchanged.
// Use a fresh OUT and one process per device. See docs/AGE-YEAR.md.
const { WHO, PHONE, family } = require("./family-year.cjs");
const fs = require("node:fs");
const cohorts = {
  D: ["five", [375, 548], [667, 320]],
  E: ["seven", [1024, 1366], [1366, 1024]],
  F: ["ten", [360, 640], [640, 320]],
  G: ["fifteen", [430, 790], [860, 370]],
  H: ["adult", [1366, 768], [1366, 768]],
};
async function run() {
  const [id, length = "365"] = process.argv.slice(2);
  const [name, size, wide] = cohorts[id];
  WHO.seven = {
    ...WHO.six,
    min: [7, 14],
    err: 0.45,
    keep: 0.83,
    slip: 0.11,
    read: 0.5,
    double: 0.28,
    shop: 0.23,
  };
  WHO.ten = {
    ...WHO.eight,
    min: [9, 18],
    err: 0.34,
    keep: 0.9,
    read: 0.94,
    slip: 0.05,
  };
  WHO.fifteen = { ...WHO.teen, err: 0.23, keep: 0.87, skip: true };
  WHO.adult = { ...WHO.adult, turn: 0 };
  // The first player on each device starts with a lion.
  WHO[name].sign = "león";
  PHONE[id] = { size, wide, who: [name] };
  fs.mkdirSync(process.env.OUT, { recursive: true });
  console.log(id, name, size, "days", length, JSON.stringify(WHO[name]));
  await family(id, Number(length), 0, true);
}
if (require.main === module)
  run().catch((e) => {
    console.error(e);
    process.exit(2);
  });
