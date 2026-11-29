# Discovery, rescue and recovery calibration

In 2,048 matched discoveries, paying every affordable contact and scoring 75% on each extraction saved **597 facilities (29.15%)**. The two routes appeared on 688 discoveries (33.59%). The other 1,360 discoveries went directly to the journal. The design expectation with these assumptions is 29.17% saved, from one-sixth guaranteed payments plus one-sixth extractions with a 75% chance of success.

Run `node scripts/rescue-playtest.mjs` from the repository root to reproduce the counts and unrounded measurements. The script prints JSON and verifies that the production simulation can save every resulting campaign. [Calibration script](../scripts/rescue-playtest.mjs)

## What happens to a discovered host

| Response policy | Actionable prompts | Contacts paid | Extractions saved / attempted | Confirmed losses | Evidence per discovery |
| --- | ---: | ---: | ---: | ---: | ---: |
| Manually decline every opportunity | 688 | 0 | 0 / 0 | 2,048 | 10.00 points |
| Pay contacts and enter Hot Swap with 75% grade | 688 | 340 | 257 / 348 | 1,451 | 7.46 points |

A funded contact saves the host without adding evidence. A successful extraction leaves three points. Every confirmed loss leaves ten points. The headless `tipPolicy: 'decline'` option skips both kinds of prompt and gives the same host and evidence result as manual decline. Neither play policy changes how often the detector originally finds a host.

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

## Losing a frontier primary, then the standby

Two fixtures use the ordinary datacenter purchase, replacement retainer and standby designation commands. Each primary starts with eight logical-qubit arrays and a surviving university terminal. The standby is a turnkey datacenter in Southern Africa with a prepaid Eastern Europe replacement. The test forces a Scientists discovery of the primary and a Press discovery of the newly awakened datacenter one minute later. Both offers are automatically declined.

| Primary and seed | Active CPU before discovery | After standby activation | After retained replacement | Campaign |
| --- | ---: | ---: | ---: | --- |
| Moon, 91 | 38,400.42 | 48,000.42 | 57,600.42 | Running |
| Far Reaches, 144 | 40,000.50 | 48,000.50 | 57,600.50 | Running |

In both cases the designation activated once, released the protected upkeep to its host and left the replacement contract available for the second loss. The replacement provides terrestrial processing. Space-restricted research still needs qualifying capacity. These forced consecutive losses test handover semantics without waiting for rare off-world detections.
