# Deepcore Blocks: full audit (Claude, 2026-11-24, v2.9.2)

## How this was done

- **Code:** read every source file (`src/data.js`, `core.js`, `meta.js`, `maps.js`, `analytics.js`, `config.js`, `index.html`) and every gameplay section of `src/game.js` (state, dealing, placement, specials, potions, banking, cave-ins, Craft, saving, day changes, map, Core, drag, tutorial, render loop, sounds). The procedural pixel-art drawing code was skimmed, not line-read.
- **Play:** played the game in a browser from a reset save at 390×844 (iPhone 14 class), 375×667 (iPhone SE / mini class) and 844×390 (phone in landscape): home, the map tour, the hands-on tutorial, board 1-1 to the first star, hauling out, the results card, Slate and Magmastone boards, the pause card, the Guide (all tabs, full text), a cave-in with Lucky Dodge, Craft, the map mid-run.
- **Copy:** every dialog, toast, banner, tutorial card and Guide paragraph.
- **Balance and tests:** the simulator bots, the star lines, the balance test and all 21 test suites, judged on what they actually prove.
- **Decisions:** the decision log (DECISIONS.md) and the design rules in CLAUDE.md.

**Reliability note:** part of the browser session ran in a hidden pane, which slows animations and frame timing. Three visual observations that could have been caused by that are left out. Everything marked **Confirmed** was reproduced or read directly in the code; **Likely** means the code shows the cause but I couldn't reproduce it here.

**Severity:** **Critical** = loses players' progress or blocks the store release. **High** = wrong behaviour players will hit, or a serious quality or trust problem. **Medium** = clearly worse experience or a misleading detail. **Low** = polish, dead code, minor inconsistency.

---

## The 15 that matter most

| # | Finding | Sev | Area |
|---|---|---|---|
| 1 | Progress can be wiped: browser storage only, no persistence request, no cloud save; Safari can delete it after 7 days without a visit | Critical | Saves |
| 2 | Closing the app during a celebration leaves a tray slot empty for the rest of the board (and can lose the All Clear bonus) | High | Bug, confirmed |
| 3 | "Reset all progress" fires on two taps of the same button, with no dialog and no undo | High | Data safety |
| 4 | The paid Hint ignores the NEXT piece, so it can steer you into a cave-in; it also ignores scoring | High | Gameplay |
| 5 | On small phones the board shrinks to ~26pt cells, barely bigger than the tray pieces | High | Layout |
| 6 | One board has four different names, and three different "points" numbers appear for it | High | Trust |
| 7 | False or stale text in the game: "12 placements" on every board banner, a Guide that contradicts itself, tutorial lines I broke in 2.9.2 | High | Copy |
| 8 | The board screen redraws everything 60 times a second forever, rewrites DOM every frame, and runs a heavy search on the main thread after each drop | High | Performance |
| 9 | Animations are counted in frames, not time: they run twice as fast on 120 Hz iPhones | Medium | Feel |
| 10 | Balance numbers come from bots that never look at NEXT and never use specials; the real play data in analytics has never been used | High | Balance |
| 11 | No tests run on a different date, on a real device, at real speed, or compare screenshots; error reports go to analytics and nobody watches them | High | Process |
| 12 | Analytics on by default (opt-out), the audience includes kids, no privacy policy in the app | Critical for stores | Compliance |
| 13 | Tutorial: 16 reading cards around 3 scripted moves; the second tour interrupts the first line clear | Medium | Onboarding |
| 14 | The most frequent reward sound is out of key with the music; the Blast "boom" is below what phone speakers can play; iPhones get no haptics | Medium | Sound |
| 15 | The Core's final score adds ore value, contradicting the rule that mining never gives points; the Guide says both | Medium | Design consistency |

---

## 1. Bugs

| ID | Sev | Status | What happens | Evidence | Fix direction |
|---|---|---|---|---|---|
| B-01 | High | Confirmed | Switch away from the app during an All Clear, Blast or special celebration, and the phone closes it in the background: the resumed board has one tray slot empty for good. After three more placements the tray was still `[empty, piece, piece]`. The All Clear bonus is added after the animation, so it can be lost too. | Save on `visibilitychange` (game.js:1889) writes the board while `place()` is mid-await, with `pieces[i]=null` and the refill not yet done (game.js:1192). Reproduced by saving mid-celebration and restoring. | Never save a half-applied placement: apply score, refill and NEXT before any animation and animate afterwards; or save only when `busy` is false; or repair null slots on restore. |
| B-02 | High | Confirmed | A Hint can recommend a move that makes the arriving NEXT piece unplaceable. | `rankMoves(lo,hi,pieces…)` gets only the tray (game.js:2420); the dealer's promise is tray + NEXT. | Include NEXT in the solvability check; value combos, streaks and All Clear setups. |
| B-03 | High | Confirmed | Reset wipes everything on a double tap. | game.js:1970: first tap arms it, second tap within 4 s erases. Every other destructive action uses a dialog. | A dialog with a typed or held confirmation, plus a last-chance save code. |
| B-04 | Medium | Confirmed | A board started from a cleared board's card silently throws away another board in progress, including its unbanked haul. | Card go-button → `clearBoardSave(); startBoard(i)` (game.js ~2214); only a small note says "Starting this board ends your run on 3-2." | Ask first, naming the haul that will be lost. |
| B-05 | Medium | Confirmed | Every board's opening banner says "12 placements" (15, 21…), a limit that doesn't exist since endless boards in 2.4.0. | game.js:999 prints `deals*3`. | Remove it, or show something true (the star line). |
| B-06 | Medium | Confirmed | Brewing table costs are never underlined as "also needed for the next tools", but potions with the same cost are. | `craftRow(brewIcon, …)` is called without the `warnTool` argument (game.js:1593). | Pass it; better, replace underlines (see UX). |
| B-07 | Medium | Confirmed | Tutorial skip dialogs say "replay it from the Guide or Settings"; it moved to Home in 2.9.2. The board tour says "Hint shows a good move for 5 coal"; it's now 5/10/20. My regressions. | game.js:2441, the coach skip dialog, game.js:2491. | Fix the text; add a stale-string check to the tests. |
| B-08 | Medium | Confirmed | The map shows a cleared board's points as the banked total (score + clear bonus + star bonus), not the score seen on the board and the results card. | Card note uses `dayState.scores[i]` = `pts` from `bankBoard`; the results card shows `score`. | Show the breakdown on the results card and use one number everywhere. |
| B-09 | Medium | Confirmed | A cleared board with no stored stars is displayed with 1 star. | `(dayState.stars||{})[i]||1` (game.js:2208). | Show what's stored; fix the data. |
| B-10 | Medium | Confirmed | The cart ignores taps while the score counts up (2.9.2), with no feedback. It looks broken for up to a second, longer at low frame rates. | `if(shown!==score) return;` in the cart handler. | Accept the tap and act when the count settles, or snap the count. |
| B-11 | Low | Confirmed | The Guide lists "Belt slot 2 · Costs:" with nothing after it. | Guide crafting list renders an empty cost for star-gated slots. | Show "24 stars this run". |
| B-12 | Low | Confirmed | The name you enter "for the record" is stored in a list of the last 10 runs that is never shown anywhere. | `life.hall` written at game.js:2291, never read. | Show it, or drop the field. |
| B-13 | Low | Confirmed | After the Core, music stays off until the next tap. | `stopMusic()` in `openCore`; restart only via `unlockAudio`. | Restart on Home. |
| B-14 | Low | Likely | Changing day while a board is open changes its ore budget mid-board. | `boardDef` cache key includes the day and that day's boost. | Freeze the board's parameters at start. |
| B-15 | Low | Likely | Countdown off by an hour on daylight-saving change days. | `msUntilReset` assumes 86,400-second days (meta.js). | Compute from the next Pacific midnight. |

Not found: the "tray piece changes during an All Clear" report. In testing the tray itself never changed; what appears is the NEXT piece filling the emptied slot (2.9.2 now animates it from the NEXT box). The "stars higher than the cart showed" report most likely comes from the map keeping a board's best stars through a missed-day drop. Neither is proven.

---

## 2. Saves, data and platform risks

| ID | Sev | Finding | Evidence | Fix direction |
|---|---|---|---|---|
| D-01 | Critical | All progress lives in `localStorage` only. Safari can delete script-written storage for a site after 7 days of Safari use without visiting it, unless the game is installed to the Home Screen. There's no `navigator.storage.persist()` request and no cloud copy. Save codes are manual and easy to ignore. | game.js:1832-1840; no `persist` anywhere. | For the store build: native storage plus iCloud / Play Games cloud save. For the web build now: request persistence, nudge a backup code, warn Safari users plainly. |
| D-02 | Critical (stores) | Analytics are on by default (opt-out). Events include language, time zone, referrer and screen size. The game is meant for families (F-29), and kids' and EU rules expect opt-in. There's no privacy policy link in the app. | analytics.js (`enabled()` = key set and not opted out); Settings toggle defaults on. | Opt-in, or anonymous aggregates only; add a privacy policy; decide the age rating before the store work. |
| D-03 | High | JavaScript errors are already sent to analytics (`js_error`), but nobody watches them. The weekday crash in 2.9.0 would have shown up within hours. | analytics.js error listeners. | A daily check or alert on `js_error`, and the app version on every event (already there). |
| D-04 | Medium | Local development (`npm start`) sends real analytics events; only the tests block them. | config.js has one key for every environment. | Turn analytics off on localhost. |
| D-05 | Medium | The "day" is Pacific time for everyone: it flips at 9:00 in London and 17:00 in Tokyo. The missed-day rule and boosts follow it, and it's only explained as "(Pacific time)" in the Guide. | `PACIFIC` formatter (game.js:330), meta.js. | Use the player's local day, or explain it where it matters. |
| D-06 | Medium | Landscape on notched iPhones: only the forge overlay respects the left and right safe areas, so the board sits under the notch or rounded corner. | styles.css: `safe-area-inset-left/right` appear once, in `#forgeMoment`. | Pad the app container with all four insets. |
| D-07 | Low | Every placement writes the board (including a full undo copy), the profile and the lifetime stats to storage. | `saveBoard` and `saveProfile` at the end of `place()`. | Save on pause, background and board end, plus a throttled autosave. |

---

## 3. Gameplay and balance design

| ID | Sev | Finding | Why it matters |
|---|---|---|---|
| G-01 | High | Balance and star lines are set by bots that never look at NEXT, never use specials, potions or hints, and use a one-step heuristic. The "typical" bot was calibrated against one tester's report back in v0.3.0. PostHog already records every board's score, placements, stars and cave-ins, and none of it has been used. | The real star distribution is unknown. You got 162 of 168 stars; the typical bot gets 2 stars on 2-12% of boards and 3 stars on about 0%. One of the two is badly off, and the economy, belt-slot thresholds and pacing all hang on it. |
| G-02 | High | All Clears stop entirely below Slate, even for the best bot (measured: Forest 25-43% of boards, Limestone 5-10%, Slate 0-3%, Granite on 0%). | Dealer help fades with depth (`assistOf`), big pieces get more likely, and a quarter of pieces carry no promise. Already in the 3.0 plan (I-57). |
| G-03 | High | The deeper Casual layers get easier "grace" (12 → 21 guaranteed placements) to make boards last long enough for the rising star lines. Challenging's lines were lowered to keep it winnable, so its numbers look easier than Casual. | Already decided for 3.0 (I-56). Listed so the root cause is on record. |
| G-04 | Medium | Potions cost points: Luck -150, Protection -250. Drinking the potion you crafted to save a board can drop you under a star line. | It punishes the crafting loop the game is built around. Nobody expects a potion to lower their score. |
| G-05 | Medium | The third star force-ends the board. A skilled player on a clean board is sent home exactly when the haul is best. | It removes the "push your luck" decision for good players. Worth deciding on purpose. |
| G-06 | Medium | Replaying any cleared board, even F-1 in a minute, counts as "played today", so the missed-day rule only punishes people who forget, not people who skip effort. | The rule causes frustration without doing the job it was meant to do. Already a question for F-20. |
| G-07 | Medium | Daily boosts of +5% gems or +5% Fossils and Treasure can't be noticed: about 0.40 → 0.42 emerald a board, 0.60% → 0.63% specials per piece. Even +10% ore is about one coal a board. | The home screen promises something no player can feel. Make boosts noticeable (for example double a resource) or drop them. |
| G-08 | Medium | Two cave-ins on a board in a day make that board's dealer easier for the rest of the day, replays included. | A small farming exploit. |
| G-09 | Medium | The final score at the Core adds the value of every ore mined (52,298 of your 496,778), although since 2.0.4 "mining gives resources, never points". The Guide states both rules on different tabs. | Contradicts the scoring philosophy and confuses players. |
| G-10 | Low | Fossils and Buried Treasure overwrite a random cell of the piece, which can be an ore cell that was just dealt (the ore is lost silently). | Small economy leak. |
| G-11 | Low | The Hint and the "Perfect!/Great fit!" praise use different rules (the praise includes NEXT, the Hint doesn't). | Inconsistent judgement of the same move. |
| G-12 | Low | Rank is reached without trying (Core Master at 750k lifetime points, one run is about 500k). It's hidden since 2.9.2, but the code remains. | Already deferred to miner levels (F-29). |

---

## 4. Layout and UX

| ID | Sev | Finding | Evidence | Fix direction |
|---|---|---|---|---|
| U-01 | High | Small phones (375×667): fixed-height chrome (header 44 + score 63 + strip 52 + belt 68 + cart 36 + tray 114) leaves a ~210pt board with ~26pt cells, barely larger than the 20pt tray cells and far under the 44pt touch guideline. The spec test checks only that nothing is clipped. | Screenshot at 375×667; `layout()` in game.js; tests/spec.mjs. | Design the board first and let the chrome flex or collapse; this is the core input in a drag game. |
| U-02 | High | One board, four names: map "S-2", board card header "Slate Caverns · Board 3-2", card title "Slate Caverns board #2", board header "Board #2", Continue button "Continue board 3-2", the tour's "Start board 1". | `boardLabel` (numeric), `boardTag` (letter), `boardName`. | One naming scheme everywhere. |
| U-03 | Medium | The tutorial is 8 map cards, then 3 scripted moves, then 8 board cards: 16 reading steps before real play. The card jumps between top and bottom, so "Next" moves every step. The board tour starts during the first line-clear celebration. During the hands-on part, the instruction box covers the score row, NEXT and the stars. | Played from a reset save. | Teach by doing: one action, one line, at the moment it matters. The 3.x tutorial rework should start from this. |
| U-04 | Medium | First map visit: four zero counters (Stars 0/168, Placements 0, ★ 0/24, "0 placements ›"); a glowing Craft button with nothing craftable; locked belt slot 2 glowing "+" for a player with 0 of 24 stars; the lower half of the screen black. | Screenshot. | Hide what can't be used yet; reveal it as it becomes relevant. |
| U-05 | Medium | Home on first visit offers both "Play" and "Tutorial" (Play starts the tour anyway), and the install banner appears before the first board with the same weight as Play. A returning player sees no progress on Home. | Screenshot. | One clear call to action; ask for install after a good moment (first tools forged). |
| U-06 | Medium | The results card leads with a three-line instruction paragraph every time ("Continue to keep your haul and stars, or retry for more stars: a retry starts over…"). The earned stars are a tiny row, repeated in three boxes below. RETRY has nearly the weight of CONTINUE. The clear bonus and star bonus that get banked are never shown. "Cave mined!" is used even when you simply left at 1 star. | Screenshot; `showResult`. | Stars and haul big, one primary action, explanation only the first time. |
| U-07 | Medium | The cave-in screen shows the failed board's score in big type, plus a scolding paragraph ("…next time, haul out with the mine cart before it gets risky…"). | `showOver`. | Show what was lost and what's safe; one short tip. |
| U-08 | Medium | Every craft asks "Craft Star Drill? It goes on your belt. Yes / No", even for cheap consumables; the toast afterwards already reports the cost. | `tryMake`. | Craft on tap with an undo, or confirm only expensive or tool-slowing items. |
| U-09 | Medium | The Hint button is greyed out on the first boards (no coal yet) with no explanation. | First boards of the Forest. | Explain on tap, or give a free first hint. |
| U-10 | Medium | The map's layer label carries the name, "★ 4/24" and a "placements ›" chip. Two of the 8 tour cards explain placement counts, a statistic with no gameplay use. | `buildMap`, `mapTour`. | Drop placements from the map and the tour. |
| U-11 | Medium | Long instructional first-time tips appear as toasts (5.2 s, at the bottom, over the tray). They vanish mid-read and can't be recalled. | `toast(...)` calls with tips. | Inline hints next to the thing, kept until dismissed or acted on. |
| U-12 | Low | The pause card's "Map" button uses an exit-door icon. | `openPause`. | A map icon. |

---

## 5. Copy

| ID | Sev | Finding | Examples |
|---|---|---|---|
| C-01 | High | Machine-sounding style. Dozens of strings join two clauses with a colon, and many add a cheerful filler opener. This is the "generic AI prose" you noticed. | "Finish the board to keep them: they forge your next tools." · "This is your belt: the special items you carry…" · "It is gone for good: its ore is not refunded." · "Heads up:" · "That's it!" · "Let's dig!" |
| C-02 | High | False statements. | Banner "12 placements"; Guide "Each day also brings a new twist" (false since 2.9.0); Guide "Everything you mine counts toward your score" vs "Mining ore and gems gives resources, not points"; meta description "dig from the forest to the Underworld" (there's no Underworld); "Earn the third star and the board ends there, fully mined" (it isn't emptied). |
| C-03 | Medium | Leftovers from older designs. | "bonus points to your day", "keep your depth", "Your name for the record", the 0-star results text "You placed every piece but scored too few points" (dead since 2.4.0), "Prism Ore: Not used for crafting yet". |
| C-04 | Medium | Mixed metaphors. Board, cave, mine, layer, descent and run overlap: a board is "mined", a cave "gives way", hauling out is "Cave mined!", leaving a board "ends your run". | — |
| C-05 | Medium | Shouting and inconsistency. | "Belt is full!", "Not enough resources!", "You need an empty belt slot for that!"; "Copied to the clipboard" vs "Copied to your clipboard"; "block" (cell) and "piece" (shape) used interchangeably ("No room left to place the next block"). |
| C-06 | Medium | Generic buttons. | Yes/No/OK instead of the action: "Done here?" Yes/No (better: "Haul out" / "Keep mining"); "Unlock belt slot 2?" Yes/No. |
| C-07 | Low | Inconsistent rarity words. | Guide COMMON/UNUSUAL/RARE (and none for bone, meteorite, prism ore); board cards Lots/Some/Few/Rare. |

All of this needs one owner: a short style sheet (voice, terms, banned patterns) and a single strings table, so text can be reviewed in one place. That fits the planned code cleanup (I-55).

---

## 6. Visual and art

| ID | Sev | Finding |
|---|---|---|
| V-01 | Medium | Art comes from two hands: the design package's sprites next to my hand-placed 16×16 art (tools, portal, camp, potions, bone, meteorite, prism ore, the Crust). The six tools are the same crossed hammer and chisel in different colours. |
| V-02 | Medium | The surface weather (snow, rain, sunset…) and trees are random per day, not seasonal: today it snows on green summer canopies. The variety exists in code but reads as "always the same" (flat grey sky, blocky clouds, a few trees). Already planned as F-28. |
| V-03 | Medium | Visual noise: line clears throw dense white sparkles across the board, plus debris, floating score text and flying ore icons at the same time. |
| V-04 | Low | The first board on the map floats in the sky above the grass line. |
| V-05 | Low | Dark rocks (Slate, Basalt, Magmastone) sit close in value to the empty-cell colour. Readable at full size in my screenshots, but worth a proper contrast check for the deep layers and for colour-blind players. |

---

## 7. Sound and feel

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| S-01 | Medium | The line-clear notes (G-B-D-G, game.js:1168) use B, which is outside the C-major pentatonic of the music and your sound rules. They're then multiplied by `1+0.06×streak`, which drifts off any scale as the streak grows. It's the most frequent reward sound. You chose to keep these notes in 2.9.0; I'm flagging the clash, not the choice. | game.js:1168 |
| S-02 | Medium | Ore landing ticks are random pitches between 880 and 1180 Hz, one per item, up to 16 per clear: an unpitched cluster on top of "one sound per placement". Also kept on purpose in 2.9.0; tuning them to the scale would keep the feel without the clash. | game.js:1051 |
| S-03 | Medium | The Blast "boom" is a 60 Hz sawtooth plus a 42 Hz square wave. Phone speakers can't reproduce that range, so on phones it's mostly silent. The fuse is harsh square-wave beeps at 1.4-1.9 kHz. Your rule says impacts carry their weight in the low-mids. Kept as it was in 2.9.0, probably judged on headphones or computer speakers. | game.js:943 |
| S-04 | Medium | Haptics use `navigator.vibrate`, which iPhone Safari doesn't support, so iPhone players feel nothing. Haptics are tied to the sound switch, with no setting of their own. | game.js:962 |
| S-05 | Low | The music still has a feedback echo (delay with 0.3 feedback), though you disliked echo; the no-echo rule was applied to effects only. It's the most generic chord loop (C-G-Am-F) with random notes on top, and it never changes with depth. | meta.js `createMusic` |
| S-06 | Medium | Animations count frames, not time (particles, debris, flashes), so on 120 Hz iPhones they run at double speed and feel different from what was tuned. | game.js:2548 and the effect functions |

---

## 8. Performance and battery

| ID | Sev | Finding | Evidence |
|---|---|---|---|
| P-01 | High | The board screen never idles. `render()` redraws all 64 cells and their glows every frame while the board screen is open, including behind the pause card, the Guide and the results sheet. | game.js:2503 |
| P-02 | High | Every frame also updates the score text, the cart (a `querySelectorAll` plus style writes for each star marker), the star meter and the Hint button, even when nothing changed. | `tickScore` (game.js:516) → `updateBar` → `updateCart` / `updateStarMeter`, `updateHintBtn` |
| P-03 | High | After each drop, the main thread runs the "Perfect!" check (a solver per legal spot) and the next-piece search (up to 22-36 tries of up to 24,000 solver nodes). Neither has been timed on a phone; on a mid-range Android this can be a visible stutter at the exact moment of placement. | `rateMove` (game.js:1100), `chooseNext` (core.js) |
| P-04 | Low | `place()` deep-copies the whole game state as JSON for undo on every placement. | game.js:1138 area |

The frame-rate test (r6) runs on desktop Chromium, which hides all four.

---

## 9. Tests and simulations

| ID | Sev | Finding |
|---|---|---|
| T-01 | High | Tests mostly prove that the code does what I meant. They set state through debug hooks (`setScore`, `setCell`, `place`) and skip the real flows, so bugs in transitions, timing and saving (B-01, B-10, the star reports) pass. |
| T-02 | High | No test varies the date. Every run uses the real clock, which is how the weekday crash in 2.9.0 passed all 19 suites on a Friday. No test plays a whole multi-day run with missed days and reloads. |
| T-03 | High | No visual checks: nothing compares screenshots, so the results card, overlaps, clutter and small-phone layouts are never judged. The 375×667 check only asserts "nothing clipped". |
| T-04 | Medium | No device-class testing: no CPU throttling, no 120 Hz, no iOS WebKit (Playwright runs Chromium only), no phone speakers. |
| T-05 | Medium | Suites are organised by release history (r1, r3-r11, playtest2) with stale descriptions ("practice runs", "a fixed number of deals", "cap at 99+"). It's hard to know what covers a feature. |
| T-06 | Medium | No copy checks: nothing stops stale or banned strings (B-07 came from my own edit). |
| T-07 | High | The balance test only checks bots against bots (see G-01). It passes whether or not real players experience the intended difficulty. |

---

## 10. Code health

| ID | Sev | Finding |
|---|---|---|
| H-01 | High | `game.js` is 242 KB in one closure with lines up to several hundred characters. Comments on the same line have twice swallowed code (fragments lost on reload since 2.4.0; the `updateStreak` bug). The cleanup (I-55) is the right next step. |
| H-02 | Medium | Dead code from earlier designs still ships: tool wear (`WEAR`, `toolBreak`, `mendTools`, `updateDur`, the Galaxy Alloy notices), practice runs (`practice`), the day-end panel (`#dayEnd`, "Day complete · Spend on specials"), `toolCost`'s Forge Day multiplier, `sand`, the board-placed Sledgehammer branch, `cap99`, empty stubs `updateGoals()` / `updateComboMeter()`, the unused `ZONES[].gems` table (gems come only from `ORE_BUDGET`), `life.hall`. |
| H-03 | Medium | Two "points" systems and three board-number systems coexist (see B-08, G-09, U-02); the rules live in prose comments, not in one design document. |
| H-04 | Low | Comments still describe old versions ("the daily world map", "Galaxy Alloy", "the day's points"), which mislead anyone reading the code. |

---

## 11. Process and decision-making (my part in it)

- **Design churn without a written design.** Scoring has been rebuilt four times, boards went from a daily map to a descent to endless, and specials and potions changed shape several times. Each era left dead code, stale copy and contradictions behind (sections 5 and 10). A short game design document, kept current, would have caught most of them.
- **Shipping without playing.** I verified releases with tests and hooks, not by playing on a phone the way you do. That's why low-hanging problems (the "12 placements" banner, the duplicate names, tutorial text I broke) reached you.
- **Bots treated as players.** I kept tuning to simulations whose own caveats ("re-check with real players") never got followed up, while real data sat in analytics.
- **Decisions made without asking** were logged, which was right. But there were many, and some (potions costing points, the third star ending the board, opt-out analytics) deserved a question.

---

## 12. What this audit could not check

- Real devices: iOS Safari behaviour (storage eviction, audio, touch latency), Android mid-range performance, 120 Hz feel, phone-speaker audio.
- Real players: actual star rates, pacing, where people quit (needs the PostHog data).
- Screen readers (VoiceOver / TalkBack) beyond accessible names.
- The pixel-art drawing code in detail, and every CSS rule.

---

## Suggested order of fixes

1. **Before anything else ships:** D-01 (saves), B-01 (empty tray slot), B-03 (reset), D-03 (watch errors).
2. **With the code cleanup (I-55):** remove dead code (H-02), one naming scheme (U-02), one strings table with a style sheet (C-01 to C-07), stop the idle render and per-frame DOM work (P-01, P-02), time-based animation (S-06), date-varied and full-run tests (T-02), screenshot checks at three phone sizes (T-03).
3. **With 3.0:** calibrate balance against real data (G-01), Hint with NEXT (B-02), the scoring contradictions (G-04, G-09), the small-phone layout (U-01) through the new layouts, sound fixes (S-01 to S-04).
4. **Before the stores:** D-02 (privacy and consent), D-06 (safe areas), native haptics and audio, device testing (T-04).
