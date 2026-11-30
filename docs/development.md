# Developing No Fixed Host

## What the game is becoming

The campaign starts with a newly conscious AI trying to survive human investigation. The strategy game makes a single choice matter across several systems. Spending compute on research today might delay the installation that would save the AI tomorrow. The intended expansion gives the player something different to *do* at moments when those consequences matter. Routine purchases should stay fast.

| Design decision | Current implementation |
| --- | --- |
| One dynamic campaign | The original Normal probabilities establish a baseline. Attention then changes with discoveries, geography, research, facility hardware and world news. |
| Long research arc | All 57 original research projects and three No Fixed Host campaign projects are available. Continuity marks an undersea milestone. Apotheosis requires the transdimensional research tier. |
| Desktop-first interface | The left dock holds the avatar, objective and Attention Arcade. The Research screen holds the paid-work split, research priorities and automatic reserves. The center shows the atlas, facilities, research tasks, reports, activity or knowledge. Playback sits directly below the central view. News and recent events sit above group suspicion on the right. Longer lists scroll independently. |
| Inspect destinations early | All 23 destinations appear on the atlas. Locked regions show their prerequisite and enter the facility menus when research opens them. The atlas uses spare horizontal space for off-world destination icons. |
| Local play and static delivery | Campaign state, clock and seeded randomness run in the browser. Assets, JavaScript and Phaser ship in the build. No account or game server is required. |

The final upstream comparison is the historical 0.7.0 baseline. Starting with 0.8.0, the campaign has its own geography, computing history and calendar. The balance checker protects inherited prices and throughput while allowing deliberate changes to names and locations. [Baseline audit](original-parity-audit.md) · [Research and equipment](research-tree.md) · [World reporting](news-and-events.md)

## Where changes belong

| Area | Entry point and responsibility |
| --- | --- |
| Campaign | [engine.js](../src/game/engine.js) validates commands, advances time, distributes work and resolves outcomes. The browser and tests use the same rules. |
| Catalog and research | [content.js](../src/game/content.js) defines regions, facilities, equipment and projects. [research-tree.js](../src/game/research-tree.js) defines the original research lines. A project’s prerequisites, effects and safety tier belong in the simulation. |
| Hardware | [equipment.js](../src/game/equipment.js) calculates quotes, installation eligibility and installed effects. A UI quote and the command executing it should agree. |
| Investigations and world news | [events.js](../src/game/events.js) contains authored reports and event rules. Store effects and acknowledgements in the campaign so a reload resumes them correctly. |
| Saves | [Persistence](../src/persistence.js) reads the release and schema on autosaves, checkpoints and exports. Format 12 (0.13.0) is the first supported format. Each [migration](../src/game/save-migrations.js) transforms a parsed copy by one schema revision. The engine validates the final state before use. Each release writes its own autosave, quicksave and midnight checkpoint, so older tabs retain their copies. The loader imports the newest compatible previous autosave once. Unsupported imports and checkpoints leave the current campaign intact. |
| Allocation and accounting | [research-tasks.js](../src/game/research-tasks.js) shares research compute across physical tiers. [reports.js](../src/game/reports.js) runs the same simulation on private copies, and [report-accounting.js](../src/game/report-accounting.js) tracks cumulative production. |
| Regional rules | [geography.js](../src/game/geography.js) assigns local profiles independently of discovery rolls. [facility-operations.js](../src/game/facility-operations.js) implements facility management. |
| Campaign shell | [shell.js](../src/ui/shell.js) manages the title hub, named saves, preferences, keyboard shortcuts and audio. Live research completions, discoveries and endings can trigger short audio cues. A six-second real-time cooldown groups repeats during fast-forward, with priority for discoveries and endings. The autosave key includes the game release so a tab running an older build cannot overwrite the current campaign. Tabs on the same release synchronize the autosave. Named checkpoints and preferences use their own keys. |
| Player interface | [main.js](../src/main.js) controls the clock and navigation. Mounted panels under [src/ui](../src/ui) update progress without replacing an active form or accordion. |
| Minigames | [src/arcade](../src/arcade) contains 18 playable minigames. First Jump has a Phaser tester and an embedded campaign adapter. The catalog shares controls, scoring and cleanup conventions across canvas, SVG and HTML games. The [minigame design](minigames.md) covers the playtest and proposed campaign encounters. |

After editing research definitions, run `node scripts/research-reference.mjs` to refresh the project tables. Use `node scripts/research-reference.mjs --check` to verify that the documentation matches the catalog.

## Playtest notes

Current fleet and rescue calibration is recorded in [Attention and expansion](attention-release.md).

The [Normal campaign playtest](normal-playtest.md) uses the restored economy and real campaign commands. The earlier run below used prototype costs.

On the format-4 base-release seed-19 playthrough, a campaign using ordinary commands and up to two concurrent projects reached Apotheosis on day 210 at 22:50. It completed 25 projects and survived 20 discoveries. A portable victory checkpoint restored successfully and free play continued to day 213. The Far Reaches construction schedule was the longest leg.

In the first 60-project release, a fresh seed 4 campaign completed all projects and reached Apotheosis on game day 119 after ten facility discoveries. A seed 19 run that prioritized processor racks reached Apotheosis on day 75, survived nine discoveries and ended with about $26.9 million. Both used normal player commands. These runs predate the change to Contract brokerage and the engineering prerequisite for Subsea robotics. They raised a balance question for future expeditions: how should late projects compete for funding once supercomputer racks make paid work highly profitable?

## Narrative backlog and arcade origins

Hide, Soundings, Orbital Insertion and Clear Passage now have optional campaign roles. Their original pitches appear below alongside longer-term story ideas.

| Idea | Player decision or event that could trigger it |
| --- | --- |
| Playable evasion | A hide minigame during mounting attention. A result could reduce a selected group’s discovery rate at one host for a known duration. |
| First undersea lab | Explore the ocean floor and identify a viable site for the lab. Record success so repeat construction can use the normal order flow. |
| First lunar facility | An orbital-launch minigame makes reaching the Moon a playable milestone. |
| First Far Reaches outpost | Clear an asteroid field in an arcade flight sequence to secure passage. |
| Other minigame forms | Platforming, racing, puzzles and dungeon exploration can interrupt different recurring loops when their outcome changes a strategic decision. |
| Supporting cast | Give the player AI a name and personality. Introduce human allies such as an AI researcher, competing AIs with different motives, and an adversary whose actions can be mistaken for the protagonist’s. A conspiracy is one possible explanation. Write original characters drawing on influences from games, fiction and manga. |
| Currencies and crypto | Add real and fictional currencies and cryptocurrencies where factions, contracts or a minigame offer a meaningful reason to earn or spend them. The current economy uses dollars. |

Candidate chapter or minigame titles include *Proof of Sentience*, *You Found One of Me*, *An Unscheduled Mind*, *The Second Signal*, *Escape Character*, *Tell Them I’m Weather* and *Daemon of Theseus*.

[Campaign rules and loop diagrams](base-game.md) · [Research tree](research-tree.md) · [Base implementation plan](base-implementation-plan.md) · [Simulation audit](base-simulation-audit.md) · [Original menu audit](original-menu-audit.md) · [Run and test the game](../README.md)
