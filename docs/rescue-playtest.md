# Discovery, rescue and recovery

## Responding to a discovery in 0.14.1

| Route | Share of discoveries | What happens |
| --- | ---: | --- |
| Local contact | 1 in 6 | Pay the quoted fee to keep the host with zero added evidence. Declining costs the host and gives the investigator 10 evidence points. An unaffordable quote goes into the journal and the loss proceeds automatically. |
| Hot Swap extraction | 1 in 6 | Play one assigned stage. The score is the chance of saving the host, so 75% gives a three-in-four chance and 100% guarantees recovery. A successful extraction adds 3 evidence points. Declining or failing costs the host and adds 10 points. |
| Immediate discovery | 2 in 3 | The investigator gains 10 evidence points and the host is lost. |

For most hosts, add the regional purchase price to the value of installed equipment. A built-in processor is already part of the host price. The contact charges 10% of that total, rounded up to a whole dollar, with a $1,000 minimum. A turnkey datacenter has a fixed $30 million quote. The game pauses on the discovery minute while you resolve any offers. [Rescue rules](../src/game/rescues.js)

Each community has a fixed Hot Swap stage. The incident determines its layout and recovery draw. Reloading a started extraction lets you resolve the recorded score. Reaching the Foundry gate unlocks the reactive shield for future campaign rescues, including when that extraction ends in a loss. [Rescue dialog](../src/ui/interventions.js) · [Hot Swap controls](minigames.md)

## Recorded calibration

The 0.11.0 calibration recorded **597 facilities saved in 2,048 matched discoveries (29.15%)** when every contact was paid and every extraction scored 75%. The two routes appeared on 688 discoveries (33.59%). The other 1,360 went directly to the journal. Under those assumptions the expected save rate is 1/6 + (1/6 × 0.75), or 29.17%. The tables below retain the recorded measurements. Running `node scripts/rescue-playtest.mjs` from the repository root produces JSON for the current revision and validates the resulting campaign states. [Calibration script](../scripts/rescue-playtest.mjs)

| Response policy | Actionable prompts | Contacts paid | Extractions saved / attempted | Confirmed losses | Evidence per discovery |
| --- | ---: | ---: | ---: | ---: | ---: |
| Manually decline every opportunity | 688 | 0 | 0 / 0 | 2,048 | 10.00 points |
| Pay contacts and enter Hot Swap with 75% grade | 688 | 340 | 257 / 348 | 1,451 | 7.46 points |

The headless `tipPolicy: 'decline'` option skips both kinds of prompt and gives the same host and evidence result as manual decline. Each pair of fixtures starts with the same forced finding.

| Investigator | Discoveries | Contacts | Extractions | Saved by payment | Saved by extraction | Lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Press | 645 | 105 | 112 | 105 | 84 | 456 |
| Scientists | 358 | 59 | 67 | 59 | 50 | 249 |
| Intelligence | 638 | 105 | 105 | 105 | 75 | 458 |
| Public | 407 | 71 | 64 | 71 | 48 | 288 |

Seeds 1–2,048 rotate through all 23 regions, 159 distinct local communities and all four Hot Swap stages. Each fixture starts at day 180 with mature equipment, research completed through the frontier and sufficient spendable cash. The fixture selects a detector with positive exposure and sets the production generator so that this detector finds the target on the next minute. The game draws the actual branch and resolves its outcome with the unmodified campaign seed. The sample measures outcomes **conditional on discovery**. The 75% grade is scripted and there is no midnight decay in the sampled minute. Counts for each investigator reflect which groups can find the selected types of facility.

## An equal number of processors in two network designs

Each of 256 paired geography seeds gets eight logical-qubit arrays and the starting terminal. The compact network has four arrays on the Moon and four at the Far Reaches. The distributed network puts one array in each of eight urban storage units. Each facility gets the best reactor and physical security available in its location. Regional processing bonuses explain the small throughput difference.

| Metric | Two frontier hosts plus terminal | Eight urban hosts plus terminal |
| --- | ---: | ---: |
| Active CPU, median (10th–90th percentile) | 40,001 (39,001–40,801) | 41,334 (39,334–43,167) |
| Daily cash upkeep, median (10th–90th percentile) | $10.00M ($9.65M–$10.38M) | $412 ($393–$431) |
| At least one discovery in a day, median | 1.28% | 4.06% |
| At least one discovery in 30 days, median (10th–90th percentile) | 32.12% (30.38%–34.15%) | 71.16% (69.69%–72.56%) |

These are fixed-footprint probabilities for an initially unexposed, fully mature network. The script sums the production `siteExposure` intensities and converts that total into a probability over one or 30 days. Factors such as world news, construction, bankruptcy and post-discovery evidence would change the rates over an elapsed campaign. A discovery can leave other facilities intact. The table counts the first discovery even when other copies survive.

## Losing a frontier primary, then the sleeping backup

The current fixtures buy a $300 million turnkey datacenter in Southern Africa and a $150 million replacement retainer in Eastern Europe. Each frontier primary starts with eight logical-qubit arrays and a surviving university terminal. The script puts the datacenter to sleep, forces a Scientists discovery of the primary, wakes the datacenter, then forces a Press discovery of it one minute later. The script automatically declines any rescue offers.

| Primary and seed | Active CPU before discovery | After waking the backup | After retained replacement | Campaign |
| --- | ---: | ---: | ---: | --- |
| Moon, 91 | 38,400.42 | 48,000.42 | 57,600.42 | Running |
| Far Reaches, 144 | 40,000.50 | 48,000.50 | 57,600.50 | Running |

In 0.14.1 a sleeping backup stays asleep until the player wakes it. A retained replacement arrives after a confirmed discovery of the insured datacenter if another viable copy survives and investigator evidence allows the campaign to continue. The replacement arrives awake in its reserved urban district and can receive no further retainer. Space-restricted research still needs qualifying capacity. [Recovery rules](../src/game/recovery.js) · [Handover cases](../test/recovery.test.js)
