> Exported copy of the online doc "Deepcore Blocks — Release Tracker & Backlog" (https://claude.ai/artifact/3q8AVQNjuVmpii19DuSMt7), taken 2026-11-24 for reading in other tools. The online doc stays the source of truth; this file is not kept in sync.

# Deepcore Blocks — Release Tracker & Backlog

Nov 13, 2026 · @Taylor

Current build: **v2.9.2** (Nov 23, toward v1)\
Next build: layout mockups (no build), then the code cleanup (2.10.0) and 3.0.0 (see Roadmap)

Release notes: Changelog · Calls made without asking: Decisions

**P0** blocks gameplay**\
P1** affects quality or experience**\
P2** is a technical change with no direct player-impact\
**P3** is wishlist.

B = bug, F = feature, I = improvement, CP = change point, OI = open item

Status:

- **Scoping** = any linked OI is open
- **Ready** = all linked OI's are closed, or there are no OI's.
- **Scheduled** = assigned to a release
- **In progress** = that release is the one being worked on (none right now)
- **Done**.
- **Superseded** = another item replaced it. Change points have no status: they are logged when they ship.

Item types:

**Bug** (B) is something that doesn't work as intended.

**Feature** (F) is a new player-facing capability that delivers value on its own, the kind of thing listed under "What's new".

**Improvement** (I) makes something that already exists in some form, better. Usability, art, balance, flow, or behind-the-scenes work.

**What each release changed is in the Changelog tab. Change points (CP) were logged up to 2.0.3 and are kept below as history**.

## From the 2.0.4 playtest (2026-11-06)

Goal: **v1**, the build shared with family and friends. Version numbers keep counting from 2.x; "v1" is a milestone name. 2.1.0 is the first step toward it, and the roadmap slides back one slot.

### Done in 2.1.0 (toward v1, released 2026-11-06)

| ID | Type | Item | Notes |
| --- | --- | --- | --- |
| I-16 | Improvement | Simpler home screen | Small icons at the top: a podium (profile), a gear (settings), sound. The quick-glance stats card is removed. |
| I-17 | Improvement | Visual profile | Rank badge, big numbers and cards instead of a spreadsheet of stats. |
| I-18 | Improvement | One-screen settings | Short labels, no scrolling. |
| I-19 | Improvement | Sound popover on every screen | The sound button opens a small drop-down: music and sound-effect sliders, each with a mute. Home, map and board. |
| I-20 | Improvement | Cleaner board header and a pause sheet | No difficulty label, layer star count or tool %. A pause button opens a sheet with the board name, the layer's stars, Resume, Restart and Quit to map. The hint reads "Hint · 3 coal"; (i) becomes "How to play". |
| I-21 | Improvement | Score as a number, stars as the progress | The bar goes; the score counts up and the three stars fill, with a small "Deal 3/5". The "Board mined! +900" popup goes; any day bonus shows on the results sheet. |
| I-22 | Improvement | One-tap play | Tapping the next board on the map starts it; cleared and locked boards still open their card. |
| I-23 | Improvement | 8 boards in every layer | Forest to Crust 8 each, plus the Core: 57 boards (was 62, with Magmastone at 30). Matches F-11's 8-deep zones. |
| I-24 | Improvement | Camps at every layer | Magmastone's two mid-layer camps go; each layer's first board is its camp. A missed day sends you back to your layer's camp. No camp at the Core. |
| I-25 | Improvement | No tool wear until F-9 | Galaxy Alloy no longer wears or breaks. |
| I-26 | Improvement | Simpler map | No lamps, ladders, rails, lava, crystals or other decorations; rock, tunnels and boards only. |
| I-27 | Improvement | First-time tips and a next-tools goal | Tips the first time you haul ore, meet a locked layer, open the Forge and craft a special; a visible readout of progress toward the next tools. |
| I-28 | Improvement | Iron no longer a bottleneck | Re-measure the stash over a whole descent; raise iron where it runs short, trim what piles up. |
| I-29 | Improvement | Luck Tonic renamed Luck Potion | Both potions are potions. |
| B-7 | Bug | Tools broke without warning in the Crust and sent the run back 30 boards | Fixed by I-25 for now; F-9 is the real answer. |

### Done in 2.1.1 (first 2.1.0 playtest)

| Proposed ID | Type | Item | Notes |
| --- | --- | --- | --- |
| I-31 | Improvement | Hint asks first and costs more | A Yes/No before the coal is spent; 5 coal (was 3); the coal flies from the stash into the Hint button. |
| I-32 | Improvement | "Guide" pill | The (?) becomes a labelled Guide button like Hint. |
| I-33 | Improvement | Placements left | "14/21 placements left" replaces "Deal 2 of 7". |
| I-34 | Improvement | Numbered boards | "Magmastone board #3" instead of names; the grid maps will have too many boards to name. |
| I-35 | Improvement | Centred pause card | Next star line (or "All three stars! Finish strong."), layer stars, round Resume / Restart / Map icons; Map and Restart ask first. "Your best here" and the star lines are gone. |
| B-8 | Bug | Hint stayed greyed out at the start of a board | Fixed: it wakes as soon as the opening banner ends. |

### Done in 2.1.2 (2.1.1 playtest)

| Proposed ID | Type | Item | Notes |
| --- | --- | --- | --- |
| B-9 | Bug | After a Rescue the tray looked empty, the used potion stayed in the dock, and a Blast Charge wouldn't drag | One line since 2.0.4 had the redraw calls inside a comment. Fixed, with a regression test. |
| I-36 | Improvement | Potions renamed | Potion of Luck (was Luck Potion), Potion of Protection (was Rescue Potion). |
| I-37 | Improvement | Potion of Luck lasts 5 deals | Was 7. The Potion of Protection stays automatic until F-10, which makes both potions drink-on-purpose for 5 deals. |

### Backlog features from this round

**F-9 Tool durability and repair** (tool wear has been off since 2.1.0; the old Galaxy Alloy wear code is dormant)

- Tools wear in every layer, shown by a clear tool icon with a colour state, not a percentage chip.
- Repair happens on the board from the craft menu, as you play; forging new tools stays on the map, where you break into the next layer.
- Broken tools lock you out of that depth: climb back to where your older tools work, gather resources and reforge, then return. No progress is lost.
- No automatic repair; repairs cost resources so they're a real decision. Taught by F-12 from the start.

**F-10 Workshop and brewing** (bundles with F-3 Crafting table). Done in 2.2.0 (Nov 6): brewing table 12 ruby, 1 emerald, 4 bone, 4 iron, 8 wood (affordable at about 40% of a run, since emerald starts in Granite); second equipment slot 20 gold, 4 diamond, 80 coal; second potion slot 8 prism ore, 6 emerald, 25 ruby. Protection covers the current tray plus 4 deals. Nothing saves you after a cave-in (a Potion of Resurrection may come later).

- Equipment (Blast Charge, Sledgehammer) on the left with the anvil; potions (Rescue, Luck) on the right with the brewing table. Not interchangeable.
- One equipment slot to start; a second for a very large late-game cost.
- Brewing table: crafted from the equipment menu for ruby, emerald, bone, iron and wood, affordable around 30% of a descent. Unlocks potions and one potion slot; a second potion slot costs a late-game amount.
- Both potions are drunk on purpose and last 5 deals (the Potion of Luck already does from 2.1.2). The Potion of Protection keeps today's effect in that window (a cave-in undoes your last move and deals fresh pieces, and the protection carries on), with a clear "saved you" animation. Luck favours easy-to-place and gap-filling pieces and doubles the chance of random specials.
- Potions need bone, so Fossils stay useful the whole way down. (No longer true by 2.7.0: bone piles up without farming; see F-21.)

**F-11 Zone grid maps** (supersedes F-1 and F-2; replaces the OI-2, OI-3 and OI-4 proposals)

- Each zone is a grid 9 wide and 8 deep. Straight down is fastest but rarely gathers enough for the next tools, so you dig sideways; deeper zones need more of it.
- Blocks stay dark until a neighbour is mined, which reveals them: plain, or a vein of one resource. Mined blocks become the path.
- A vein board deals mostly its resource; plain boards deal base blocks. Random specials can appear anywhere.
- Wood comes only from trees in the Forest's first row, finite for the whole run.
- Veins (common / uncommon / rare): Forest: trees (first row), bone. Limestone: copper; bone; ruby. Slate: iron; copper, ruby; bone, emerald. Granite: gold; iron, emerald; meteorite, copper, ruby, diamond. Basalt: meteorite, prism ore; gold, diamond; iron, emerald. Magmastone: prism ore, diamond; gold. Crust: to define. Core: 3×3 with 2–4 prism ore veins, no new tool, no camp; then the keystone board.
- A resource floor per zone, well above the true minimum, so no one is ever blocked or forced to dig every last block.

**F-12 Onboarding tutorial**: a fuller first-run tutorial that teaches resources, the stash, forging, repairs (F-9) and the workshop and brewing table (F-10). Ships with them. Mostly done in 2.5.0: a guided tour of the map, belt and Craft, board 1-1 hands-on, then the board's parts; skippable and replayable from the Guide or Settings. Repairs wait for F-9. Next (planned for 2.10.0, after 2.9.0 so it can teach the new forging, belt nudge and star cart; decided 2026-11-20): a full playable tutorial. A Tutorial button on the home screen; mandatory the first time, skippable once started, replayable any time. It starts on the map with enough resources for one Star Drill, shows Craft and has you craft it, then shows choosing board 1-1, which is the real board 1-1 (not a separate training mine), played with scripted pieces that guarantee a Double, a streak of at least 3, using the drill, earning a star and hauling out through the cart. When you haul out with one star, it explains you could keep mining for all three stars, at the risk of a cave-in that loses what you mined on the board. After 1-1, it explains that cleared boards can be replayed for more stars or to gather resources, and that stars come in handy later (without saying why), then lets you continue down the mine. To settle when it's built: what replaying the tutorial later does to a run already past 1-1 (likely a scripted replay of 1-1 that pays like a normal replay).

**I-30 Resource curve** (replaces I-4): each zone's main ore covers most of the next tools; earlier ores still turn up as rarer veins deeper down, so going back is optional; every resource keeps a late-game use so nothing piles up uselessly. Tuned on F-11's grids.

**F-13 Craft and the belt.** Done in 2.4.0; belt slots by stars in 2.5.0. Craft lives on the map (the button at the end of the map's belt bar) and makes tools, mining equipment and potions; each row asks first. Specials ride a belt of 3 slots shared by equipment and potions: 1 to start, slots 2 and 3 open at 24 and 60 stars earned this run (not spent). Nothing is crafted during a board; camps don't refill the belt.

**F-14 Endless boards and placement stats.** Done in 2.4.0; cave-in rule changed in 2.5.0. No piece limit: a board ends when you leave with a star through the cart bar, at the third star, or in a cave-in, which fails the board (no stars, no haul). Placements are counted per board, layer and run (map top bar, layer chips, pause card); shapes placed and line-clearing shapes are recorded for later.

**F-15 Lucky Dodge.** Done in 2.4.0. Once per board, the cave-in screen trades half that board's haul for undoing the last placement with fresh pieces; a second cave-in on the board is final.

**F-16 Star Drill.** Done in 2.4.0. Dragged to an edge of the board, it mines a whole row (left or right edge) or column (top or bottom edge); 9 coal, 2 iron, +150 points. The Blast Charge now mines what it breaks.

**F-17 Star cart** (proposed 2026-11-10): the mine cart on the cart bar fills with stars instead of ore as you earn them, so it's clear how many stars are "in the cart"; markers on the rails show how close the next star is. Done in 2.8.0: the cart carries the stars earned, with a marker at each star line.

**F-18 Workbench** (proposed 2026-11-10): a workbench must be built before any mining equipment or upgraded tools can be made, as the brewing table is for potions. Made of wood and coal; priced so a player can afford it and the bone tools by the end of the Forest.

**F-19 Craft sections** (proposed 2026-11-10; with F-18): Craft splits into a Workbench section (tools, mining equipment) and a Brewing Table section (potions). The sections are the unlockables: a locked one shows what building it costs and opens once built, instead of the workbench and brewing table being rows in the list.

**F-20 Reasons to come back** (proposed 2026-11-12; parked for discussion). The daily twist was toned down in 2.7.0 (about half as strong). Options to replace or join it:

- Daily: three small daily jobs ("clear 10 lines with combos", "mine 20 copper") paying a chest of ore; double ore on the first cave mined each day; rewards at day 3, 7 and 14 of the play streak.
- Weekly: one challenge cave, the same for everyone, best score kept, a badge for each star; or a rotating "rare vein" week.
- Monthly: a collection to complete (a fossil or gem set, a cosmetic for the map or belt), or a seasonal look for the surface and music.
- Recommended first: daily jobs and the weekly cave (cheap, no backend). Added 2026-11-20 (the user's idea): a bonus for playing several days in a row (habit) and a welcome-back bonus after a couple of days away; both work offline, from the day streak and last play date the game already keeps.

**F-21 Fossil museum** (major feature, its own release; proposed 2026-11-13, redefined by the user 2026-11-20; parked until picked up). Fossils stop paying bone and instead each one adds a bone to an animal's skeleton (for example a T. rex), shown in a classic wooden frame; about 8–20 fossil blocks complete one. Finding a fossil takes over the screen: it goes dark, the empty or partly built framed skeleton comes up, and the new bone is placed where it belongs, with the bone's name, where and when it was found, and by whom. The animal's name stays hidden until the last bone is placed, then appears prominently at the top of the frame; the time period (Triassic, Cretaceous...) shows just under it from the start. Tapping the frame flips it to a creature card: a map, a few facts and characteristics, and 1–3 sentences (how it lived, who found it and where, who or what it's named after, closest relatives, something learned recently). Before it's complete the back reads "Complete the fossil to learn more!" Finished fossils hang on a museum wall, a new option on the home screen. On a completed card's back, a small "Found a mistake? Let us know!" opens a form: Your name, Where you're from, What should we fix? (only the last required); fixes credit the reporter ("Thanks to: Name, Wyoming, USA").

Open points to define when it's picked up:

- **Which animals, and how many**, and how many fossil blocks each (a typical run finds about a dozen fossils today, so about one animal per run at the current rate; the rate can change).
- **Art:** a framed skeleton per animal, with each bone as a separate piece; none of this is in the design package.
- **Facts:** sourcing and checking every card (the audience includes kids who know their dinosaurs).
- **Bone as a resource:** what replaces the 4–8 bone a Fossil pays today (bone is also mined in the Forest and needed for tools and potions), and whether the economy changes with it (see I-30).
- **"Found by whom":** needs a player name; today one is only asked for at the Core finale.
- **The form and kids' privacy (OI-25):** it can send through the existing feedback channel (PostHog, no backend), but collecting a child's name and location needs care: maybe only an optional first name and country, said plainly on the form; and how credits are shown.
- **Saving:** the museum is lifetime progress (kept across runs) and needs a save-format change and a place in the save code.

**I-38 Faster tests** (proposed 2026-11-13; P2, behind the scenes): `npm test` takes about 9 minutes and the balance test several minutes per difficulty. The browser tests sleep through the game's real animations (295 fixed waits, about 5 minutes on their own) and start a fresh browser for each of 17 suites, one after another; the balance test plays about a thousand bot boards per difficulty, each move running the dealer's look-ahead search. Fix: a fast-animation mode under `?debug` and waits that end when the game is idle (target 1–2 minutes), running browser suites a few at a time, and a quick balance check for routine releases (the full one for balance changes). Done 2026-11-19 (tooling only, no game release): npm test runs the suites six at a time, slowest first, on a 4× page clock (the page's timers, frames and CSS animations and the tests' pauses all run 4× faster; the three checks that time real animation speed keep the real clock), 9 min 20 s → about 1 minute. The balance test runs every layer of both difficulties in its own process, several minutes per difficulty → about 80 seconds for both, with the same results; no quick mode needed.

**I-39 Sound pass: every game sound, dry** (proposed 2026-11-20; status **Done in 2.9.0 (2026-11-20)**). Chosen in the [sound lab](https://claude.ai/artifact/GHXfqzemzoSJ3YTcbXrrC2) over rounds 2–4: every sound rebuilt without the echo, from struck objects (marimba, kalimba, crystal, small bell, felt piano, wood block, stone, pickaxe tink), in the music's key. All 34 are final: Haul lost goes silent, line cleared stays as it is, the Blast Charge keeps its sound without the card fanfare, and the Sledgehammer becomes the Blast Charge boom with a hammer thud and a soft marimba chord. The picks are now the game's `SND` table (the working files were removed after the build). Decided: one sound per placement, the bigger moment replaces the smaller.

**From the 2.8.0 playtest (2026-11-20): done in 2.9.0.** Together with I-39 these make up the 2.9.0 build.

- **I-40 Forging is a moment, and only when needed.** Today the next tools glow once their layer is reached, but a tap forges them any time they're affordable. New: they can be forged only once you reach the locked first board of the next layer; before then the tools row says "Needed for \<layer>" and doesn't forge. Forging becomes a full-screen moment: the screen dims, anvil strikes (the new anvil sound), the tool rises with its name, "\<layer> is open!", then the map scrolls down to the new layer.
- **I-41 Crafting confirm without the cost.** The plain confirm drops the "Uses 9 coal, 2 iron" line (the costs are on the Craft screen). The existing warning (since 2.7.0: it fires when crafting would drop you below the next tools' cost, or uses a resource you're already short of for them) keeps only the plain reminder, e.g. "Heads up: Steel tools need coal and iron too. Crafting this means more mining before you can forge them." No "you'd have N" counts: the stash is visible at the top.
- **I-42 Empty-belt nudge.** From the Limestone Caves on, when you tap a board on the map with an empty belt and at least twice the cost of the cheapest special, ask before the board starts: "Your belt is empty. Craft a special first?" with Open Craft / Play anyway. At most once a day.
- **I-43 Star cart, part 2** (follows F-17). Stars stand lit on the rails at each star line; when the cart reaches one it pops into the cart and a grey outline stays on the ground where it was. The exit door gets an arrow pointing out. At the first star, a short non-blocking cue: the cart bar pulses gently and the door arrow animates for a few seconds.
- **I-44 "World map" becomes "Map"** on the home screen's button (shown while a board is in progress).
- **I-45 Daily boosts on weekends and holidays.** Forge Day is removed. Most days have no boost (home screen and board cards show nothing). Boosts run Friday to Sunday (Pacific days) plus holidays: +10% or +20% ore, or +5% or +10% gems or specials. Holidays (the user's call: a short list for now, to widen later): New Year's Day, Valentine's Day, Halloween, US Thanksgiving, Christmas Eve, Christmas Day, New Year's Eve; holidays get the stronger boosts. The habit and comeback bonuses the user mentioned go to F-20 (they need no backend: the game already keeps the day streak and last play date on the device).
- **Open, carried from I-39:** decided (the user's call): one sound per placement, the bigger moment replaces the smaller (All Clear > Double / Triple / Quad > streak milestone > line clear). Done in 2.9.0.

**From the 2.9.0 playtest (2026-11-21), triaged with the user Nov 21–23.** Release in brackets; see the Roadmap and the Resources tab.

Update Nov 23: the items marked \[2.9.1\] shipped in **2.9.2**. The 2.9.1 number went to a same-day hotfix (B-17).

**B-10 Core fragments and active potions lost on every reload** \[2.9.1\]. Since 2.4.0 a code comment swallowed the line that loads them, so fragments went back to 0 and a running Luck or Protection potion vanished whenever the app reloaded.

**B-11 Stats and Discovery log** \[2.9.1\]. Deepest layer stops at the Crust and the Core shows ??? after finishing it; the tool tiles are blank; Branch tools and the Star Drill are missing; every daily boost uses the same chest icon.

**B-12 Star mismatch on hauling out** \[2.9.1\]. With a static cart showing 1★ (Limestone or Slate, no potions, no difficulty change, not resumed), the results sheet and the map showed 2 or 3★. Cause not found yet: reproduce and fix. The cart also can't be tapped while it's still moving, and a cheap test compares cart, dialog, results and map.

**B-13 Touch drift after rotating** \[2.9.1\]. After turning the phone sideways and back on the map, taps land far below where you touch.

**B-14 A tray piece changes during an All Clear** \[2.9.1\]. Seen on an All Clear at the start of a board, while the animation plays.

**B-15 Larger text covers only some text** \[2.9.1\]. It scales a hand-picked list of about a dozen styles. Fix: one text scale for all text, and one short test that turns Larger text and Reduce motion on and checks every screen.

**B-16 Credits and end card disagree** \[2.9.1\]. The end card counts this run, the credits count all time (replays included); neither says which.

**B-17 Boards failed to start on days without a daily boost** \[hotfix 2.9.1, Nov 23\]. Since 2.9.0 most days have no boost, and one analytics line read the boost's name without checking, so every board start threw an error Monday to Thursday. 2.9.0 shipped on a Friday, so no test ran on such a day. Found while testing B-12; fixed with a test that starts a board on a Tuesday.

**I-46 Gentler sounds** \[2.9.1\]. Great fit softer and quieter; the streak fade quieter; losing a streak becomes a barely-there tick so it doesn't read as a mistake.

**I-47 Hints climb in cost** \[2.9.1\]. 5, 10, then 20 coal on the same board, 3 hints a board at most (people were tapping Hint over and over).

**I-48 Board labels on the map** \[2.9.1\]. Cleared boards show F-1, L-3, S-2, G, B, M, C inside the green circles (instead of the check), stars below.

**I-49 Played today** \[2.9.1\]. The map's top says "✓ Played today" or "Play a board today to keep your place" with the time left, so a missed day's drop back to camp doesn't feel random. New camp art comes with F-28.

**I-50 Weekend boosts small only** \[2.9.1\]. Weekends draw only the +10% ore, +5% gems or +5% finds boosts; the 20% / 10% ones are for holidays.

**I-51 End card without Download** \[2.9.1\]. Share and Continue are enough; the full redesign is F-27.

**I-52 Tutorial on the home screen** \[2.9.1\]. A Tutorial button on home replaces Replay tutorial in Settings.

**I-53 Rank hidden** \[2.9.1\]. Rank is reached without trying and means nothing yet; hidden until miner levels (F-29) replace it.

**I-54 Layout mockups** \[after 2.9.1, no build\]. Static mock pages with the real colours, fonts and sprites, 2–3 options each: the board (NEXT takes the star meter's spot, the cart bar becomes the one star display, the order of tray, belt and cart) and the map (belt at the bottom, a slimmer top bar, room for the surface).

Mockups ready for review (Nov 23): [Deepcore layout mockups](https://claude.ai/artifact/EcrpxvKSZ4VqUkpPsgyHx7). Board: today, A (stars up top, belt at the bottom), B (tray right under the board), C (one compact top row). Map: today, A (surface strip, belt at the bottom), B (folded layers). Waiting on the user's pick.

**I-55 Code cleanup** \[2.10.0\]. game.js (242 KB, one block) split into files by area, with section indexes, comments that explain why, a code map from feature to file and function, and one table for player-facing text. No gameplay change; npm test unchanged.

**I-56 Difficulty rework** \[3.0.0\]. The same short grace on every layer (no longer growing with depth); one set of star lines for both difficulties, climbing gently, set from target 1★ rates (Casual about 92% in the Forest to 55% in the Crust, Challenging about 70% to 30%); Challenging's dealer eased in deep layers; Challenging gives +20% ore and gems and 1.3× Fossils and Treasure. Points per block by rock type held in reserve.

**I-57 All Clears within reach** \[3.0.0\]. Today none happen below Slate, even for perfect play. The dealer sets up All Clears on nearly empty boards for players who watch NEXT: about one every 2–3 boards in deep layers on Casual, every 5–10 on Challenging. Starting rock unchanged. Bonus: 5% of the board's 3★ line (was a flat 250).

**I-58 Resource rebalance** \[3.0.0\]. The user's numbers in the Resources tab: prism ore removed (held prism ore becomes gold), copper and meteorite reach the deep layers, the Crust gets real ore, coal gets real uses, new costs for every tool and special. Iron-rich boards: one in Slate, two in Basalt, at random spots each run; random boards with iron one step higher wherever iron appears. Fossils yield more bone (potions now need 6–8); if that isn't enough, potion bone costs come down.

**F-23 Workbench and Craft sections** \[3.0.0; merges F-18 and F-19\]. The Workbench (8 wood, 20 coal) and the Brewing table are built under Tools and unlock Equipment and Potions; sections fold open one at a time (no scrolling); a "Slows Iron tools" tag replaces the underlines; tools look visibly better tier by tier; a new Brewing table drawing.

**F-24 New and changed specials** \[3.0.0\]. Sledgehammer: drag it to a 3-column band; every block there falls to the bottom of its column, then full rows clear (points kept). Matter Extractor: placed on any block, it pulls every ore, gem and special joined to it by edges into the haul; empty cells and diagonals break the chain; no points. Potion of Sight: shows the next 2 pieces for 15 placements. Potion of Gravity: 15 placements, a 25% chance each placement that the piece and every block touching it are mined at once. Potion of Luck becomes the Potion of Fortune; Protection gets a new recipe.

**F-25 Core fragment bonus** \[3.0.0\]. Five sockets on the home screen, filled ones glow; tap one for what it is. Each fragment gives +3% ore and gems (up to +15%), added to daily boosts: at most +25% on weekends, +35% on holidays.

**F-26 New board and map layouts** \[3.0.0\]. Built from the mockups the user picks (I-54).

**F-27 Core finale** \[3.x\]. A handful of hand-made Core puzzles (a set starting board and a known set of pieces that clears it), no repeats until all are seen, unlimited retries; a new end card with art and an animated tally; credits with a short story, the miner climbing back up through each layer dug, film-style credits and a this-run summary.

**F-28 Surface and map** \[3.x; merges F-7\]. A seasonal surface (autumn leaves, snowy bare trees, icy peaks, summer forest) that changes each run and stays visible as you descend; layers fold up and stay grayed out (name and rock hidden) until reached; a slimmer top bar; new camp art.

**F-29 Miners and skills** \[3.x\]. A miner per family member, each with their own run, map, stash and records; a name and simple looks (top, bottom, head, face, hair) that grow with levels; a lifetime skill tree bought with stars, each board giving at most 3 stars per run: Luck (Fortune potion and drops), Strength (Sledgehammer width, up to 5 columns), Steady Hand (Star Drill reach), Clever (extra belt slots and a hold slot, replacing F-8), Careful (a chance to survive a cave-in for part of the haul). Silly poses, sounds and animations later.

## Open items

Twenty items are open. Each lists the bug, feature or improvement it blocks, or "Non-blocker" for a question to follow up later. Anything with an open item stays in Scoping. Closed items keep their resolution; proposals for the open ones follow the table.

| ID | Item | Blocks | Status | Resolution / notes |
| --- | --- | --- | --- | --- |
| OI-1 | What does the Fossil grant past the Forest? | I-5, F-3 | Closed | Bone becomes an ingredient in Rescue Potion and Luck Tonic, on top of their gem cost. Below the Forest it comes only from Fossils, which grant 4–8 (1–2 potions). Luck Tonic dropped its diamond. (2026-10-31) |
| OI-2 | How do layers and depth work? | F-1 | Open | Proposal and diagram below. |
| OI-3 | How do vein boards appear and read? | F-2 | Open | Proposal below. |
| OI-4 | What does a cave-in cost on a vein board? | F-2 | Open | Proposal below. |
| OI-5 | Remove the Geode, or rename it? | I-6 | Closed | Remove the Geode outright; Fossil and Buried Treasure rates and contents stay as they are. (2026-10-31) |
| OI-6 | What is the purple cluster in the resource bar? | I-6 | Closed | Meteorite, a Basalt ore used for Galaxy Alloy tools; it reads 0 until Basalt. (2026-10-31) |
| OI-7 | Remove the geode? | I-6 | Closed | Superseded by OI-5: Prism Ore keeps its name; the Geode is decided there. (2026-10-29) |
| OI-8 | What does the Fossil grant in the Forest? | I-5 | Closed | Bones. Already live: 5 bones and 600 points at every depth. (2026-10-29) |
| OI-9 | Where does resource farming happen? | F-2 | Closed | On vein boards with a Haul Out exit: leave at any time and bank everything gathered on that board. (2026-10-29) |
| OI-10 | Do vein boards have a score target? | F-2 | Closed | No. They are endless; difficulty ramps so most players hit or nearly hit a cave-in by about 5 minutes. (2026-10-29) |
| OI-11 | How often can a vein board be played? | F-2 | Closed | Once. No daily replenishment; another vein means hunting for one, with no guarantee of the resource you want. (2026-10-29) |
| OI-12 | How much can one vein yield? | F-2 | Closed | Never enough to finish a tool, or farming stops mattering. (2026-10-29) |
| OI-13 | How is each layer's map shaped? | F-1 | Closed | Its own side-scrolling map; players can mine sideways indefinitely, e.g. a young child staying in the Forest. (2026-10-29) |
| OI-14 | How much of the next layer is visible? | F-1 | Closed | Only a wall after 4–6 boards deep, with a subtle reminder to craft the next tools. (2026-10-29) |
| OI-15 | How do layers connect? | F-1 | Closed | Drop down once the tools are forged; the deeper map shows the layer above as its ceiling, with Climb back up. (2026-10-29) |
| OI-16 | Can crafted specials be used directly on the board? | I-1 | Closed | Yes, dragged straight onto the board. Shipped in v2.0.1. (2026-10-29) |
| OI-17 | On a Retry, what happens to the first run's ore? | I-7, I-9 | Closed | A clean restart: everything the earlier run earned is discarded; only the new run counts. (2026-10-31) |
| OI-18 | How is a board's maximum haul measured, and where are the star lines? | I-8, I-9 | Closed | Simulator max (expert bot, 95th percentile); lines 20/40/60% in the Forest rising to about 35/60/85% at the end; tune after playthroughs. (2026-10-31) |
| OI-19 | Does Career reset monthly, replacing the Descent's single long run (v2.0.0), or does a monthly map sit on top of it? | F-4, F-7 | Open | Biggest conflict: the live build keeps progress, tools and stash across days with no reset. |
| OI-20 | How does a monthly reset treat late joiners and players who miss a week? | F-4 | Open | Options in the Game Modes doc: a late-start rule, depth checkpoints, an onboarding map. |
| OI-21 | When do daily and monthly resets happen, and how do they work across time zones? | F-4, F-6 | Open | The live build uses Pacific midnight. |
| OI-22 | What are the mode access rules? | F-5, F-6 | Open | Unlock window says 7 days in one place and 10 in another; a daily Career board to unlock Peaceful clashes with handing it to a child; locking modes behind Career may hide them from most players. |
| OI-23 | Where does the flow meter live, and how does it fill and decay? | F-5 | Open | 27 placements or 9 clears: whichever comes first? The board area is already full. |
| OI-24 | What counts toward "10 Minutes of Calm"? | F-5 | Open | Active play time or blocks placed, so idle time can't earn it. |
| OI-25 | How are sharing and social features handled for kids? | F-5 | Open | Parent gating and children's-privacy rules. |
| OI-26 | How is Master Miner scored and compared? | F-6 | Open | Rules say no scores, yet challenges are scored; a player-picked zone breaks identical boards; one scorecard or several achievements? |
| OI-27 | What is a Master Miner board made of? | F-6 | Open | Which materials exist, board size, and what "infinite board" means. |
| OI-28 | What backend do daily boards and score comparison need? | F-6 | Open | Server-generated boards, accounts, anti-cheat, friends or global boards. The current build is offline-only static files. |
| OI-29 | How are holiday dates handled? | F-7 | Open | Moving holidays need a per-year calendar; month-edge holidays can straddle the map reset. |
| OI-30 | Do Peaceful and Master Miner get seasonal themes too? | F-7 | Open | — |
| OI-31 | Where do the reward basin, preview and hold slot fit on screen? | F-8 | Open | Same crowding concern as the flow meter. |
| OI-32 | Do daily achievements and streaks create pressure that undercuts the calm goal? | Non-blocker | Open | In-board streaks: the streak grace queued for 2.8.0 eases this (one placement that clears nothing dims a streak instead of ending it; a second in a row ends it). Daily play streaks: still open, with F-20. |
| OI-33 | What is Career's "Daily grind" share? | F-4 | Open | Listed in the Game Modes overview but never defined. |
| OI-34 | Should Fossils appear in the Forest? | Non-blocker | Closed | Closed: yes, at a lower rate. 2.0.3 gives the Forest (Easy tier) a 0.3% per-piece special rate, half the next layer's; Treasure contents are the same as anywhere else (I-14). |
| OI-35 | Is the Crust's 1-star cap right? | Non-blocker | Open | At the ramp's 35% the Crust gave 0 stars on about half of runs (Core on day 27 instead of 14). 2.0.2 caps its 1-star line at 3 (a typical player's 10th percentile); 2 and 3 stars keep 60/85%. |
| OI-36 | Do the star lines hold up with real players? | Non-blocker | Open | The simulator's bots don't aim for ore, so the "maximum haul" mostly measures deal luck: typical bots reach 3 stars on 20–40% of boards. Re-measure after playthroughs (OI-18). |

### OI-1: What does the Fossil grant past the Forest?

**Closed: bone becomes a potion ingredient.** Rescue Potion and Luck Tonic each need bone on top of their current gem cost, so a Fossil alone never makes a potion.

- **Recipes (first pass, to tune):** Rescue Potion 20 ruby + 1 emerald + 4 bone; Luck Tonic 12 ruby + 1 diamond + 4 bone.
- **Supply:** bone is mined only in the Forest. Below it, bone comes only from Fossils.
- **Fossil:** grants 5–8 bone at every depth, enough for 1–2 potions.

### OI-2: How do zones and depth work?

**Yes to both of your readings, and the second is now intended.** Each zone is a map that runs sideways without limit and a fixed number of boards deep. Digging down that far reaches a wall of the next zone's material, which needs the next tier of tools to break. A player can keep mining sideways and stay in one zone forever. That was a flaw before your map notes; with OI-13 it is the point.

- **Depth per zone is fixed and the same rule everywhere,** which fixes the dirt-has-4, stone-has-more inconsistency. The live build already has fixed depths: Forest 4; Limestone, Slate, Granite and Basalt 6 each; Magmastone 30; the Crust 3; the Ancient Core 1.
- **Which boards are playable:** any board touching one you've cleared, above or beside it. You dig a tunnel, not teleport.
- **Pressure to go down comes from Career,** not the map: reaching the Core within the month on the \~3-hour pacing target. Peaceful play can ignore it.
- **Board layouts are seeded per month,** so the map is consistent within a month and fresh after the reset.

Layer names and tools follow the live build: bone tools open Limestone, then copper, iron, steel and Galaxy Alloy tools open each layer below.

### OI-3: How do vein boards appear and read?

**Proposal: veins hide only in side boards, are announced by a glint, and are mixed boards with a finite seam.**

- **Where:** veins spawn only off the straight-down path, so finding one means choosing to dig sideways.
- **How often:** about 1 in 8 side boards, with a soft guarantee of at least one vein within 12 side boards. The vein type is random, weighted to the zone's ores, so you can't count on the one you need.
- **Discovery:** clearing a board next to a vein makes its map tile glint with the ore icon. Tapping it opens a card such as "Iron Vein: rich in iron. Used in: Iron Pickaxe, Blast Charge", pulled from the recipe list.
- **Contents:** the vein ore is about 60% of ore spawns; the rest is the normal zone mix plus base blocks, so it's still a real puzzle.
- **Finite seam:** a meter shows the vein's remaining reserve. A full seam is worth roughly 40–60% of the next tool's need for that ore (OI-12). Once it runs dry, the board keeps going with ordinary blocks and rising difficulty.
- **After you leave,** the tile shows as mined out.

### OI-4: What does a cave-in cost on a vein board?

Not decided yet, and it sets the whole push-your-luck feel. **Proposal: Haul Out keeps 100% of the haul; a cave-in keeps 50%.** Without a penalty there's no reason to ever Haul Out early; at 0% it feels punishing for an endless mode.

Zone map, as proposed in OI-2:

&#91;embedded content: zone map model · two zones, one wall, two transitions\]

Digging down hits the wall; digging sideways never ends and is where veins hide. Crafting the tools opens the drop to the next map, and the zone above stays reachable.

### OI-5: Remove the Geode, or rename it?

**Closed: remove it outright.** Its reward overlapped Buried Treasure. Fossil and Buried Treasure keep their current drop rates and contents, so random specials overall turn up about 40% less often.

### OI-6: What is the purple cluster in the resource bar?

Closed: it's meteorite, a Basalt ore used for Galaxy Alloy tools. It reads 0 until you reach Basalt.

### OI-17: On a Retry, what happens to the first run's ore?

**Closed: a Retry is a clean restart.** Everything the earlier run earned (ore, points, stars) is discarded, and only the new run counts. No run's ore stacks with another's, so Retry can't become farming.

### OI-18: How is a board's maximum haul measured, and where are the star lines?

**Closed: measure it with the simulator; adjust after playthroughs.** The dealer is random, so a true optimum can't be computed. An expert bot plays each board many times, and its 95th-percentile haul (combo bonuses and specials included) is the board's maximum.

- **Forest:** 1 star at 20%, 2 at 40%, 3 at 60% of the maximum.
- **Ramp:** the lines rise each layer, to about 35%, 60% and 85% in the Crust and the Ancient Core.
- **Tuning:** set in playtest so 3 stars in the last layers takes retries and expert combos or specials.

## Bugs

| ID | Bug | Repro / expected | Notes | Priority | Status | Release |
| --- | --- | --- | --- | --- | --- | --- |
| B-1 | Map unresponsive after the phone sleeps | Game foregrounded, phone sleeps or screen off, then resume: map ignores taps. Quit and relaunch fixes it. | v2.0.1 resets the map and any interrupted drag when the game comes back; its changelog says "probably" fixed. 2.0.2 adds an automated sleep/resume test and fixes a related freeze (a drawing error could stop the render loop for good). Not seen again in phone play since 2.0.2; closed 2026-11-01. | P0 | Done | 2.0.1, 2.0.2 |
| B-2 | Dealer slots look empty but hold pieces | Slots render blank; tapping one makes its piece appear. | Fixed in v2.0.1. Cause: picking up a second piece while the first was still gliding back. | P0 | Done | 2.0.1 |
| B-3 | Tutorial stalls on an off-target placement | New game: placing the piece outside the glowing outline is accepted, but the tutorial never advances. Expected: off-target drops snap back during tutorial steps. | A Skip button and Settings > replay tutorial already exist. Off-target drops now glide back with a nudge (2.0.2). | P0 | Done | 2.0.2 |
| B-4 | Resource counts overlap their icons | In the resource bar, each count draws over its resource icon. Expected: the count sits below the icon, and any count above 99 shows as "99+". | Fix: move counts below the icons and cap the display at 99+. The real total stays visible where it's spent, e.g. the forge and crafting screens. Shipped in 2.0.2 with a 52pt strip so icons keep full size. | P1 | Done | 2.0.2 |
| B-5 | Retry takes several taps | Reported in 2.0.2 play: Retry needs several taps before it responds; the touch target may sit above the button. | Not reproduced in 2.0.3 testing: both Retry buttons (results sheet and cave-in) respond to one tap in Chrome and in WebKit with iPhone touch emulation, and nothing covers either. Needs details: which Retry, and where on the button. PostHog ui\_click repeats on resRetry / retry would confirm it. Closed 2026-11-13: never reproduced, never reported again, and both Retry buttons were rebuilt since (the cave-in screen in 2.5.0, the centred results card in 2.6.1). | P1 | Done | Not reproduced |
| B-6 | Star numbers don't match the resources mined | Stars counted weighted ore value (iron 2, gold 3, diamond 6), so the star numbers never matched the counts in the haul. Expected: stars use the same numbers the player sees. | Fixed: each ore and gem counts as one; star lines re-measured for every layer; the Crust's 1-star line is 1 ore. | P1 | Done | 2.0.3 |

## Features

Upcoming features are tracked here.

F-4 to F-8 are detailed in Doc; this table tracks them.

| ID | Feature | What the player gets | Scope | Open items | Priority | Status | Release |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-1 | Layer maps | Each layer is its own map you can explore sideways without limit. Forge the next tools to drop down; climb back up anytime. | Sideways-scrolling layer map; the next layer's wall at the fixed depth; side tunnels removed; Drop down; Climb back up, with the layer above as the ceiling; a wall reminder hint. Side tunnels were already removed in 2.0.2. | OI-2 | P1 | Scoping | 2.1.0 |
| F-2 | Vein farming | Hidden ore veins in side boards: an endless, one-time board you can Haul Out of with what you mined. | Veins in side boards with a glint reveal and info card; an endless, single-use board with a finite seam and ramping difficulty; Haul Out exit and cave-in payout. | OI-3, OI-4 | P1 | Scoping | 2.2.0 |
| F-3 | Crafting table | Forging becomes its own screen: arrange materials on a table, risk a break, and sometimes get an enchanted tool. | Crafting table screen with drag-to-arrange recipes and animations; a chance the tool or part of it breaks; a chance of an enchanted tool with a perk and effect, e.g. a fire hammer throwing embers on clears. | — | P1 | Scheduled | 2.3.0 |
| F-4 | Career mode (monthly) | A fresh map each month: dig from the surface to the Core and place the keystone before the month resets. Beating it unlocks the other modes. | Monthly map generation and reset; mode select screen; pacing target about 3 h average, 2–2.25 h skilled; "Core Conquered" achievement; completion unlocks Peaceful and Master Miner. | OI-19, OI-20, OI-21, OI-33 | P1 | Scoping | — |
| F-5 | Peaceful mode | Calm free play: no score, no inventory, an endless board whose music and visuals grow richer while you keep it flowing. | Zone picker (zones unlocked in Career); free specials (those already used in Career); flow meter driving music and visuals; calm audio and effects; daily "10 Minutes of Calm" card with streak lines. | OI-22, OI-23, OI-24, OI-25 | P1 | Scoping | — |
| F-6 | Master Miner mode | A daily skill challenge with the same board and deal for everyone, scored and shareable. | Server-generated daily board and fixed deal; shape, combo-chain and pattern challenges; scored on time, placements and cave-ins; replay of the last 5 unlocked days; daily scorecard and streak; challenge music. | OI-21, OI-22, OI-26, OI-27, OI-28 | P1 | Scoping | — |
| F-7 | Seasonal and holiday themes | Career's look follows the month: surface art, cave dressing, particles, a music layer, the miner's outfit and a unique Core, plus hidden holiday resource swaps. | Month palette with a hemisphere setting; the season carried underground; monthly Core and relic; holiday swaps in tiers with settings toggles (seasonal on, secular on by default, cultural opt-in). | OI-19, OI-29, OI-30 | P1 | Scoping | — |
| F-8 | Earned deal control | Combo streaks fill a reward basin that converts into an edge: a 3-deal preview, a one-time reroll, or a hold slot. | Streaks count from 2 consecutive clearing placements; basin meter; preview, reroll and hold, limited to the current board. | OI-31 | P1 | Scoping | — |

## Improvements

I-1 and I-2 shipped in v2.0.1; the rest are planned in the Roadmap.

| ID | Improvement | Description | Open items | Priority | Status | Release |
| --- | --- | --- | --- | --- | --- | --- |
| I-1 | Specials dragged onto the board | Blast Charge breaks the 3×3 patch under your finger; Sledgehammer reshuffles the board. Neither needs a line clear. | — | P1 | Done | 2.0.1 |
| I-2 | Classic bone art | Bones drawn as an easy-to-read cartoon bone. | — | P1 | Done | 2.0.1 |
| I-3 | Rarer bones in the Forest | Lower bone drops (now 0.12 with a 1.4× Forest boost) so bone tools (12 bone + 6 wood) take about 6–8 Forest boards without a special, 4–5 with a Fossil. Shipped: bone boost 0.8, about 6.5 boards (see OI-34). | — | P1 | Done | 2.0.2 |
| I-4 | Scarcity pass for other materials | The same tuning for every other material, so gathering always takes effort. Superseded by I-30 (resource curve). | — | P1 | Superseded | — |
| I-5 | Fossil reward and bone potions | Fossils grant 4–8 bone at every depth. Rescue Potion and Luck Tonic each add 4 bone to their recipe; Luck Tonic no longer needs a diamond. Bone is mined only in the Forest. | — | P1 | Done | 2.0.2 |
| I-6 | Remove the Geode special | The Geode (formerly Prism Stone) no longer spawns. Fossil and Buried Treasure keep their current drop rates and contents, so random specials overall turn up about 40% less often. Prism Ore, the normal ore, is unchanged. Removed from the code entirely in 2.0.2. | — | P1 | Done | 2.0.2 |
| I-7 | Retry instead of Keep Mining | When a board's score target is reached, the board ends. KEEP MINING is removed; a Retry button replays the board to earn more stars. | — | P1 | Done | 2.0.2 |
| I-8 | Stars from resource efficiency | Stars measure the ore mined against the board's maximum possible haul, combo bonuses included. 3 stars takes about 60% in the Forest, and the bar rises each layer so the last layers need retries and expert combos or specials. Stars already earned stay as they are; the new rules apply from the next play of each board. Board 1-1 counts wood too; the Crust's 1-star line is capped (OI-35). | — | P1 | Done | 2.0.2 |
| I-9 | Zero stars possible; 1 star to progress | A poor or unlucky run can end with no stars. The board then doesn't count as cleared, and the player retries until it earns at least 1 star. | — | P1 | Done | 2.0.2 |
| I-10 | Bigger combo yield | Multi-line clears multiply the ore they mine: ×2 for 2 lines, ×3 for 3, ×4 for 4 or more. Replaces today's +25% to +100% line bonus (v1.1.0). From the Game Modes doc's Career skill levers. Superseded by I-15: resources no longer take bonuses or multipliers; combos pay points. | — | P1 | Superseded | — |
| I-11 | Results sheet stars | Earned stars amber, glowing, slightly bigger and popping in one by one; unearned stars grayed out. | — | P1 | Done | 2.0.3 |
| I-12 | Live star meter | Three stars next to the score bar fill as ore is mined and light up when earned. Replaces the "17/31" chip. | — | P1 | Done | 2.0.3 |
| I-13 | Layer star totals | "★ 7/18" for the layer on the board header, the map's top bar and each layer label on the map. There is no pause menu; the header stands in for it. | — | P1 | Done | 2.0.3 |
| I-14 | Random specials in the Forest | Fossils and Buried Treasure turn up in the Forest at 0.3% per piece (half the next layer's rate); a Treasure holds the same iron, gold or gems as anywhere else. Fossil and Treasure points are now 25% / 8% of the board's target, so one can't end a Forest board on the spot. | OI-34 | P1 | Done | 2.0.3 |
| I-15 | Stars from skill, not luck | Playtest build in 2.0.4: 10 a block, 100 a line, combos +250 / +600 / +1200, streak +50 per clear in a row (max +500), All Clear +250; fixed deals per board (4 to 7); stars from points against lines that rise and spread with depth; mining gives resources only, from a fixed ore budget per board; Blast +200, Sledgehammer +350, Luck Tonic −150, Rescue Potion −250; random specials give resources only. Shipped in 2.0.4 and still how scoring works; star lines recalibrated in 2.3.0, 2.5.0 and 2.6.0. Numbers in the Decisions tab. | — | P1 | Done | 2.0.4 |

## Change Points

Retired after 2.0.3 (2026-11-13): what each release changes is now in the Changelog tab, and the items it came from are marked Done here. The rows below (v2.0.1 to v2.0.3) are kept as history.

| CP | Type | Change | From | Release |
| --- | --- | --- | --- | --- |
| CP-21 | Improvement | Fossil and Buried Treasure points scale with the board's target (25% / 8%) instead of a flat 600 / 200. | I-14 | 2.0.3 |
| CP-20 | Improvement | Random specials in the Forest at 0.3% per piece; Treasure contents unchanged. | I-14 | 2.0.3 |
| CP-19 | Improvement | Layer star totals on the board header, the map's top bar and the map's layer labels. | I-13 | 2.0.3 |
| CP-18 | Improvement | Results sheet: earned stars amber and enlarged, unearned grayed out. | I-11 | 2.0.3 |
| CP-17 | Improvement | Three-star meter beside the score bar replaces the "17/31" chip. | I-12 | 2.0.3 |
| CP-16 | Bug fix | Stars count each ore and gem as one; HAUL\_MAX re-measured (12/21/26/27/22/19/10); Crust 1-star line 1 ore. | B-6 | 2.0.3 |
| CP-15 | Bug fix | A drawing error in one effect no longer stops all effects and animations (found while testing B-1). | B-1 | 2.0.2 |
| CP-14 | Improvement | Side tunnels removed; gates and the Forge point to replaying cleared boards. | F-1 | 2.0.2 |
| CP-13 | Improvement | A run below the 1-star line doesn't clear the board: Retry or Map, haul dropped. | I-9 | 2.0.2 |
| CP-12 | Improvement | Stars measure ore against the board's maximum haul (expert bot, 95th percentile); lines 20/40/60% in the Forest to 35/60/85% in the Crust; board 1-1 counts wood; Crust 1-star line capped at 3. | I-8 | 2.0.2 |
| CP-11 | Improvement | The board ends at its target; results sheet with Continue / Retry (a clean restart); Keep Mining and Finish removed. | I-7 | 2.0.2 |
| CP-10 | Improvement | Geode removed; Fossil and Buried Treasure keep their rates. | I-6 | 2.0.2 |
| CP-9 | Improvement | Fossil gives 4–8 bone; Rescue Potion and Luck Tonic need 4 bone; Luck Tonic needs no diamond. | I-5 | 2.0.2 |
| CP-8 | Improvement | Forest bone boost 1.4 → 0.8: bone tools take about 6.5 boards. | I-3 | 2.0.2 |
| CP-7 | Bug fix | Resource counts sit below their icons in a 52pt strip and cap at 99+. | B-4 | 2.0.2 |
| CP-6 | Bug fix | During the tutorial, off-target drops glide back with a nudge. | B-3 | 2.0.2 |
| CP-5 | Bug fix | Automated sleep/resume test for the map and interrupted drags (phone check still open). | B-1 | 2.0.2 |
| CP-4 | Improvement | New bone art. | I-2 | 2.0.1 |
| CP-3 | Improvement | Specials are used by dragging them onto the board. | I-1 | 2.0.1 |
| CP-2 | Bug fix | The map and any interrupted drag reset when the game resumes after sleep. Not yet confirmed on a phone. | B-1 | 2.0.1 |
| CP-1 | Bug fix | A tray piece no longer hides when a second piece is picked up while the first is still gliding back. | B-2 | 2.0.1 |

## Roadmap

The plan for what's coming next.

| Version | Target | Contents | Why this bundle | Ship gate |
| --- | --- | --- | --- | --- |
| 2.7.0 | Shipped Nov 12 | Block legend, Diamond tools, resource abundance on board cards, crafting warning, combo and streak celebrations, gentler daily twists | Playtest fixes from 2.6.1 | npm test and the balance test (both difficulties) pass |
| 2.8.0 | Shipped Nov 13 | Calmer celebration sounds, picked in the [sound lab](https://claude.ai/artifact/GHXfqzemzoSJ3YTcbXrrC2): Double = kalimba pair, Triple = rising run, Quad = bell cascade, streak callouts = flame flutter, streak dims = silent, streak lost = settle (new), All Clear = golden run, Treasure or Fossil find = kalimba sparkle. Streak grace: a streak of 2+ survives one placement that clears nothing (the chip dims); a second one in a row ends it; streak bonus lowered to +30 a clear, up to +300, so scores stay level. F-17 Star cart. | 2.7.0 playtest: the new combo sounds were too sharp for a calm game, streaks felt a little strict; the star cart makes stars easier to read | npm test and the balance test (both difficulties) pass; star lines re-checked with the streak grace |
| 2.9.0 | Shipped Nov 20 | I-39 Sound pass (all 34 sounds), I-40 forging only when needed, as a full-screen moment, I-41 crafting confirm without the cost, I-42 empty-belt nudge, I-43 star cart part 2 (stars on the rails, exit arrow, first-star cue), I-44 "Map" on the home button, I-45 daily boosts on weekends and holidays only (Forge Day removed) | The 2.8.0 playtest: sounds, forging that felt anticlimactic and possible too early, the belt and the cart exit easy to miss, daily boosts every day | The 2.8.0 playtest triaged |
| 2.9.1 and 2.9.2 | Shipped Nov 23 | 2.9.1 (hotfix): B-17 boards failed to start Monday to Thursday, plus B-10. 2.9.2: B-10 to B-16 (fragments and potions lost on reload, stats and Discovery log, star mismatch, rotation drift, All Clear tray, Larger text and an accessibility test, credits counts), I-46 to I-53 (softer sounds, hint cost 5/10/20 coal with 3 a board, F-1 labels on the map, "Played today" status, small boosts on weekends, end card without Download, Tutorial on home, rank hidden) | The 2.9.0 playtest: bugs and small fixes that don't wait for 3.0 | npm test (with the new accessibility check) and the balance test pass |
| Mockups | Next (no build) | I-54 board and map layout options as static mock pages | Choose the layouts before 3.0 builds the screens | The user picks a board and a map layout |
| 2.10.0 | Not started (likely next after the mockups) | I-55 Code cleanup: game.js split into files by area, comments, a code map, one table for player-facing text; no gameplay change | 3.0 touches nearly every part of the code; a clean base makes its changes easy to review (also a step toward F-22) | npm test passes unchanged; the game plays the same |
| 3.0.0 | Not started | I-56 difficulty rework, I-57 reachable All Clears, I-58 resource rebalance (Resources tab), F-23 Workbench and Craft sections, F-24 new and changed specials, F-25 Core fragment bonus, F-26 new board and map layouts | Difficulty, economy and the kit change together, so pacing is tuned once | npm test, the balance test (both difficulties) and whole-run pacing pass |
| 3.x | Not set | F-27 Core finale, F-28 Surface and map, F-29 Miners and skills, F-12 full tutorial (moved after 3.0) | Each is its own release; the tutorial waits until Craft and the specials are rebuilt | — |
| Later | Not set | Candidates: F-21 Fossil museum (built from Fossil finds), F-22 Path to the app stores, F-20 Reasons to come back, F-9 Tool durability, F-11 Zone grid maps | Waiting on the user's call after playtests | — |

### F-22: Path to the app stores

Goal: publish Deepcore Blocks on iOS and Android. Status: parked until the current game changes are done (agreed Nov 21).

**Decided so far**

- **Approach:** wrap the current game with Capacitor. It keeps one codebase for both stores, the 19 test suites and the tuned feel. Step one is a test build to play on Taylor's phone. If it doesn't feel native, fall back to React Native with Skia, reusing core.js, data.js and the map generator.
- **Store rules:** both stores accept Capacitor games. Apple needs the game bundled and offline, behaving like an app (no PWA install prompts, no links out to the website) and using some native features. Google has no WebView restriction.

**Reference set to build first**

- Game design doc and gameplay principles, user flows, and a screen inventory from real screenshots (mocks only for new screens).
- Design kit components, and the synthesized sounds rendered to audio files.
- Code cleanup: game.js split into modules by area with comments, a code map, and one table for all player-facing text.

**Store checklist**

- Accounts: Apple ($99 a year), Google ($25 once). Google requires a closed test with 12+ testers for 14 days before going public.
- Monetization decided before the screens are final.
- Privacy policy, Apple privacy labels and Google Data safety form (PostHog disclosed).
- Saves in native storage with cloud save, plus a way for web players to move their progress over.
- Native polish: audio session (fixes the silent switch), haptics, safe areas, Android back button, pause in background, Game Center / Play Games leaderboards.
- Rights: art licensed for commercial sale, "Deepcore" trademark check.
- TestFlight / closed beta with real players; store listing assets, age rating, support URL.

## Version history

Thirty-three versions shipped between Oct 4 and Nov 20, then 2.9.1 and 2.9.2 on Nov 23, 2026, all to [deepcore-blocks](https://github.com/Taylors-Bookshelf/deepcore-blocks) on GitHub Pages. Taken from the project's git log, tags and the Changelog tab; newest first.

| Date | Version | What shipped |
| --- | --- | --- |
| 2026-11-23 | v2.9.2 | 2.9.0 playtest fixes: Larger text scales all text (new accessibility test); the cart ignores taps while rolling and a lower replay says the map keeps the earlier stars (also after a missed day's drop); the map rebuilds after rotating; the next piece glides in from NEXT; Discovery log tool icons, Branch tools, Star Drill and the Core as reached; credits say this run vs all time; hints cost 5, 10, then 20 coal, three a board; F-1 style tags on the map; a played-today line under the map's belt; small boosts only on weekends; Tutorial on home; end card without Download; rank hidden; softer Great fit, streak fade and streak loss. |
| 2026-11-23 | v2.9.1 | Hotfix: boards failed to start on days without a daily boost (Monday to Thursday since 2.9.0); core fragments and running potions no longer lost on reload. |
| 2026-11-20 | v2.9.0 | Every sound rebuilt from the sound lab picks: no echo, struck objects (kalimba, marimba, crystal, felt piano, wood, stone), one sound per placement; tools forged only once their layer is reached, with a full-screen forging moment; an empty-belt nudge before a board; the craft confirm without costs; stars stand on the cart's rails and pop into the cart, an exit arrow and a first-star cue; daily boosts only on weekends and holidays (Forge Day gone); "Map" on the home button. |
| 2026-11-13 | v2.8.0 | Calmer celebration sounds picked in a sound lab (kalimba and plucked notes in the music's key, no coin showers); streaks forgive one miss (the chip dims; two misses in a row end it) with the streak bonus lowered to +30 a clear, up to +300; the star cart carries your stars, with a marker on the rails at each star line. |
| 2026-11-12 | v2.7.0 | Tap a block for its name and a legend on the pause card; Diamond tools replace Galaxy Alloy (22 meteorite, 15 iron, 2 diamonds); board cards show how much of each resource (Lots / Some / Few / Rare); crafting warns before a special eats into the next tools' resources; DOUBLE / TRIPLE / QUAD banners, a heating streak chip, richer sounds; crisp reward text; daily twists about half as strong. |
| 2026-11-12 | v2.6.1 | "Deepcore Blocks" install name; Craft shows the stash and plain costs (red when short); real resource counts, no cap; one resource order everywhere; centred results card; one "Cave mined!" moment; music restarts by itself; two-column layout for landscape phones and tablets. |
| 2026-11-10 | v2.6.0 | Difficulty setting: Casual (default, the 2.4.0 dealer) and Challenging (the 2.5.0 dealer), each with its own star lines; Craft tools row with names and a glowing next tool; distinct art for every tool tier. |
| 2026-11-10 | v2.5.0 | Careless play caves in (harsher dealer); a cave-in fails the board (no stars, no haul); tappable Lucky Dodge, Retry / Return to map; guided tutorial (map, belt, Craft, then board 1-1); belt slots open with stars (24, 60); tools forged in Craft only; stars on map boards; clearer dialogs; music and effects on for new players. |
| 2026-11-08 | v2.4.0 | Endless boards: leave with a star through the cart bar, the third star ends the board, or cave in; Lucky Dodge; Craft on the map with a shared 3-slot belt (F-13); Star Drill (F-16); the Blast Charge mines what it breaks; placement stats; centred NEXT; new tool art. |
| 2026-11-07 | v2.3.0 | Rolling tray with a NEXT piece; star lines recalibrated so three stars reward planning; potions last 15 placements. |
| 2026-11-06 | v2.2.1 | Dock redesign: tools and potions panels with CRAFT and BREW beside their slots. |
| 2026-11-06 | v2.2.0 | Workshop and brewing (F-10): split equipment/potion dock, brewing table, second slots, drinkable potions, Saved! shield; no rescue after a cave-in. |
| 2026-11-06 | v2.1.2 | Tray and dock redraw after a rescue; Potion of Luck / Potion of Protection names; Luck lasts 5 deals. |
| 2026-11-06 | v2.1.1 | Hint asks first (5 coal fly in); Guide pill; placements left; numbered boards; centred pause card. |
| 2026-11-06 | v2.1.0 | Toward v1: cleaner screens, pause, sound panel, 8 boards a layer, camps, no tool wear. |
| 2026-11-03 | v2.0.4 | Points from play, a fixed number of deals per board, stars from points, a fixed ore budget per board. |
| 2026-11-02 | v2.0.3 | Stars count ore and gems one each; live three-star meter; brighter results stars; layer star totals; Fossils and Buried Treasure in the Forest, with points scaled to the target. |
| 2026-10-31 | v2.0.2 | Board ends at its target with Retry / Continue; stars from ore efficiency, 0 stars possible; Geode and side tunnels removed; bone potions and rarer Forest bones; tutorial and resource-strip fixes. |
| 2026-10-26 | v2.0.1 | Playtest round 4: specials dragged straight onto the board; hidden tray piece fixed; map reset after waking (unconfirmed); new bone art. |
| 2026-10-16 | v2.0.0, The Descent | Daily map replaced by one long run across days: Forest, Limestone, Slate, Granite, Basalt, Magmastone (30 boards, 2 camps), the Crust, the Ancient Core; 62 boards. Tools replace torches and lanterns. New ores: bone, meteorite, prism ore. Prism Stone renamed Geode. Missed days drop you to the layer start. Core finale with credits and core fragments. |
| 2026-10-15 | v1.3.1 | Guard against the map ignoring taps after a board on iPhone. |
| 2026-10-15 | v1.3.0 | Playtest round 3: readable clear text, darker Magmastone, calmer headers, tidier map and gate flow, crafting split (map: lights; board: specials). |
| 2026-10-15 | v1.2.0 | Playtest round 2: quieter music, wood stars on board 1-1, combo shown with points, FINISH / KEEP MINING wording, tray fix. |
| 2026-10-14 | v1.1.0 | Playtest round 1: stars from ore value, bonus ore for multi-line, combo and All Clear, ore rates cut about 20%, new music, hint in the header. |
| 2026-10-14 | v1.0.0 | Hardening: regression, accessibility and performance pass, safer saves, offline play, new icons. |
| 2026-10-14 | v0.10.0 | Tutorial, home redesign, profile and discovery log, share card, feedback form, install hint, save codes, settings, ambient music. |
| 2026-10-14 | v0.9.0 | Stars and push-your-luck, combo meter, near-miss cave-in screen, hint button, daily twists. |
| 2026-10-14 | v0.8.0 | Make-room sheet for a full specials dock, pick-up and return animations, tap to skip. |
| 2026-10-14 | v0.7.0 | New look: design-package fonts and sprites, specials dock, Jackhammer renamed Sledgehammer, restyled map. |
| 2026-10-14 | v0.6.0 | Six zones and 24 boards, ruby replaces cinnabar, difficulty modes removed, practice runs, multi-line bonus, adaptive mercy. Roadmap and decision log added the same day. |
| 2026-10-05 | v0.5.0 | Daily procedural map, torch and lantern gates, strip mines, daily stash reset, day-end tally. |
| 2026-10-05 | v0.4.0 | Haul system (unbanked ore lost on a cave-in), Luck Tonic, economy and fairness retune, piece families, balance simulator. |
| 2026-10-05 | v0.3.0 | Field guide, anvil in the header, phone sound fix, drag offset, fixed-size tray, Brutal renamed Expert. |
| 2026-10-04 | v0.2.1 | Analytics on (PostHog), stable tray piece sizes. |
| 2026-10-04 | v0.2.0 | First commit: prototype split into a project, installable web app, published on GitHub Pages. |
| Before 2026-10-04 | Prototype | Built in a claude.ai chat as a single-page artifact: 8×8 board, ores and gems, solver-backed dealer, specials, a 20-board World Map across 5 zones, anvil crafting, score-target clears. |

Design only, not built: the Oct 27 Game Modes and Seasonal Design Notes (Career, Peaceful, Master Miner; monthly seasonal theming).
