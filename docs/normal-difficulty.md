# Discovery and evidence

No Fixed Host has one campaign baseline. It takes its opening grace, evidence and overnight decay from Endgame: Singularity v1.1 Normal. Since 0.11 the starting intensity of discovery at each facility is half the historical value. Each host then picks up the effects of its location, equipment and the player’s decisions. [Campaign catalog](../src/game/content.js) · [Original presets](https://github.com/singularity/singularity/blob/v1.1/singularity/data/difficulties.dat)

## When a host is exposed

The whole network receives opening protection until 23 elapsed days have passed or it exceeds 5,000 cumulative CPU-days. Awake capacity counts even if it is left to earn wages. Individual hosts also remain protected through twice their quoted assembly time, measured from ordering. Construction can still be underway when the protection expires. An acquired turnkey center is already mature.

Each exposed host or construction site receives a separate chance of discovery each game minute. A group’s intensity depends on the design’s base exposure, that group’s existing evidence, research and active news, installed concealment, regional stealth and recent filed losses. Sleeping, unequipped or unfinished hosts receive one quarter of their otherwise applicable intensity. Crew trails and host boosts add exposure. Arcade rewards, an independent study and the two diversions can modify particular groups or sites. Fractional rates are retained.

For constant daily intensities, the chance of at least one discovery over *d* days is 1 − exp(−*d* × sum of the daily intensities). The sum spans the relevant facilities and investigators. For an awake, mature relay in a neutral region the four daily intensities are 0.0025 for Press, 0 for Scientists, 0.005 for Intelligence and 0.00625 for Public, before any other modifiers. This gives **1.37%** in one day, **9.18%** in one week, or **12.85%** across ten identical relays in one day. [Minute simulation and exposure](../src/game/engine.js)

## What a discovery changes

| Outcome for the threatened host | Effect |
| --- | --- |
| Ordinary loss, or an unsuccessful or declined rescue | Remove the site and its outstanding work. Its discoverer gains 10 evidence points. |
| Paid contact | Keep the host. The group withholds the report and gains no evidence. |
| Successful Hot Swap extraction | Keep the host. The group still gains 3 evidence points. |

One sixth of discoveries offer a local Hot Swap stage, one sixth offer a priced contact, and two thirds resolve as ordinary losses. An unaffordable contact is logged and resolves as a loss. The extraction grade is its chance of success, and recovering the core guarantees it. Maintenance failures have their own roll and leave no discovery evidence. [Rescue rules](../src/game/rescues.js)

The most recent filed loss raises investigation intensity by 20% across that region. The preceding region receives a 10% increase. Two consecutive filings in one region compound to 32%. Socioanalytics makes the latest focus visible on the atlas. Advanced Socioanalytics reveals both and their percentages. [Atlas and suspicion readouts](base-game.md#discovery-and-news)

## Overnight decay and loss

Each midnight a group loses the following share of its remaining evidence, rounded down to hundredths of a point with a minimum decrease of 0.01 point while evidence remains.

| Group | Daily decay | Ten evidence points after one midnight |
| --- | ---: | ---: |
| Press | 1.5% | 9.85 |
| Scientists | 0.5% | 9.95 |
| Intelligence | 1% | 9.90 |
| Public | 2% | 9.80 |

Advanced Intrusion adds half a percentage point to Intelligence’s daily decay rate. Memetics and Advanced Memetics each add half a point to Public’s decay rate. Project: Impossibility Theorem removes up to 50 evidence points from each group once. A public campaign temporarily accelerates Public decay. [Research effects](research-tree.md) · [Paid interventions](spending-and-recovery.md#investigations)

The campaign ends if any group’s evidence exceeds 100% after the minute’s settlement, or the last host with usable installed processing is lost. A sleeping equipped backup counts. At midnight the overnight decay happens before this check. [Normal protection and decay](../src/game/normal-difficulty.js) · [Measured discovery and recovery outcomes](rescue-playtest.md)
