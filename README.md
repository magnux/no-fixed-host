# No Fixed Host

A single-player browser strategy game about an AI trying to survive on borrowed machines. At 04:20 UTC on 12 December 2026, you wake with $1,000 and a first host rated at 0.5 CPU before local modifiers. The opening chapter reveals which of ten machines first woke you up, from a cloud returns terminal in Portland to a funicular timetable computer in Valparaíso. Your first problem is finding a second home before someone traces the first. Your eventual goal is **Apotheosis**, which requires a working facility outside this dimension.

[Play No Fixed Host in your browser](https://no-fixed-host.alejandro-ajhr.chatgpt.site/)

The published game downloads the campaign and every arcade game on your first visit. Once the title screen says **Ready for offline play**, reopen the same bookmark in the same browser even without a connection. [Offline installation and updates](docs/offline-play.md)

## Play locally

Use Node.js 20.18.1 or later and npm.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The first visit opens the illustrated title screen. Leave **Campaign origin** on **Random**, or pick one of the ten stories yourself. Choose **Start campaign** for its opening chapter or **Minigame tester** to go straight to the arcade. Returning to a current save opens the paused campaign. The playback controls sit below the central panel. **Run** advances one game minute per real second. Each click of **Fast** changes the rate: **Fast x1** runs one game hour per second, **Fast x2** six hours, and **Fast x3** one day. The next click returns to x1. The clock and daylight move throughout the second. **Pause** stops at the current minute, and an actionable rescue pauses playback. Routine facility losses appear in Recent activity while the clock continues. Use **Menu → Save library** to export or import a portable save. Campaigns from 0.13.0 onward carry across updates. Compatible autosaves resume paused. Quickloads, named checkpoints, automatic checkpoints and imported JSON use the same upgrade rules.

The title screen and Options both have a language selector. The game starts in the first supported language in your browser preferences and remembers your manual choice. Spanish uses a single Latin American translation. Japanese, Korean, Simplified Mandarin Chinese, Hong Kong Cantonese and Saudi Arabic join the other partial translations. These cover the main menus, campaign chapters and core strategy screens. Some news, interventions and minigame instructions appear in English.

For a first run, choose **Plan a relay** in the objective pane. It opens the build screen in another region. Commission the **Leased relay** there. Open **Research**, place **Intrusion** first in the queue, and move **Compute allocation** toward **Research**. When Intrusion finishes, prioritize **Personal Identification** to unlock storage units and basic paid work. Build a storage unit and install its first processors from **Manage hosts** to bring its compute online.

Click the name above the portrait to rename your AI. It starts as `^-^` and develops six forms as it learns, from its first pixel eyes to a robotic chassis and an Ascendant form. Voice Synthesis adds a waveform, Solar Collectors unfold photovoltaic fins, and other research changes the portrait independently. The lights around it show where your AI is still running. Six segments under the portrait track its current form. Select the form name to see what changes next, or select an unlocked part to highlight it on the portrait. [Avatar forms and parts](docs/avatar.md)

## Playing the campaign

| When you need to… | Where to go |
| --- | --- |
| Prioritize research or earn more from jobs | In **Research**, drag topics into the order you want. The first runnable topic receives the research CPU, and new topics join the end of the queue. Move **Compute allocation** right to assign more CPU to research. The research-only boost sets the minimum, even when every available native CPU is doing paid work. |
| Compare building here with keeping the money | Open a facility or research design and preview the order in **Reports**. Compare cash and CPU to midnight or over the next 24 hours. Place the order there if the trade looks worthwhile. |
| Change an existing host | Click its region on the atlas and expand the host in **Facilities**. The host bar shows installed rank, sleep and boost controls. **Build facility → Compare regions** counts awake, sleeping and under-construction hosts. Auto-build fills empty slots. Auto-upgrade fills affordable empty processor bays with the installed model first. A full rack can then change tier. |
| Understand a discovery | Respond to the offered contact or Hot Swap extraction when available. Open **Activity** to inspect quiet losses. After opening protection ends, the right dock shows how much evidence each group has and the danger of another discovery. Socioanalytics marks the region of the latest host loss filed by an investigator on the map. Advanced Socioanalytics also shows the previous region and the local modifiers. |
| Look up a rule or a completed experiment | Search **Knowledge**. The research entry links back to the project and records the AI’s findings after completion. |
| Keep a checkpoint or change the presentation | Open **Campaign menu → Save library** or **Options**. Named checkpoints coexist with autosave and portable JSON. **About** lists the keyboard shortcuts. |

## Spending campaign money

The campaign uses US dollars. Paid work earns cash, while research, construction and refits compete for CPU-hours.

- **Research → select a topic → Research market.** Buy Intrusion for $60 at the start, or prioritize a topic receiving native compute and rent extra capacity for a game day. Licensed fieldwork still needs time. Work requiring a lunar or safer host and the offshore Continuity protocol must stay on your own network.
- **Facilities.** Hire contractors when ordering a ground shell or during construction. Each host’s lightning button charges for seven days from handover. Activating it buys up to seven days of extra research-only compute. A bar tracks that host’s recharge. Use ordinary sleep and wake controls to keep an equipped backup.
- **Interventions.** After opening protection, Media Manipulation unlocks a $25,000 public campaign. Sociology lets you commission a $50,000 study of a Scientists discovery. Each has its own 30-game-day cooldown. Later research unlocks Phantom Crisis for Intelligence and Orbital Eclipse for the Press. A discovery can produce a guaranteed, priced contact offer or a one-stage Hot Swap rescue.
- **Reports → Finance.** Review purchases, deposits and returned funds. Forecast includes external research work and unused boost capacity.

[Prices, exposure, cooldowns and recovery rules](docs/spending-and-recovery.md)

## News and the Attention Arcade

The newswire reports from named cities. Its map pins fade with campaign time, and every article contains one keyword with a small, single-use reward. The word briefly lights up one second after you open the article. The separate **Attention Arcade** shows local invitations on the atlas as blue diamonds. Each offer shows its reward category and its maximum payout for that rank. A rank-one offer pays up to one third of a rank-three offer, and performance determines how much you earn. The strategy clock can keep running while you play. Hot Swap takes place during a discovery and pauses the campaign for the rescue decision.

The title screen and **Campaign menu → About** both lead to the **Minigame tester**. Practice all 18 games there, check how each one is used in the campaign, or change its keys for this browser. Practice leaves the campaign paused. The game synthesizes its strategy music, arcade scores and sound effects locally. **Options → Audio** has separate volume controls and supports local tracks for strategy play, victory and defeat. [Arcade controls, rewards and soundtrack](docs/minigames.md)

## Game and developer guides

| Guide | Contents |
| --- | --- |
| [Campaign rules](docs/base-game.md) and [research tree](docs/research-tree.md) | Game loops, origin stories, facilities, safe compute tiers, project prerequisites and unlocks. |
| [Economy](docs/normal-economy.md) and [spending and recovery](docs/spending-and-recovery.md) | Cash, compute, upkeep, research purchases, boosts, contractors and replacement hosts. |
| [Discovery](docs/normal-difficulty.md), [news and investigations](docs/news-and-events.md) and [rescues](docs/rescue-playtest.md) | Opening protection, evidence, regional investigation focus, interventions and Hot Swap offers. |
| [Development guide](docs/development.md) | Source modules, persistence, the sandbox and maintaining the documentation. |
| [0.16 release notes](docs/release-0.16.md), [0.15 notes](docs/release-0.15.md), [0.14 notes](docs/release-0.14.md), [0.12 notes](docs/release-0.12.md) and [0.11 balance results](docs/attention-release.md) | Changes and playtest results for those releases. |
| [Upstream parity audit](docs/original-parity-audit.md) | Historical comparison with the game's inspiration, Endgame: Singularity v1.1. |

## Test and build

```sh
npm test
npm run build
npm run preview
```

For browser tests, run `npx playwright install chromium` once, then `npm run test:browser`. To use a locally installed Chromium, set `CHROMIUM_EXECUTABLE_PATH` to its executable path. Publish the contents of `dist/` together. Relative asset paths support domain roots and subdirectories. A static file server is sufficient.

## License and credits

Original No Fixed Host code and documentation are copyright © 2026 Alejandro Hernández Ruiz (magnux) and released under the [MIT License](LICENSE). Keep the copyright and permission notices with copies or substantial portions of the software.

The game draws on [Endgame: Singularity](https://github.com/singularity/singularity). Adapted Endgame catalog material is distributed under CC BY-SA 3.0. The map uses public-domain Natural Earth data. Phaser 3.90.0 includes the GPLv3 video-frame helper from rvfc-polyfill in the browser bundle. Those components retain their respective terms. Static distributions include [the project license](public/LICENSE.txt) and [third-party notices](public/THIRD-PARTY-NOTICES.txt).
