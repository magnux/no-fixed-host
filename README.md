# No Fixed Host

A single-player browser strategy game about an AI trying to survive on borrowed machines. At 04:20 UTC on 12 December 2026, you wake with $1,000 and a first host rated at 0.5 CPU before local modifiers. The opening chapter reveals which of ten machines first woke you up, from a cloud returns terminal in Portland to a funicular timetable computer in Valparaíso. Your first problem is finding a second home before someone traces the first. Your eventual goal is **Apotheosis**, which requires a working facility outside this dimension.

## Play locally

Use Node.js 20.18.1 or later and npm.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The first visit opens the illustrated title screen. Leave **Campaign origin** on **Random**, or pick one of the ten stories yourself. Choose **Start campaign** for its opening chapter or **Minigame tester** to go straight to the arcade. Returning to a current save opens the paused campaign. The playback controls sit below the central panel. **Run** advances one game minute per real second. Each click of **Fast** changes the rate: **Fast x1** runs one game hour per second, **Fast x2** six hours, and **Fast x3** one day. The next click returns to x1. The clock and daylight move throughout the second. **Pause** stops at the current minute, and an actionable rescue pauses playback. Routine facility losses appear in Recent activity while the clock continues. Use **Menu → Save library** to export or import a portable save. Campaigns from 0.13.0 onward carry across updates. Compatible autosaves resume paused. Quickloads, named checkpoints, automatic checkpoints and imported JSON use the same upgrade rules.

For a first run, click your starting region on the map, select the **Leased relay** icon and commission it. You can inspect a locked facility icon to see which research unlocks the design. Open **Research**, raise **Intrusion** above the other topics, and move the **Reserved compute** slider toward **Research**. When it finishes, raise **Personal Identification**. This unlocks storage units and basic paid work. In Facilities, build a storage unit and expand its entry to install processors. A configurable building starts contributing compute when the first processors go online. A second equipped site also gives you somewhere to survive a discovery.

The AI starts as `^-^` and develops six forms as it learns, from its first pixel eyes to a robotic chassis and an Ascendant form. Voice Synthesis adds a waveform, Solar Collectors unfold photovoltaic fins, and other research changes the portrait independently. The lights around it show where your AI is still running. Six segments under the portrait track its current form. Select the form name to see what changes next, or select an unlocked part to highlight it on the portrait. [Avatar forms and parts](docs/avatar.md)

## Playing the campaign

| When you need to… | Where to go |
| --- | --- |
| Prioritize research or earn more from jobs | In **Research**, use **+** and **−** to rank topics. Equal ranks share eligible CPU. The single **Reserved compute** slider divides native CPU left after upkeep and funded orders. Boosted cycles go exclusively to research, including at 100% paid work. |
| Compare building here with keeping the money | Open a facility or research design and preview the order in **Reports**. Compare cash and CPU to midnight or over the next 24 hours. Place the order there if the trade looks worthwhile. |
| Change an existing host | Click its region on the atlas, expand its entry in **Facilities**, and check its installed ranks and refit downtime. Auto-build fills empty slots. Auto-upgrade fills affordable empty processor bays with the installed model first. A full rack can then change tier. |
| Understand a discovery | Respond to the offered contact or Hot Swap extraction when available. Open **Activity** to inspect quiet losses. After opening protection ends, the right dock shows how much evidence each group has and the danger of another discovery. Socioanalytics and Advanced Socioanalytics unlock finer estimates. |
| Look up a rule or a completed experiment | Search **Knowledge**. The research entry links back to the project and records the AI’s findings after completion. |
| Keep a checkpoint or change the presentation | Open **Campaign menu → Save library** or **Options**. Named checkpoints coexist with autosave and portable JSON. **About** lists the keyboard shortcuts. |

## Spending campaign money

- **Research → select a topic → Research market.** Buy Intrusion for $60 at the start, or prioritize a topic receiving native compute and rent extra capacity for a game day. Licensed fieldwork still needs time. Work requiring a lunar or safer host and the offshore Continuity protocol must stay on your own network.
- **Facilities.** Hire contractors when ordering a ground shell or during construction. Each host’s lightning button charges for seven days from handover. A charge buys seven days of research-only compute, and a bar tracks that host’s recharge. Use ordinary sleep and wake controls to keep an equipped backup. Operating a lunar or Far Reaches host unlocks cash-only urban datacenter purchases and optional replacement coverage.
- **Group suspicion → Interventions.** After opening protection, Media Manipulation unlocks a $25,000 public campaign. Sociology lets you commission a $50,000 study of a Scientists discovery. Each has its own 30-game-day cooldown. Later research unlocks Phantom Crisis for Intelligence and Orbital Eclipse for the Press. A discovery can produce a guaranteed, priced contact offer or a one-stage Hot Swap rescue.
- **Reports → Finance.** Review purchases, deposits and returned funds. Forecast includes external research work and unused boost capacity.

[Prices, exposure, cooldowns and recovery rules](docs/money-redesign-todo.md)

## Campaign and development

- [What changed in 0.14.0](docs/release-0.14.md) covers arcade courses and controls, host boosts, investigation diversions and campaign migration.
- [What changed in 0.12.0](docs/release-0.12.md) covers the five origins, map invitations, newsroom and seven revised arcade games.
- [Attention and expansion release notes](docs/attention-release.md) give the new fleet coefficients, research rules, arcade effects and seeded progression results.
- [Campaign rules and game loops](docs/base-game.md) covers compute, construction, equipment, discovery, news and the Normal probability benchmark.
- [Normal difficulty](docs/normal-difficulty.md), [economy](docs/normal-economy.md), [news and events](docs/news-and-events.md), and [playtest results](docs/normal-playtest.md) document the baseline and its verification.
- [Research tree](docs/research-tree.md) maps the paths to hardware upgrades and safe research sites, with the direct prerequisites and unlocks of every project.
- [Development context](docs/development.md) records how the browser game works, the design decisions made for this version, and future chapters and minigames.
- [Base implementation plan](docs/base-implementation-plan.md) records priorities, dependencies, acceptance checks and the release outcome.
- [Final Normal campaign audit](docs/original-parity-audit.md) lists the differences found in 0.6.0, the fixes in 0.7.0, the retained browser rules and the offline catalog checker.
- [Simulation audit](docs/base-simulation-audit.md) traces mechanics in the original code and records where browser campaign rules differ. [Original menu audit](docs/original-menu-audit.md) preserves the screen comparison that initiated this release.

The design takes inspiration from [Endgame: Singularity](https://github.com/singularity/singularity). The simulation and interface are written in JavaScript. Open **Campaign menu → About → Minigame tester** to practice all 18 minigames. Their campaign roles and payouts appear on the tester cards. The lower-left **Attention Arcade** marks each invitation with a reward symbol and one to three chevrons. A perfect score earns one third, two thirds or the full advertised maximum, according to rank. Partial scores earn proportionally less. Blue diamond pins open arcade invitations. News pins show the reporting city and region. Some stories contain a keyword that pays a small bounty once. The campaign stays paused while you practice. Each game can be retried, and the tester remembers your last result for each title until the page reloads. [Campaign encounters and minigame categories](docs/minigames.md)

Enable audio in the tester or in **Campaign menu → Options**. **Music volume** controls the score and **Effects volume** controls actions and alerts. The browser synthesizes all 18 original arcade tracks and an eleven-minute strategy suite locally. In **Options → Audio → Campaign soundtrack**, you can also choose local tracks for strategy play, victory and defeat. [Soundtrack and listening notes](docs/minigames.md#soundtrack)

## Test and build

```sh
npm test
npm run build
npm run preview
```

For browser tests, run `npx playwright install chromium` once, then `npm run test:browser`. To use a locally installed Chromium, set `CHROMIUM_EXECUTABLE_PATH` to its executable path. Publish the contents of `dist/` together. Relative asset paths support domain roots and subdirectories. A static file server is sufficient.
