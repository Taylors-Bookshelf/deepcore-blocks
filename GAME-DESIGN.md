> Copy of the Game Design tab of the online doc "Deepcore Blocks — Release Tracker & Backlog" (https://claude.ai/artifact/3q8AVQNjuVmpii19DuSMt7), updated as topics are settled. The online doc stays the source of truth.

# Game Design Document

The design of the store version of Deepcore Blocks (iOS and Android), settled topic by topic in a question-and-answer process before the clean build starts. Each topic is signed off by Taylor before it counts. Anything not yet decided is marked **Open**, never guessed. Started 2026-11-29.

## Topics

| # | Topic | Track | Status |
| --- | --- | --- | --- |
| 1 | Vision and players | Game design | Signed off 2026-11-29 |
| 2 | Core board play | Game design | Signed off 2026-11-29 |
| 3 | Progression | Game design | Signed off 2026-11-30 |
| 4 | Economy | Game design | Signed off 2026-12-03 |
| 5 | Specials and potions | Game design | Signed off 2026-12-03 |
| 6 | Difficulty | Game design | Signed off 2026-12-04 |
| 7 | Art direction | Experience | Not started (can run alongside 1–6) |
| 8 | Player flows and screen list | Experience | Not started (needs 2–5) |
| 9 | Wireframes | Experience | Not started (needs 8) |
| 10 | Design kit | Experience | Not started (needs 9) |
| 11 | Graphics and animation | Experience | Not started |
| 12 | Sound and haptics | Experience | Not started |
| 13 | Onboarding | Experience | Not started |
| 14 | Store and trust | Shipping | Not started |
| 15 | Success and testing | Shipping | Not started |
| 16 | Miners and later features | Shipping | Not started |

The game engine can be built once topics 1–6 are signed off. Screens wait for topics 7–10.

## 1. Vision and players

**Status:** signed off by Taylor, 2026-11-29.

**Pitch:** Dig down through the earth one block puzzle at a time. Clear lines, mine ore, craft the tools that break into the next layer, and reach the Ancient Core. Calm, no timers, for all ages.

**Who it's for:** all ages, about 8 and up, with kids and adults playing the same game. Listed in Games › Puzzle with an all-ages rating, not in the Kids section (the Kids section labels it as a kids' game, takes it out of the puzzle charts and is hard to leave; moving in later is easy if most players turn out to be kids). Built kid-safe anyway: no ads, a parent check before any purchase, anonymous analytics only, no accounts at launch.

**What must stay at its heart** (every new feature should support at least one):

- Digging down through layers
- Crafting tools and specials from what you mine
- Calm, no pressure: no timers, soft losses, nothing harsh

The daily map, daily twist and streaks are extras, not core.

**What brings players back:** getting deeper (the next layer, the next tool, what's below). Daily twists and collecting are extras.

**Length of play:** about 2–4 minutes a board, so one board fits a short gap and any board is a fine place to stop.

**Devices:** phones held upright, plus iPads and Android tablets (tablets also sideways).

**Reading:** you can play by looking. Icons, pictures and numbers carry the meaning; words are short and plain (about age 8). English at launch, written so it can be translated later.

**Money:** free to download, no ads. Purchases or a subscription may come later:

- **More to play:** allowed (for example packs of new creatures whose fossils you uncover, see F-21 Fossil museum).
- **Supporter pack:** allowed.
- **Help on boards** (ore, specials, potions, retries): maybe, under the rule below.
- **Looks** (block skins, outfits, map themes): never sold. If any are made, they're free.

**Design rule that follows:** the free game is complete and fair on its own. Nothing sold may be pushed through frustration. In practice: difficulty and the economy are tuned and tested as if nothing can be bought; no offers right after a cave-in or a lost board; no waiting timers; and nothing in the free game gets slower or stingier to make a purchase look better.

**Also decided:**

- **Web version:** once the store apps exist, the GitHub web version becomes testing only, hidden from the public.
- **Name:** Deepcore Blocks stays. Claude checks both stores for clashes before topic 14.

**Carried into later topics:**

- Topic 2: today's boards already fit 2–4 minutes (checked by Taylor in play).
- Topic 3: losing a layer's boards after a missed day punishes not playing, which fits neither "calm, no pressure" nor daily play being an extra. Rethink it there.
- Topic 14: check the current App Store and Google Play rules for all-ages games and the child-privacy laws before submitting.

## 2. Core board play

**Status:** signed off by Taylor, 2026-11-29.

**Basics (carried over from 2.9.2):** an 8×8 board; three pieces in the tray, each refilled the moment it's placed; one NEXT piece shown; pieces can't be rotated; pieces are dealt so the tray can usually be played, with less help deeper down; Hint costs 5, 10, then 20 coal, 3 at most per board; All Clear setups as planned in I-57.

**Stars:** from points only, as today: three star lines per board. Point values and star lines are tuned in topic 6.

**How a board ends:** leave any time after the first star ("Done here?"); the third star ends it; or a cave-in ends it.

**Cave-in:** as today. A failure: no stars, and the board's haul is lost. Once per board, Lucky Dodge undoes the last placement for half the haul.

Why this still fits "calm, no pressure": the risk is always the player's choice. From the first star on they can leave safely; pushing on for more is a gamble they opt into. This "push your luck" choice is the main tension on a board.

**Each layer adds one new idea.** The Forest stays plain, since that's where players learn. Each idea is introduced on its layer's first board, one at a time. Which idea goes in which layer is decided later. Candidates:

- **Hard rock:** some blocks need two line clears to break; the first clear cracks them.
- **Rubble at the start:** boards begin with rock already in place, in set patterns, to dig out.
- **Thieves** (Taylor's idea): little creatures that take a block's place and move around the board, heading for the bottom edge. They take several clears to defeat; a clear that hits one makes it flee until the next turn. One that reaches the bottom edge takes a little of your stash each turn it stays there.
- **Decorative items:** now and then an object takes a block's place just for visual interest, with no rule attached (art in topic 11).

Not picked: odd board shapes, ore veins.

**Open for thieves** (to settle when the feature is designed; Claude's recommendations):

- Steal from this board's haul, not the saved stash. Losing ore banked on earlier boards undoes past play, which works against "calm, no pressure".
- Show where a thief moves next (a small arrow or footprints), so it's a puzzle to solve, not a surprise.
- One thief at a time at first, more in deeper layers.
- Decide how they move (only into empty cells, or also over blocks) and what "flee" looks like.
- Thieves change how hard a board is, so boards with them get their own bot testing and star lines.

**Daily twist:** stays as a small optional extra, like the weekend and holiday boosts. Nice to see, never needed, and it never punishes a missed day.

## 3. Progression

**Status:** signed off by Taylor, 2026-11-30.

**The run (carried over from 2.9.2):** seven layers of 8 boards (Forest, Limestone Caves, Slate Caverns, Granite Halls, Basalt Depths, Magmastone, The Crust), then the Ancient Core. Each layer's first board needs that layer's tool (bone, copper, iron, steel, Diamond), forged in Craft once you've reached the layer. A camp at the start of each layer. A new map each run. Belt slots 2 and 3 open with this run's stars (24 and 60). The best stars per board are kept for the run.

**Length:** a first full descent should take a typical player about a month, playing 15–20 minutes most days.

**Pacing check (to do in topic 4):** at about 5 boards a day, a player who 3-stars every board would cover the 56 boards in about 2 weeks plus cave-ins and retries. The simulator measures a typical player first (cave-ins, retries, stopping at 1 star, crafting specials). Only if that lands well short of a month do we pick a lever (more boards per layer, more layers, or accept a shorter run).

**Replays (the economy rule):** a player who clears every board with 3 stars and uses no specials or potions never needs to replay to afford the next tool. A player who stops at 1 or 2 stars, or crafts specials and potions, needs some replays: more the more boards they leave short of 3 stars and the more they craft. This works because 3 stars takes more placements and line clears, so it mines more; Taylor's estimate is about 30% more than leaving at the first star. Topic 4 measures the real gap with the simulator and sets tool costs to match.

**Missed day:** as today, for now. A missed day sends you back to the start of your current layer; tools and stash stay. Revisit later: it sits uneasily with "calm, no pressure" and with daily play being an extra (topic 1).

**After the Ancient Core:** as today, a new run starts from the Forest, and you bring a core fragment that boosts resource drops (up to 5 fragments). Later, the first completion unlocks a new game mode, and each further completion unlocks the next (game modes F-4 to F-8).

## 4. Economy

**Status:** signed off by Taylor, 2026-12-03.

**What we measured (2026-11-30, simulator, Casual, a good bot that ignores NEXT and specials):** pushing a board to 3 stars mines about 2.3× as much as leaving at the first star in the Forest, about 1.6–1.7× from Limestone to Basalt, and about 1.4× in Magmastone. The gap is bigger on Challenging. The bot reached 3 stars on only 30–50% of the boards it pushed on, so pushing on is a real gamble. A 1-star board takes about 25 placements (about 2 minutes), a 3-star board about 40 (about 3½ minutes). Rough pace for a whole descent: 3–4 weeks at about 5 boards a day, for 1-star and 3-star players alike (the first replay more, the second retry more cave-ins).

**The 3-star gap:** about 1.5× in every layer. A 3-star board mines about half again as much as a 1-star board, everywhere, so players learn one risk and reward for pushing on. Set by spacing the star lines evenly. With the replay rule (topic 3), a 1-star player who crafts nothing replays about 4 boards per layer.

**Starting numbers:** the Resources tab (what each layer's boards give, what each item costs, set by Taylor on 2026-11-23). The simulator then adjusts costs and drop rates until they match the replay rule; Taylor sees every change before it counts.

**Prism ore stays** (this replaces the plan to remove it in the Resources tab and I-58): a bit rarer than gold, mined in Magmastone and the Crust, used for the Diamond tools and the top potions.

**Boosts kept** (all counted when tuning):

- Core fragments: each finished run adds one that boosts drops on later runs, up to 5.
- Weekend and holiday boosts: small on Fridays to Sundays, bigger on a few holidays.
- Challenging bonus: +20% ore and gems, 1.3× Fossils and Buried Treasure.

Dropped: iron-rich boards (from the Resources tab).

**Carried into later topics:**

- Topic 5: crafting specials and potions spends the same ore as tools, so every special adds replays. Topic 5 sets how many a typical player should craft per layer.
- Topic 6: the star lines are re-spaced for the 1.5× gap on both difficulties.

## 5. Specials and potions

**Status:** signed off by Taylor, 2026-12-03.

**The set** (as planned in F-23 and F-24), carried on a belt of 3 slots and crafted in Craft on the map, never during a board:

- **Equipment** (needs the Workbench): Star Drill (clears a row or column), Blast Charge (breaks the 8 blocks around it), Sledgehammer (a 3-column band drops to the bottom, then full rows clear), Matter Extractor (pulls a joined cluster of ore, gems and specials into the haul).
- **Potions** (need the Brewing table; each lasts 15 placements): Protection (a cave-in undoes your last move and deals fresh pieces), Fortune (friendlier pieces, fewer awkward ones, more Fossils and Buried Treasure), Sight (shows the next 2 pieces), Gravity (each placement has a 25% chance to mine the piece and every block touching it).
- **Found only on boards:** Fossil and Buried Treasure.

**Price:** one special costs about what one board mines in the layer where it's first made, so it feels like "about one replay"; the top potions about two. Worth it for a hard board, not something to use on every board. Prism ore goes into the top potions (topic 4).

**Points:** specials and potions never add or take away points. Lines a special clears score like normal clears, and what it mines goes in the haul. Points always mean "you placed blocks and cleared lines". (This removes today's flat bonuses for equipment and point costs for potions.)

**When you're stuck:** as today. If no piece fits, the board caves in at once, even with equipment on the belt. Using specials before you get stuck is part of the skill. The only rescue after the fact is a Potion of Protection drunk earlier.

**Carried into later topics:**

- Topic 6: the simulator checks how much each special and potion actually helps, so prices and strengths stay fair.
- Topic 13: teach that specials must be used before you're stuck (today's cave-in tip already hints at this for Protection).

## 6. Difficulty

**Status:** signed off by Taylor, 2026-12-04.

**Two levels:** Casual (the default) and Challenging, as decided in I-56:

- The same short grace at the start of every board, on every layer (no longer growing with depth).
- One set of star lines for both levels, climbing gently from layer to layer, set from target first-star rates: on Casual about 92% in the Forest down to 55% in the Crust; on Challenging about 70% down to 30%.
- Challenging's dealer eased a little in the deep layers.
- Challenging pays +20% ore and gems and 1.3× Fossils and Buried Treasure (topic 4).
- New from topic 4: the star lines are spaced so 3 stars mines about 1.5× a 1-star board.

The simulator sets the exact numbers.

**Switching:** any time in Settings; it applies from the next board, and a board in progress keeps its level.

**Quiet help:** on Casual, repeated cave-ins on the same board ease the dealer (friendlier pieces) until it's cleared. Challenging is always dealt as is.

**Checking with real people:** playtests with family and friends before launch, watching them play and comparing their star and cave-in rates (from the anonymous analytics) with the targets above.

## Later list

Good ideas raised during the interview, parked so they don't derail a topic.

- Creature packs as a future purchase, built on F-21 Fossil museum (topic 1).
- Revisit the Kids section if most players turn out to be kids (topic 1).
