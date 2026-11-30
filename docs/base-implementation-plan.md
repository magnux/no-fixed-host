# Base campaign implementation record

The first browser campaign used the Normal preset from Endgame: Singularity v1.1 as its reference. The screen inventory identified actions a player could take. The simulation audit traced what happened between actions, including how a minute of upkeep, construction or discovery changed the next one. [Screen inventory](original-menu-audit.md) · [Simulation audit](base-simulation-audit.md)

## What the base release delivered

| Area | Result |
| --- | --- |
| Campaign simulation | Sites and projects shared a minute clock. Regional costs, processor output and construction time fed both the quote and the order. Parallel projects retained work when eligible compute was unavailable. |
| Investigation and survival | The simulation tracked recent discovery regions, distinguished equipped hosts from empty shells and recorded which investigator found a site. After Apotheosis, the player could continue with the victorious network. |
| Reports | Forecasts projected cash and CPU use to midnight or through the next 24 hours. Statistics retained production and completion counts after facilities were lost. |
| Campaign interface | The title screen, named checkpoints, JSON saves, searchable Knowledge, activity filters and chapter reader made the campaign playable through the browser. Developer controls could exercise research and world events in a separate scenario. |

## Recorded playthrough

On save format 4, seed 19 reached Apotheosis on day 210 at 22:50 using ordinary campaign commands. The network completed 25 projects and survived 20 discoveries. Its exported victory save loaded successfully and ran three more days in free play. This run used the early prototype economy.

The [0.7.0 comparison](original-parity-audit.md) records the later changes to the Normal baseline. For the ranked research queue, host boosts, progressive purchases and compatible saves in 0.14.1, see the [campaign guide](base-game.md), [spending and recovery guide](spending-and-recovery.md) and [0.14 release notes](release-0.14.md).
