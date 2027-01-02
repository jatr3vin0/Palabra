# What a person has to look at, read or hear

A machine finds a missing picture. It does not see that a picture is ugly, that a sentence sounds like a book, or that a game is dull. This list is short on purpose. **Only what was changed is looked at again**: what was not touched keeps its approval.

Who looks writes it down (name, day, what was seen). Without that line the checks stay red (`REVIEW`).

### H01 Pictures of words
When: `approved-pictures` says REVIEW. How: `node quality/look.cjs <words>` shows them on a real card. Does a child who does not know the word say this word? Is the thing that is meant the biggest thing in the picture ("piedra" was once a hand with a pebble)? Is an amount right (count it)? Does the arrow touch the right thing? No letters in the painting, no stains, no blurred edge.
Then: `python3 quality/approve.py add pictures <words> --by <who> --saw "<what is to be seen>"`

### H02 Spanish
When: `approved-words` says REVIEW. Mexican Spanish first, words of everyday life, no word that is rude in Mexico, meaning and example with the same sense, "tú" for children.
Then: `python3 quality/approve.py add words <words> --by <who> --saw "meaning and example read"`

### H03 Recordings
When: recordings were made again. The machine has listened to every one (strong syllable, whole ending, right word). A person hears 20 of the new ones and all new words of stops 1 to 3: does it sound like a friendly Mexican voice, not like a machine, is nothing in front, is nothing cut off?
Then: write name and day in the table below.

### H04 How the screens look
When: `screens` says REVIEW: a page, a game or a road looks different from its approved picture. `.quality/review/screens-p.jpg` (upright) and `screens-l.jpg` (sideways) show the approved picture and today's side by side. Is it nicer or equally nice? Is everything readable, nothing covered, no empty plate, nobody without a head?
Then: `node quality/screens.cjs accept <names> --by <who> --saw "<what is new>"`

### H05 A real iPhone
Before every release, ten minutes, on a real iPhone, upright and sideways, with sound: open the address in Safari and do what the page "Pon Palabra en tu pantalla de inicio" says (does every step look like the phone? Apple moves these buttons: `HomeApp.tsx`), open from the home screen, open the big map and leave it open for one minute, open the missions and leave them open for one minute (both once took up to 14 GB of memory in the iPhone engine of the test computer, F-42; nobody has measured a real iPhone: the game must not close or start again by itself), first lesson, first road, one game with buttons, one with dragging, a phone call in the middle, sound switch off and on, flight mode, close and open again. No computer has the real Safari, the notch, two thumbs at once or a call.

### H06 Is it fun?
Before every release: a child plays 20 minutes without help. Where does it stop, ask, or look away? Which game does it choose again? The next day, without the game: hold up a real apple or spoon and ask for its name, say "salta", say "yo tengo" and see who holds the thing. Pointing is a good answer too. No help, and stop when the child wants to stop.

### H07 3D campaigns

B279–B283. Pending on hardware. Run the three [phone sets](../docs/WORLDS.md) on the same iPhone 7. Try a level from each set without help, then play a neighbour. Name what the hands did differently. In Maze compare 1, 4 and 12 and find a switch before the key. Try a missed turn and a jump along the cliff. Chase a boost strip and touch gravel in Race. Pass the fire empty and return with water. Check whether a child can see when to steer, jump, wait or deliver. Inspect the remaining mission pairs from the field guide before judging the whole campaign.

B273–B276. On the iPhone 7, replay `?prueba=6` and then try the courses by hand. Compare a glancing wing hit with a near miss and a shield block. Verify that the impact starts at contact, the response matches the hit and the next danger remains visible. Check that a bumper hit slows the car, leaves both cars on the track and costs ground. Compare release times at the vine, log and spring leaf. Check the leap, fall, splash and return at the last perch in both sets of armor. Turn corners with a thumb and find the key and exit in two successive rooms. Verify no scenery appears on the road or covers a target. Record comfort and visual clarity separately from the timing table.

On the branch preview compare each adjacent pair from 1–2 through 14–15 for all 18 games. Cover the number. Record the change in movement, what the player does in response, the ambush warning, the counter and the boss. Reopen any pair explained only by colour or speed. Include a new reader and a pre-reader, then repeat on the faster setting. Check the gold star, the action prompt, avoiding bombs and finding the boss target. Flag blind sweeps, steep difficulty jumps and any repeated tactic that wins without attention. On the iPhone 7, a newer phone, tablet and laptop, play through the lesson and rotate at four choices. Record the result panel with `fps=1`, especially the radio onset row. Include actual comfort, stalls, clipping and replay interest. Simulation wins cannot close this review.

### H08 Returning to a 3D mission

Dress the girl and boy differently on one device. Check their portraits and moving figures. Try a level-one flight and follow a guardian using only the voice and the marker. Try the shield and power choices. Drag to a painting and try one wrong choice. Take a real call during a question, then force a page reload. Compare the pilot, armor, question, picture order and score after Seguir. Close the app during the chest reveal and confirm the same prize appears once. Check the boulder, plane, wall and ice ledge on both phone orientations.

## Written down

| Day | What | Who | What was seen or heard |
|---|---|---|---|
| 29 Dec 2026 | H01 all 3,938 pictures | worker 1 without knowing the words, final review the criticised and the new ones | quality/approved/pictures.tsv |
| 29 Dec 2026 | H01 all 3,938 pictures once more, small as on the card | final review | "piedra" and "mano" changed, nothing else found |
| 29 Dec 2026 | H02 all 5,010 words | worker 5, worker 1, final review the changed ones | quality/approved/words.tsv |
| 31 Dec 2026 UTC | H04 station 12 | campaign worker, screenshot inspection | Compared upright and landscape with previous pictures. Saw the landscape button cut off and checked the repair at 667×320, 741×323, 375×548 and 393×750. Device checks remain open. |
| 31 Dec 2026 UTC | H04 Galerías de ámbar | Codex worker, screenshot inspection | Compared both orientations with the prior build. Amber, slate and crystal mark the different dig speeds. The house at the junction matches casa. The character, passages and controls remain clear. Also reviewed the level 10 screens. |
| open | H05 a real iPhone | Jorge | |
| open | H06 a child | Jorge | |
| open | H05 painted commands | Family | Check four moving answer cards on iPhone 7 and check both painted children with the word covered. |
| 1 Jan 2027 UTC | H05 camina and corre | Codex, browser frames | Both children cross four phone-sized cards. Compared all walk poses on navy and white. The walking feet stay within one rendered pixel of the baseline and the girl keeps her braid. Physical iPhone and child recognition remain open. |
| 1 Jan 2027 UTC | H05 action cards | Codex, browser frames | Compared the 14 requested actions on white and navy for both pilgrims, including mouth and ear contact, the car stopping before a barrier, the puzzle and corrected sum. The explosion is alone. Reviewed the new poses without captions. A physical iPhone and child identification are still open. |

### Painted action recognition (B322, B323)
Use the exported loops at card size with the key hidden. Record the first description before revealing the scene. Count an uncertain answer, a backwards action, or a different meaning as a miss. Recheck both children and the full phrase in context. In particular distinguish asking, explaining and answering, putting on a coat, comforting versus helping up, going to bed versus fainting, and celebration versus a simple jump. Check hand and face contact and the check mark on a real phone. A rendering pass cannot certify recognition.

B324. Check the question mark and green check on both pilgrims. Watch both turns in a conversation. In habla the second child changes the picture. In repite the second child copies it. Check the choice pairs in action-lines.mjs with the words covered.

### Card meanings and contact (B326, B327)

Before revealing labels, record which action is most obvious in each loop. Use the five acceptance rules in docs/ACTION-CLIPS.md. Check the sprout, taller child, expanding leaves, opening flower and leak separately. Watch for a steady ruler, a paw-sized dressing on the correct leg, a missing then rolling wheel, a wet paddle, morning rooster versus overhead sun, a real embrace, and one clear speaker. Check that the same child stays in each frame. Words needing context remain recorded in the inventory. Ask a child for the first description separately from the automated checks.

### Painted continuity · B328

Play both children at phone card size and check the actors, animals and props through each change of pose. The same girl runs left and peeks above the barrel for 1.5 seconds. Check that the tree and the seeker stay still and that both eyes read clearly. Look through the wheel on light and dark backgrounds. Only the raised front paw gets gauze. Check the fur with both light and dark player skin tones. Browser emulation cannot establish physical iPhone 7 legibility.

**B294 · 1 Jan 2027 · Codex** — Inspected the Flight 1 checkpoint in Chromium at 375 × 548. The hand points inside the gold ring. The shield counter starts at 0/3 alongside the timer. The green confirmation shows 3/3 before the next question. Physical iPhone testing remains open.

**B306–B308 · 1 Jan 2027 · Codex** — Compared WebKit captures of the swamp and the castle at phone and tablet sizes. The map keeps the lamps by the stop and shows a separate play triangle and Jugar. IZQUIERDA reads left to right. The 16 letters of electrodoméstico fit together on the short landscape screen. The game accepted each solution. Open for family testing on a physical device — can a child choose the next activity unaided and turn the narrowest wheels?
