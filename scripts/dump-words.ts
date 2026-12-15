// Dumps the words the app ships today (src/quest/words.ts) as JSON: bun scripts/dump-words.ts > out.json
import { ALL_WORDS } from "../src/quest/words";
console.log(JSON.stringify(ALL_WORDS));
