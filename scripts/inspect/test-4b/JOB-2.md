# WORKER 4B — SECOND INVESTIGATION
ADVANCED FAILURE DISCOVERY AND INDEPENDENT VERIFICATION

I reviewed your first investigation.

You uncovered several significant problems, particularly the lost victory through a stale tab, incorrect learning promotions and the Bandejas hint exploit.

I also reviewed your underlying evidence and remaining coverage.

Your first investigation took approximately 49 minutes. You have demonstrated that you can work efficiently. Now I want you to concentrate on the areas that remain insufficiently tested.

This is a continuation of your existing assignment.

Do not start over.

## 1. CONTINUE YOUR EXISTING WORK

Repository: jatr3vin0/Palabra

Continue on your existing branch:

codex-test-4b

Your previous reporting commit was:

7afba36624c109896498384136b8023616333503

Keep your original production baseline:

cb5114313fc8811db2dae185b7e0b58c53b890fd

Do not merge newer production changes into your branch.

Another worker may be repairing your findings separately.

You must continue investigating the original version so your results remain independently reproducible.

Continue using your own checkout and port 8215.

Read your existing:

- JOB.md
- PROGRESS.md
- README.md
- docs/TEST-REPORT-4B.md
- Your machine-readable results and coverage records

Save this second assignment as:

scripts/inspect/test-4b/JOB-2.md

You may modify ONLY:

scripts/inspect/test-4b/
docs/TEST-REPORT-4B.md
docs/test-evidence-4b/

Preserve all original findings and evidence.

Do not change production code.

Do not merge, publish, force push or create a pull request.

Do not read the current reports of the other workers.

No new vocabulary, pictures, recordings or spending.

Use synthetic profiles and disposable storage exclusively.

Never stop another worker's processes.

## 2. YOUR NEW OBJECTIVE

Your first investigation established that important defects exist.

Your second investigation must determine:

- How widespread are those defects?
- What other defects share the same underlying causes?
- Can they happen during ordinary gameplay?
- Can they affect a child's long-term learning?
- What additional failures are still escaping automated tests?
- How can we permanently prevent these classes of defects?

You have permission to develop better independent testing methods.

Do not limit yourself to what I have thought of.

Target an additional 2–4 hours of focused investigation.

Maximum additional budget: 5 hours.

Do not spend time repeating work that already produced reliable answers.

Do not finish early merely because you have completed a list of scripts.

Finish when the evidence requirements below are satisfied or the budget has been reached.

## 3. PRIORITY ONE — FALSE LEARNING CREDIT

Your first investigation discovered that a wrong answer can promote a word to mastered or golden status.

Treat this as a systemic educational risk.

Trace the entire journey of a word through:

- Introduction.
- Picture recognition.
- Listening.
- Assisted answers.
- Independent answers.
- Incorrect answers.
- Repeated answers.
- Spaced review.
- Mastery.
- Golden status.
- Album completion.
- League points.
- Equipment progression.
- Map progression.
- Exams.

Determine where the different learning records agree and where they contradict one another.

Investigate whether these can happen:

1. A word becomes mastered without a correct independent answer under the required conditions.
2. A wrong answer produces a higher reward than a correct answer.
3. A hint contributes to mastery or progression credit.
4. An immediate retry creates the appearance of long-term learning.
5. A word is credited multiple times through one interaction.
6. A word remains mastered despite repeated independent failures when the documented rules require reassessment.
7. A player earns equipment or unlocks through incorrect learning credit.
8. An incorrect answer in one activity produces positive credit elsewhere.
9. Switching between activities bypasses required learning evidence.
10. A word is counted as learned simply because it appeared in several different activities.
11. A learner receives credit for a sentence word they never independently understood.
12. A previously mastered word stops receiving appropriate review.

Construct controlled learning histories representing:

- A complete beginner.
- A constant guesser.
- A player who depends entirely on hints.
- A struggling learner.
- A careful accurate learner.
- A learner returning after a month.
- An advanced learner who begins forgetting words.

Compare the outcomes.

Use the actual documented learning requirements when judging correctness.

Distinguish intentional rewards for participation from false evidence of vocabulary knowledge.

Where possible, reproduce serious findings through ordinary visible gameplay in addition to module-level tests.

Quantify how much false progress is possible.

I want to understand the educational consequences, not just that a variable changed incorrectly.

## 4. PRIORITY TWO — CAN PLAYERS CHEAT?

Your original scene screening produced 660 traces, including 493 without a definitive outcome.

You correctly disclosed that these simulations skipped rendering and other important gameplay behavior.

Now improve this investigation.

Do not repeat the same incomplete simulations and call that additional coverage.

Investigate the following strategies:

- Always tap the same position.
- Always tap the first available option.
- Follow the brightest or largest object.
- Follow animations without understanding Spanish.
- Use every available hint.
- Repeatedly tap visible targets.
- Ignore the questions while playing the arcade mechanics correctly.
- Memorize answer positions.
- Exploit immediate repetitions.
- Guess randomly.
- Play honestly using the intended language information.

Use inexpensive screening to identify vulnerable mechanics across all 55 games.

Group games by their actual learning and interaction mechanisms.

Choose representative games for deeper browser testing, including:

- A shooting game.
- A platformer.
- A runner or driving game.
- A maze game.
- A puzzle game.
- A spelling game.
- A memory game.
- A matching game.
- A sentence game.
- A game with multiple simultaneous answers.

Include Bandejas, Conecta and Simón because of the potential for assistance to persist across answers.

Prioritize games sharing relevant implementation with confirmed defects.

Test representative early, middle and late difficulty.

Use actual rendering and real browser input for the decisive investigations.

Establish an honest successful control for each gameplay mechanism before judging a cheating strategy that fails.

A bot that cannot play the game properly cannot prove that cheating is impossible.

Record separately:

- Genuine victories.
- Genuine defeats.
- Intentional stalls.
- Timeouts.
- Unreachable states.
- Harness failures.
- Assisted victories.
- Unassisted victories.
- Rewards earned.
- Independent learning credit earned.

Do not count a timeout as proof that an exploit failed.

Do not use hidden answer data to guide supposedly language-blind players.

A random lucky victory is not definitive evidence of an exploit.

Look for reliable repeatable advantages.

For the Bandejas discovery specifically, determine:

- Can a brand-new player exploit this?
- What does the player need to unlock first?
- How frequently can the exploit be repeated?
- Does it work in other levels?
- Does it persist after closing and reopening?
- Which other activities have the same assistance problem?
- Can it contribute to map progression, equipment or mastery?

Give a precise impact assessment.

## 5. PRIORITY THREE — WHAT ELSE CAN DISAPPEAR?

Your most serious discovery involved a stale tab erasing a completed victory under storage pressure.

Investigate the entire underlying failure mechanism.

Do not simply reproduce the original victory again.

Determine whether similar stale writes can erase, duplicate or corrupt:

- Coins.
- Stars.
- Equipment.
- Purchased items.
- Chests.
- Daily rewards.
- Completed paths.
- Exam results.
- Learned vocabulary.
- Vocabulary review schedules.
- Album progress.
- League points.
- Player settings.
- Player identity.
- Parent settings.
- Backup and restoration records.

Investigate different orders of events.

Examples:

- Tab A earns progress while Tab B spends coins.
- Tab A completes a lesson while Tab B changes equipment.
- Tab A completes an exam while Tab B opens an old map.
- Tab A changes players while Tab B holds an unfinished activity.
- Tab A goes offline while Tab B makes progress.
- Storage becomes full after both tabs are already open.
- Storage becomes available again after a failed write.
- A previous session returns after a browser restart.
- A stale tab resumes after simulated device sleep.

Compare normal storage and storage pressure.

Include Chromium and WebKit when available.

Determine:

- Exactly which operations are dangerous.
- Whether the danger requires full storage.
- Whether a single tab can trigger a related problem.
- Whether the game can recover automatically.
- Whether recovery copies can also be overwritten.
- Whether the child receives any visible warning.
- Whether the most recent legitimate progress is recoverable.

Distinguish genuine browser storage exhaustion from artificially injected write failures.

Never touch real player information.

Provide the developer with a clear map of the responsible shared logic and all known affected features.

## 6. PRIORITY FOUR — DELAYED ACTIONS AND INTERRUPTIONS

Complete the important gaps from your previous investigation.

Test delayed:

- Word audio.
- Picture loading.
- Answer corrections.
- Victory animations.
- Reward delivery.
- Movement controls.
- Button release.
- Lesson transitions.
- Player changes.
- Saved progress.

Focus especially on:

1. A previous player's voice or picture appearing after switching.
2. The previous question's answer affecting the next question.
3. A movement button remaining active after rotation or interruption.
4. Delayed rewards being credited after changing activities.
5. A late picture replacing the correct picture.
6. A correction arriving after the player has already continued.
7. A suspended game continuing to change progress.
8. A lesson completing before its required teaching finishes.
9. A delayed save replacing newer progress.
10. A fast tap intended for one screen activating a button on the following screen.

Combine two disruptions at a time.

Use three disruptions where the underlying transaction is particularly important.

Measure the difference between fast, normal and slow resource delivery.

Always verify the state after reopening.

Avoid repeating ordinary interruption testing already assigned to Worker 4A.

Your specialty is the unexpected interaction between features.

## 7. PRIORITY FIVE — LONG-TERM LEARNING STAGNATION

You previously identified this as insufficiently tested.

Do not rerun the entire family-year simulation.

Develop targeted learning-engine histories that efficiently examine 30, 90, 180 and 365 days.

Use different reasonable player behaviors.

Investigate:

- A child playing five minutes intermittently.
- A struggling child getting approximately half the words wrong.
- A child consistently getting one word in five wrong.
- A teenager returning after several weeks.
- An adult completing activities accurately.
- A player repeatedly choosing favorite games.
- A player using hints constantly.
- A highly advanced player with many words due for review.

Measure:

- New words introduced.
- Unique words practiced.
- Words independently answered correctly.
- Words overdue.
- Repeated mistakes.
- Words mastered.
- Words forgotten.
- Longest period without new vocabulary.
- Longest period without meaningful progression.
- Frequency of repeated words.
- Whether review obligations grow faster than they can reasonably be completed.

Look for:

- New vocabulary disappearing for extended periods.
- The same small group of words being repeated endlessly.
- Missed vocabulary disappearing.
- Words becoming permanently inaccessible.
- Incorrectly mastered words receiving insufficient review.
- Excessive repetition after returning.
- Sudden difficulty increases.
- Important vocabulary never reaching eligible players.

Compare results with the documented learning rules and distinguish intentional recap periods from genuine stagnation.

Use fast, controlled simulations.

Do not pretend these simulations establish real human memory or retention.

## 8. PRIORITY SIX — TEST THE ACTUAL TESTING SYSTEM

Your first 14 deliberate failure checks established that your comparison function can distinguish different supplied values.

That is useful, but insufficient.

Now prove that actual end-to-end testing tools can detect meaningful incorrect behavior.

Use isolated test fixtures, disposable mock pages, intercepted test resources or locally simulated observations.

Never modify the original production source or shared tests.

Construct realistic defective examples such as:

- A correct answer covered by a button.
- A displayed picture belonging to another word.
- A button receiving a press but producing no action.
- A victory screen after a failed game.
- A saved reward disappearing after reopening.
- An answered word being spoken again.
- A missing lesson introduction.
- A previous player's progress appearing.
- A visible sentence missing its important word.
- A delayed image changing an answer after the prompt.
- A hint being counted as independent knowledge.
- A test stopping before a real outcome.

Choose at least eight of these or equally useful alternatives.

Run actual independent browser or application-level checks against both correct and intentionally defective examples.

Do not simply pass mismatched values to an equality function.

The test must observe the incorrect behavior through the same mechanism it would use in a real investigation.

Record:

- Which defects were deliberately present.
- Which checks detected them.
- Which checks missed them.
- Which checks raised false alarms.
- Why the existing method failed.
- How the permanent testing system should be improved.

If a separate blind challenge build is available from the supervisor, use your frozen tests against it.

Do not wait for one.

## 9. PRIORITY SEVEN — PERFORMANCE AND LONG SESSIONS

Your previous performance measurement used 24 repeated cycles.

Extend this efficiently with a more varied workload.

Include:

- Entering and exiting games.
- Completing lessons.
- Winning.
- Losing.
- Restarting.
- Switching players.
- Purchasing and equipping items.
- Rotating repeatedly.
- Returning from the background.
- Opening and closing reward screens.

Measure after warm-up and at increasing checkpoints.

Where supported, examine:

- Memory growth.
- Event listeners.
- Timers.
- Animation loops.
- DOM nodes.
- Audio resources.
- Delayed resource requests.
- Save size.
- Touch responsiveness.
- Changes in frame times.

Use at least one longer varied sequence and compare it with a clean equivalent session.

Prioritize continuing growth, carried-over event handlers and behavior that becomes progressively slower.

Avoid repeating existing measurements that already demonstrated stable behavior unless another result gives you a reason.

The Mac may be busy with other workers.

Do not blame the game for unrelated computer resource pressure.

## 10. INVESTIGATE THE PROBLEMS I HAVEN'T THOUGHT OF

You are an independent senior investigator.

Study the architecture you now understand from your first assignment.

Identify at least five additional high-risk scenarios that neither this assignment nor your first investigation adequately addressed.

Rank them by potential damage to a child.

Investigate the strongest candidates.

Think about features that work correctly individually but become dangerous when combined.

Look for incorrect assumptions, shared state, duplicated calculations, operations that can arrive in different orders and events that can happen more than once.

Do not invent problems to satisfy a quota.

I am specifically paying attention to your ability to discover things I did not already tell you to look for.

## 11. UNIVERSAL DISCOVERY RULE

Every discovery triggers a system-wide investigation.

One incorrect reward means checking every activity using that reward mechanism.

One incorrect learning promotion means checking every source of that learning credit.

One delayed voice means checking other users of the same audio and transition logic.

One stale write means checking the other data stored through the same system.

One misleading test means examining every test with the same assumption.

Use source analysis to identify affected consumers.

Use inexpensive automated checks across the complete affected group.

Use normal-speed browser reproduction for the most important examples.

Do not report 30 copies of one underlying defect as 30 independent discoveries.

Identify the root cause and the total known impact.

## 12. PROOF AND REPRODUCTION

For each new or expanded finding:

- Preserve the original failure.
- Reduce it to the shortest reproducible sequence.
- Use three independent reproduction attempts where practical.
- Include a corresponding control that should succeed.
- Record actual reproduction rates.
- Verify persisted results after reopening when applicable.
- Identify responsible files and lines.
- Explain the likely underlying cause.
- Identify all affected features.
- Recommend a precise repair.
- Recommend a permanent regression check.

Distinguish:

CONFIRMED
INTERMITTENT
NOT PROVEN
BLOCKED
NOT TESTED
INTENTIONAL BEHAVIOR

Never describe a test harness failure as a game failure.

Never describe a simulated result as physical iPhone verification.

Never discard inconvenient results.

If you get stuck, try three distinct approaches or spend a maximum of 20 minutes on that obstacle.

Document it and continue with independent work.

## 13. RESOURCE AND TIME MANAGEMENT

Target additional investigation: 2–4 hours.

Maximum additional budget: 5 hours.

Prioritize your time approximately as follows:

25% — False learning credit and mastery.
20% — Real gameplay exploits.
20% — Lost progress and stale writes.
10% — Delayed actions and interruptions.
10% — Learning stagnation.
10% — Testing the actual testing system.
5% — Performance and unexpected discoveries.

Adjust intelligently when important evidence appears.

Use existing scripts wherever they are reliable.

Use one browser worker normally and no more than two simultaneously.

Avoid unnecessary repetition, excessive screenshots and enormous logs.

Let scripts run while conducting independent source investigations.

Preserve compact evidence and reproducible commands.

At 75% of your additional budget, reassess what remains and prioritize the most consequential unanswered questions.

Reserve sufficient time to verify findings and finish the report.

Do not use the remaining time simply because it is available.

Do not stop at the first successful implementation of a test.

The objective is meaningful coverage.

## 14. FINAL REPORT

Update your existing:

docs/TEST-REPORT-4B.md

Add a clearly separated section:

SECOND INDEPENDENT INVESTIGATION

Preserve the first report.

Include:

1. New confirmed discoveries.
2. Expanded impact of previously identified defects.
3. Previously suspected problems that were disproven.
4. What can be achieved without learning Spanish.
5. Whether incorrect answers can produce meaningful progression.
6. Which features can lose progress.
7. Whether the learning engine can stagnate over time.
8. Which existing tests cannot reliably detect defective behavior.
9. Results of the realistic deliberate-failure tests.
10. Remaining limitations.
11. Prioritized repair instructions for the main developer.
12. A permanent regression checklist for each confirmed defect.
13. Exact replay commands.
14. Actual time spent.

Give each existing finding its original ID.

Give new findings subsequent IDs.

Rank the problems according to their impact on children.

Commit and push meaningful investigation sections as you complete them.

Push only to codex-test-4b.

## 15. YOUR COMPLETION STANDARD

Before finishing, answer these questions honestly:

- Have I established which learning mechanisms can incorrectly reward failure?
- Have I separated legitimate guessing from repeatable cheating?
- Have I established how widespread the stale-save problem is?
- Have I investigated whether a child's progress can be recovered?
- Have I tested the important delayed interactions?
- Have I investigated long-term learning stagnation?
- Have I demonstrated that actual browser-level checks can detect deliberately defective behavior?
- Have I eliminated false positives caused by my testing scripts?
- Have I provided sufficient evidence for another developer to reproduce each serious problem?
- Have I identified what remains uncertain instead of pretending it passed?

When you have completed the investigation or reached the additional budget, push your findings and tell me in simple words:

1. What new problems you found.
2. Which previous discoveries are more serious than originally believed.
3. What a child could exploit.
4. What a child could lose.
5. What could damage the child's Spanish learning.
6. What must be repaired first.
7. What remains unproven.
8. Your final branch, commit IDs and report link.

Then STOP.

Do not begin production repairs.

Your first investigation proved that important problems survived previous testing.

Now find out how deep those problems go.

Begin.
