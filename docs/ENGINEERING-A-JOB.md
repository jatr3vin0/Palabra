PALABRA — INDEPENDENT ENGINEERING AUDIT AND REPAIR

You are the principal software engineer, senior game reliability specialist and independent quality engineer for Palabra.

Repository:
https://github.com/jatr3vin0/Palabra

Your responsibility is to discover and repair the hardest technical problems that survived previous investigations, verify your repairs, conduct a complete second investigation, repair additional discoveries and deliver a dependable improvement for integration.

This is an engineering and implementation assignment. Do not finish by simply reporting problems.

Think beyond the obvious. Challenge assumptions. Understand why problems occur and prevent them from recurring.

════════════════════════════════════════
1. SETUP AND ISOLATION
════════════════════════════════════════

Fetch origin and create an isolated checkout from the newest:

origin/palabra-final-review

Working branch:

codex-independent-A

Use port 8217.

Record the exact starting commit.

Claude is completing integration, educational content, recordings and the permanent testing infrastructure.

Codex B is independently improving the learning engine on codex-learning-repairs.

Your responsibility is engineering reliability, integration defects, technical performance, unexpected interactions and weaknesses in automated verification.

Do not duplicate their assignments.

You may modify relevant production code within your isolated branch to repair confirmed engineering defects.

Never modify another worker's checkout, push to another branch, publish, force push or merge into shared branches.

Use synthetic profiles and disposable storage exclusively.

No spending, new recordings, new artwork or unnecessary vocabulary changes.

Read:

- CLAUDE.md
- docs/PALABRA-BIBLE.md
- docs/FINAL-JOB.md
- docs/QUALITY-JOB.md
- docs/FINAL-REVIEW.md
- docs/final-review/register.tsv
- quality/README.md

Read all five centralized repair reports on:

origin/codex-repair-reports
docs/repairs/<worker-branch>/REPORT.md

Original worker branches:

codex-test-1
codex-test-2
codex-test-3
codex-test-4
codex-test-4b

Also read Codex B's educational report on:

origin/codex-independent-B
docs/INDEPENDENT-B.md

Save this assignment as docs/ENGINEERING-A-JOB.md.

Maintain your progress in docs/ENGINEERING-A.md.

Reread both after context shortening.

════════════════════════════════════════
2. UNDERSTAND THE MACHINE
════════════════════════════════════════

Before modifying behavior, understand how the application connects:

- Startup and loading.
- Player selection.
- Saving and restoration.
- Browser storage and fallback storage.
- Lessons and learning history.
- Gameplay and input.
- Rewards and purchases.
- Equipment and progression.
- Audio scheduling.
- Picture loading.
- Offline operation.
- Service-worker updates.
- Testing and regression protection.

Trace representative complete journeys through these systems.

Identify shared state, duplicated responsibilities, asynchronous operations, assumptions about timing and opportunities for inconsistent data.

Preserve successful architecture.

Do not undertake a broad rewrite unless evidence establishes a genuine need.

════════════════════════════════════════
3. FIRST INVESTIGATION — INTEGRATION INTEGRITY
════════════════════════════════════════

Independently reconcile the workers' final intended repairs against the integrated application.

Look for:

- Missing fixes.
- Overwritten changes.
- Incorrect conflict resolutions.
- Repairs undone by another implementation.
- Generated assets reverting to older versions.
- Changes present in source but absent from the delivered application.
- Broken dependencies between independently repaired features.
- Reports referring to obsolete builds.
- Previously functioning features accidentally removed.

One known discrepancy:

Worker 2 ultimately reported 29 verified repair groups. An earlier integration register contained only 28.

Determine whether every repair, including the final armor-feedback change, has actually been incorporated.

A commit appearing in Git history is insufficient proof.

Verify the resulting behavior.

Concentrate on functions changed by multiple workers and the interactions between those functions.

Repair confirmed integration defects within your scope.

════════════════════════════════════════
4. FIND THE HARDEST TECHNICAL BUGS
════════════════════════════════════════

Investigate situations ordinary successful gameplay rarely exercises.

A. TIMING AND RACE CONDITIONS

- Two actions finishing almost simultaneously.
- Delayed responses arriving in the wrong order.
- Rapid taps during transitions.
- Previous questions receiving late input.
- Audio continuing into another activity.
- Incorrect pictures arriving after the question changes.
- Movement controls remaining active after interruption.
- Reward animations competing with navigation.
- Delayed saves overwriting newer progress.

B. UNEXPECTED ACTION SEQUENCES

Test equivalent actions in different orders.

Examples:

Lesson → Game → Hint → Reward → Reload.

Purchase → Equipment → Switch player → Restart.

Victory → Storage pressure → Second tab → Reopen.

Offline → Progress → Reconnection → Restore.

Rotate → Answer → Background → Resume.

Investigate failures appearing several actions after their original cause.

C. INTERRUPTION AT CRITICAL MOMENTS

Interrupt important transactions:

- Immediately before starting.
- During processing.
- During animation.
- After visible confirmation.
- Before durable storage completes.

Compare outcomes after reopening.

A visible success that disappears after reopening is a failure.

D. UPDATE AND CACHE INTEGRITY

Test returning players with older installed versions.

Verify:

- Corrected pictures and recordings actually arrive.
- Old cached application files cannot override new behavior.
- Updates preserve player data.
- Interrupted updates recover correctly.
- Offline operation remains consistent.
- The displayed build matches the intended version.

E. BOUNDARIES AND EXTREME CONDITIONS

Investigate:

- Empty collections.
- Maximum inventory.
- Zero remaining coins.
- Final lives.
- Last question and final answer.
- Last available vocabulary item.
- First and final levels.
- Completed journeys.
- Maximum player profiles.
- Very long saved histories.
- Date changes and unusual time sequences.
- Repeated restoration.
- Very small and unusually wide screens.

Prioritize cases with significant potential impact.

Do not brute-force millions of meaningless combinations.

════════════════════════════════════════
5. PERFORMANCE AND TECHNICAL QUALITY
════════════════════════════════════════

Look for problems that accumulate during real use.

Measure representative repeated sessions involving gameplay, lessons, rewards, navigation and interruptions.

Investigate:

- Memory growth.
- Accumulating event listeners.
- Unnecessary animation loops.
- Background activities continuing after exit.
- Unreleased audio resources.
- Duplicate network requests.
- Slow transitions.
- Increasing save times.
- Input latency.
- Frame-time spikes.
- Excessive canvas rendering.
- Unnecessary processing while idle.
- Growing storage requirements.

Distinguish ordinary caching, temporary resource use and genuine continuing deterioration.

Use comparable before-and-after measurements.

Repair demonstrated performance problems without reducing visual quality, animation, audio, educational content or gameplay.

Do not optimize functioning code without measurable benefit.

════════════════════════════════════════
6. CHALLENGE THE PERMANENT TESTING SYSTEM
════════════════════════════════════════

Claude has introduced:

npm run check:quick
npm run check:full
npm run check:deep

Investigate whether this system can genuinely prevent historical defects from returning.

Do not unnecessarily duplicate Claude's full test executions.

Inspect test selection, dependencies, assertions, coverage accounting, execution and failure reporting.

Create at least 12 realistic controlled defective examples inside disposable experimental copies or fixtures.

Include:

- Missing expected level.
- Duplicate results concealing missing coverage.
- A game defeat reported as completion.
- An outdated application build.
- A button covered by another element.
- A misleading saved reward.
- Missing or incomplete audio.
- Incorrect rendered artwork.
- A previous visual approval surviving an invalidating change.
- A shared source change that should trigger additional checks.
- A browser test terminating unexpectedly.
- A test returning success without exercising its intended behavior.

Use actual relevant testing mechanisms to determine whether they detect the defects.

Test corresponding correct examples to measure false alarms.

Do not merely pass incorrect values into an equality function.

The critical question is whether the complete testing process notices the wrong behavior.

Develop additional regression checks for uncovered technical risks.

Keep your additional tests within:

scripts/inspect/independent-a/

If Claude's existing testing infrastructure requires correction, implement and validate the proposed repair in your isolated branch as a separate, clearly identified commit for Claude to review.

Do not weaken existing checks or make failures disappear by reducing coverage.

════════════════════════════════════════
7. FIRST REPAIR ROUND
════════════════════════════════════════

Repair every confirmed engineering defect within your scope.

For each repair:

1. Reproduce the original problem.
2. Understand its underlying cause.
3. Search for every affected implementation.
4. Create regression protection.
5. Implement the repair.
6. Repeat the original reproduction.
7. Verify adjacent functionality.
8. Challenge the repair with different inputs and timing.
9. Compare before and after evidence.
10. Commit and push the verified repair.

One discovery triggers a system-wide investigation.

A local workaround is insufficient when the real cause is shared.

Protect existing player progress, educational rules, controls, rewards, artwork, animation, sound and gameplay.

Do not solve defects by removing features.

Do not simplify games or reduce difficulty to make tests pass.

Preserve file compatibility and valid historical saves.

If a problem belongs to Codex B's active learning-engine assignment, provide exact technical evidence and a proposed repair without duplicating B's implementation.

════════════════════════════════════════
8. SECOND INVESTIGATION — MANDATORY
════════════════════════════════════════

Once your first repairs are complete, freeze the revised version.

Conduct a fresh second investigation of the entire engineering and integration scope.

Do not simply rerun your original tests.

Challenge your own assumptions and implementation.

Ask:

- What did my repairs unintentionally change?
- Which previous defects can return through a different route?
- What happens under an event order I did not initially consider?
- Does an old save still function after these repairs?
- Can conflicting actions still produce inconsistent outcomes?
- Do the visual state and persistent state always agree?
- Can a player become stuck without producing an error?
- Can a test still claim success incorrectly?
- Did any improvement reduce responsiveness or enjoyment?
- Are there important scenarios nobody previously considered?

Use different random seeds, alternate timing, different action sequences, different player histories and different screen orientations.

Investigate previously untested interactions and boundaries.

Review Claude's latest integrated changes.

If available, review Codex B's latest completed learning improvements for technical integration risks.

Do not reperform B's educational research.

Use independent disposable comparisons where necessary.

You have freedom to discover additional engineering improvements beyond this assignment.

Identify at least five previously overlooked technical risks or improvement opportunities.

Investigate the highest-value ones.

Do not invent defects to satisfy a quota.

════════════════════════════════════════
9. SECOND REPAIR ROUND
════════════════════════════════════════

Repair the additional confirmed defects discovered during the second investigation.

Implement worthwhile additional improvements when their benefit can be demonstrated.

Verify that the new repairs preserve:

- Original successful behavior.
- First-round improvements.
- Other workers' accepted repairs.
- Existing saved progress.
- Educational integrity.
- Gameplay responsiveness.
- Visual quality.

Compare significant changes against both the original baseline and first repaired version.

If a proposed improvement creates an unacceptable regression, refine it or reject it.

Do not finish by simply providing another list of repairable problems.

════════════════════════════════════════
10. FINAL CONFIRMATION
════════════════════════════════════════

Freeze your final candidate.

Run:

- Type checking.
- Production build.
- Relevant permanent quality checks.
- All newly added regression protection.
- Original failure reproductions.
- Applicable gameplay and application contracts.
- Save migration and compatibility checks.
- Relevant performance comparisons.
- Representative real browser interactions.

Verify the actual served version.

Use WebKit and Chromium for applicable browser-specific problems.

Check portrait and landscape.

Visually inspect repaired player-facing behavior.

For critical defects require at least three successful independent post-repair reproductions under relevant conditions.

For intermittent failures compare multiple trials and report actual rates.

Check whether Claude has subsequently repaired any overlapping issues.

Identify exactly what still needs to be incorporated without overwriting newer work.

Perform one final targeted confirmation pass covering your repairs and affected dependencies.

════════════════════════════════════════
11. EFFICIENCY AND STOPPING RULES
════════════════════════════════════════

Work intelligently and continuously.

Do not waste time repeating completed investigations.

Reuse existing reliable automation.

Test affected functionality immediately after a repair.

Group related changes.

Use inexpensive automated screening before deeper browser testing.

When many features share one implementation, investigate the shared mechanism thoroughly and run lightweight compatibility checks across its consumers.

Do not repeat the entire family-year simulation, full illustration audit, complete recording inventory or every ordinary level victory unless a specific engineering change requires it.

Claude owns comprehensive release acceptance.

Use compact logs and preserve meaningful evidence.

After three materially different unsuccessful approaches or 20 minutes blocked, document the obstacle and continue independent work.

Return later when additional information becomes available.

Commit and push meaningful verified improvements regularly.

Do not impose an arbitrary deadline that prevents the required second investigation.

Do not start unlimited additional investigation cycles.

Required sequence:

FIRST INVESTIGATION
FIRST REPAIRS AND VERIFICATION
SECOND INDEPENDENT INVESTIGATION
SECOND REPAIRS AND VERIFICATION
FINAL CONFIRMATION
STOP

════════════════════════════════════════
12. DELIVERABLES
════════════════════════════════════════

Maintain:

docs/ENGINEERING-A.md
scripts/inspect/independent-a/
docs/independent-a-evidence/

Include:

- Exact starting and final commits.
- Worker versions reviewed.
- Missing and overwritten repairs.
- First-round discoveries and verified repairs.
- Second-round discoveries and verified repairs.
- Performance measurements.
- Deliberate failure examples and detection results.
- Permanent regression improvements.
- Production files changed.
- Outstanding dependencies and limitations.
- Integration conflicts requiring attention.
- Exact instructions for Claude.

Provide a comparison table:

Original version | First repairs | Final version

Keep changes related to Claude's permanent testing infrastructure in separate commits so he can review them independently.

Do not claim that your isolated repairs are already incorporated into Claude's production candidate.

════════════════════════════════════════
13. DEFINITION OF FINISHED
════════════════════════════════════════

You are finished when:

- Every major engineering investigation has been completed.
- Every accessible confirmed defect has been repaired.
- The first repaired version has been verified.
- A complete second investigation has been performed.
- Additional confirmed defects have been repaired.
- The testing system has been challenged with realistic incorrect examples.
- Existing features have been preserved.
- Material regressions have been investigated.
- Remaining limitations are honestly documented.
- All work has been pushed to codex-independent-A.

Tell me in simple language:

1. What the previous workers missed.
2. What Claude's integration missed.
3. What you repaired.
4. What you discovered during the second investigation.
5. Whether the permanent testing system can be trusted.
6. What became faster or more reliable.
7. Whether anything could still cause lost progress.
8. What Claude must incorporate.
9. Your final tested commit and report link.

Do not merge or publish.

Then STOP.

FINAL DIRECTIVE

You are responsible for finding problems that are easy to miss, difficult to reproduce and expensive to discover after release.

Be innovative, thorough and efficient.

Make Palabra more dependable without making it less enjoyable.

Every confirmed defect you repair should leave behind protection against its return.

Begin now.
