# Testing the tests

The control was a real Conecta game in Chromium, an actual simulator run, or the unchanged site. The runners operated on disposable evidence, files and browser profiles. The real CLI classified each altered transcript, rather than a test calling a comparison function. A green control was required. A review or incomplete status blocks acceptance.

| Change to the controlled example | Starting behavior | Candidate behavior | Control and check |
|---|---|---|---|
| Remove level 8 | Rejected | Rejected | 80 Conecta cases, runner |
| Replay one case in place of another at the same level | Passed | Rejected | Same count and every level still present, runner |
| Keep pass flag on loss after three misses | Passed | Rejected | Real completed win, runner |
| Replace all game identifiers | Passed | Rejected | Original identifiers, runner |
| Leave a supposed victory unfinished | Passed | Rejected | Original ended state, runner |
| Mark progress one below goal as complete | Passed | Rejected | Original scoring, runner |
| Use the wrong lane instead of the lane-two probe | Passed first repair | Rejected | True lane-two and ordinary blind probes, runner |
| Report blind play with no rounds | Missing assertion in first repair | Rejected | Original completed rounds, runner |
| Close Chromium after clicking, then continue the test | Rejected | Rejected | Clean process with both markers, runner |
| Run an export-only module as if it simulated play | Passed with zero output | Rejected | Actual eight-day simulation, 27 profile/model pairs |
| Change shared pack source | Selected zero games | Selected 55 games | Shared engine selected 55, paper alone zero |
| Supply unknown all-zero comparison revision | Narrow selection | Wide selection | Known clean base and single file change |
| Serve stale code with an unchanged title screen | Passed | Blocked | Matched production build through the CLI, delivery |
| Change the page cache identifier independently of the worker | Passed first repair | Blocked | Matching pair from the same build, delivery |
| Put another hit target over the daily exit | Rejected | Rejected | One page with a usable way out, delivery |
| Invert rendered artwork while keeping buttons and text | Review | Review | Approved title, 0% vs 100% difference, delivery |
| Withdraw the title approval after a green run | Review | Review | Actual previous approval, delivery |
| Lose the paid breastplate write on a double tap and terminate | Five faults | Five faults | Five durable purchases at 0, 60, 200, 450 and 900 ms, reward |
| Delete the actual gato file from a disposable inventory | Inventory detects it | Inventory detects it | 61,985 inventory cases and the targeted lost-voice self-test |

The three deep checks use the scripts named runner, delivery and reward in scripts/inspect/independent-a. The missing clip probe uses the existing command `node quality/selftest.mjs logic lost-voice`. The already present page self-test also caught all seven introduced page faults. The original logic run caught an altered illustration, a swapped neighbor and a changed meaning before the long group was stopped. No claim of full recording or illustration acceptance is made.

The first Conecta transcript was captured before changing input handling. Replaying that clean sample checked the runner but missed a conflict between the new input guard and a stopped frame clock. Capturing again from the candidate found it. The corrected simulator runs the production cover before sending input. It retains the neutral resume, loss, wrong-play, controller and goal assertions. Always capture from the actual site when certifying a candidate. Use TRANSCRIPT only for diagnosis.

A helper fixture initially left an unrelated empty script untracked. That correctly widened the paper-only selection. The script is now ignored in the temporary repository. Another early diagnostic printed a literal negative success field in a passing abort test. The runner flagged it. The diagnostic now reports whether the transaction committed, with the original negative assertion intact.

One negative control needed further isolation. In the unmodified application the throwing callback left zero coins. A later test spending to zero could then pass with a missing debit. The fixture now restores the starting balance after recording any failed assertion, forces both parts through overflow when the journal cannot fit, reads the durable primary before closing the page, and uses distinct values for the successful control. It still permits the independent visibility backup to bring back a complete event. Both original engines exposed the missing debit and partial database write. All six repaired trials preserved a complete event.
