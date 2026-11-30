# Developing No Fixed Host

No Fixed Host runs a minute-by-minute strategy campaign in the browser. The player balances one treasury in US dollars against native compute, research-only capacity, construction time and the risk of discovery. The opening uses Normal settings from Endgame: Singularity v1.1. Regional modifiers, equipment, research, exposure and world events change the odds as the campaign progresses.

## Where changes belong

| Area | Implementation |
| --- | --- |
| Simulation | The [engine](../src/game/engine.js) validates commands, advances simulated minutes and resolves work, discoveries and endings. The [playback clock](../src/ui/clock.js) changes the number of minute ticks per second. |
| Research and finance | The [catalog](../src/game/content.js) and [research definitions](../src/game/research-tree.js) describe projects and their prerequisites. [Research tasks](../src/game/research-tasks.js) share eligible compute by priority. The [research market](../src/game/commercial-research.js) prices purchases and rentals. [Reports](../src/game/reports.js) run forecasts on copies of the campaign. |
| Facilities | [Geography](../src/game/geography.js) assigns regional modifiers. [Equipment](../src/game/equipment.js) calculates refit costs and installed effects. [Host services](../src/game/host-services.js) handles contractors and each host’s boost schedule. [Recovery](../src/game/recovery.js) handles datacenter purchases and replacement coverage. |
| Investigators and news | [Events](../src/game/events.js) define world stories. [The news desk](../src/game/news-desk.js) produces the city newswire. [News bounties](../src/game/news-bounties.js) settle clickable keywords. [Interventions](../src/game/interventions.js) and [rescues](../src/game/rescues.js) implement the four investigators’ responses. |
| Arcade | [Attention](../src/game/attention.js) schedules offers. [Campaign roles](../src/game/arcade-roles.js) define rewards and [dispatches](../src/game/dispatches.js) settle them. The [round controller](../src/arcade/round.js) handles inputs, score and cleanup. First Jump uses Phaser in the tester and a separate renderer for the same route model in the campaign dock. Hot Swap also runs in the discovery dialog. |
| Story and presentation | [Origins](../src/game/origins.js) define the ten beginnings and their locations. The [avatar model](../src/game/avatar.js) derives the portrait from completed research, installed equipment and current hosts. [Main](../src/main.js) connects campaign commands to the atlas, facilities, research, reports, activity and knowledge views. |
| Saves and preferences | [Persistence](../src/persistence.js) reads release and schema versions, applies [migrations](../src/game/save-migrations.js) to a parsed copy, then validates the result. Release-specific autosaves, quicksaves and midnight checkpoints can load campaigns from 0.13.0 onward. [Shell storage](../src/shell-storage.js) handles named checkpoints. Arcade key bindings are stored per browser and game. |
| Developer tools | **Campaign menu → About** opens the minigame tester or developer sandbox. The [sandbox](../src/game/devtools.js) operates on a separate campaign copy and exposes controls for funds, research, world stories and discovery. |

## Maintaining the reference

The [campaign guide](base-game.md), [research tree](research-tree.md), [spending guide](spending-and-recovery.md) and [arcade guide](minigames.md) describe the current game. Dated release notes, upstream comparisons and seeded playtests record what a particular version did. The [0.7 parity audit](original-parity-audit.md) identifies the inherited research and balance data. The [0.14 release notes](release-0.14.md) cover the current investigation tools and Hot Swap controls.

After changing research definitions, run `node scripts/research-reference.mjs` to refresh the tables. Use `node scripts/research-reference.mjs --check` to compare them with the catalog. Game commands for local play, tests and static builds are in the [README](../README.md#test-and-build).

The root [LICENSE](../LICENSE) covers the project's original work. Its [distributable copy](../public/LICENSE.txt) and the [third-party notices](../public/THIRD-PARTY-NOTICES.txt) are copied from `public/` into a static build.
