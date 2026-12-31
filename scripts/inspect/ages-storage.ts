import { readYearEntry } from "./ages-report";
const name = "palabra.quest.save.v1";
const value = JSON.stringify({ coins: 34067, route: 40 });
const localStorage = [{ name, value }];
const indexedDB = [
  {
    name: "palabra-keep",
    stores: [
      {
        name: "copies",
        records: [
          { key: "over|p2:" + name, value: "{}" },
          { key: "over|" + name, value },
        ],
      },
    ],
  },
];
function check(caseName: string, saved: unknown) {
  if (JSON.stringify(saved) !== value) throw Error(caseName);
  console.log("ok", caseName);
}
check("usual save", readYearEntry({ localStorage }, "save"));
check("full phone", readYearEntry({ localStorage: [], indexedDB }, "save"));
check("identical copies", readYearEntry({ localStorage, indexedDB }, "save"));
for (const [category, origin] of [
  ["missing", { localStorage: [] }],
  ["conflicting", { localStorage: [{ name, value: "{}" }], indexedDB }],
] as const) {
  let detected = false;
  try {
    readYearEntry(origin, "save");
  } catch (e) {
    detected = String(e).includes(category);
  }
  if (!detected) throw Error("Failed to flag " + category + " data");
  console.log("ok", category, "reported");
}
