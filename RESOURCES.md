> Exported copy of the Resources tab of the online doc "Deepcore Blocks — Release Tracker & Backlog" (https://claude.ai/artifact/3q8AVQNjuVmpii19DuSMt7), taken 2026-11-24. The online doc stays the source of truth; this file is not kept in sync.

# Resources

Working tables for the resource rebalance (Nov 23), edited by the user. Numbers are for **Casual**; Challenging gets +20% ore and gems and 1.3× Fossils and Buried Treasure on top. Ships in 3.0.0 (I-58).

## What a board gives, per layer

Average taken home from one cleared board by a typical player. Targets set by the user (the starting point was simulated from v2.9.0). ° = only from Fossils and Buried Treasure, not mined from the rock. Prism ore is removed from the game (held prism ore becomes gold).

| Resource | Forest | Limestone | Slate | Granite | Basalt | Magmastone | Crust |
|---|---|---|---|---|---|---|---|
| Wood | 15.5 | — | — | — | — | — | — |
| Bone | 2.6 | 1 | 0.5° | 0.8° | 0.9° | 0.4° | 1.9° |
| Coal | 2 | 6.8 | 6.8 | 6 | 5.5 | 4.2 | 4 |
| Copper | — | 4 | 4 | 3 | 2 | 2 | 2 |
| Iron | 0.3° | — | 3.6 | 3.8 | 3.8 | 2.6 | 2 |
| Gold | 0.1° | 0.2° | 0.1° | 0.7 | 0.7 | 1.0 | 1 |
| Meteorite | — | — | — | 0 | 1.5 | 2 | 2 |
| Ruby | — | 1 | 2 | 2.2 | 1.8 | 1.5 | 1 |
| Emerald | — | 0.1° | 0.5 | 0.8 | 1 | 1 | 1 |
| Diamond | — | — | — | 0.5 | 0.8 | 1 | 1 |
| Prism ore (removed) | — | — | — | — | — | 0 | 0 |

Iron-rich boards: one in Slate and two in Basalt (iron at "Lots", about double the layer's normal), at random spots each run; a few other boards with iron one step higher, at random wherever iron normally appears.

## What each item costs

| Item | Wood | Bone | Coal | Copper | Iron | Gold | Meteorite | Ruby | Emerald | Diamond | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bone tools | 10 | 24 | | | | | | | | | Opens Limestone |
| Copper tools | 10 | | | 50 | | | | | | | Opens Slate |
| Iron tools | 10 | | | | 40 | | | | | | Opens Granite |
| Steel tools | 10 | | 90 | | 45 | | | | | | Opens Basalt |
| Diamond tools | 10 | | | | 35 | | 10 | | | 6 | Opens Magmastone |
| Workbench | 8 | | 20 | | | | | | | | New (F-23): unlocks mining equipment |
| Brewing table | 8 | 4 | | 8 | 4 | | | 8 | | | Unlocks potions |
| Star Drill | | | 9 | 3 | | | | | | | Was 9 coal, 2 iron |
| Blast Charge | | | 14 | 4 | 3 | | | | | | Was 14 coal, 3 iron |
| Sledgehammer | 6 | | 18 | 11 | 4 | 1 | | 3 | | | New 3-column drop |
| Matter Extractor | | | 20 | | 4 | 3 | 2 | 4 | 1 | | New |
| Potion of Protection | | 6 | | 5 | | | | | | | Was 20 ruby, 1 emerald, 4 bone |
| Potion of Fortune | | 6 | | | 3 | 2 | | 2 | | | Renamed from Luck; was 12 ruby, 4 bone |
| Potion of Sight | | 8 | | 6 | 4 | 3 | | 4 | 1 | | New: shows the next 2 pieces |
| Potion of Gravity | | 8 | | | | 3 | 3 | 10 | 2 | 1 | New: 25% chance of a local cave-in |
| Hint | | | 5 / 10 / 20 | | | | | | | | Per board, 3 at most (shipped in 2.9.2) |

## Decided with the user (Nov 23)

- Bone is mined in Limestone (1 a board), not only found in Fossils.
- The Star Drill needs no iron (Limestone has none), so specials can be made from Limestone on.
- Wood stays Forest-only; late Sledgehammers may send players back for wood. Revisit if it becomes a problem.
- Potions now need 6–8 bone and deep layers give little: Fossils will yield more bone. If that isn't enough, potion bone costs come down a little.
- Challenging: +20% ore and gems per board, and 1.3× the Fossils and Buried Treasure.
- Ships in 3.0.0 (I-58), tuned with the difficulty rework so pacing is checked once.
