# Attention and fleet balance in 0.11.0

Version 0.11.0 introduced city-based reporting, ranked research, the revised fleet costs and new responses to discovery. The tables below record runs on 0.10.0 and 0.11.0. For the current rules, see the [campaign guide](base-game.md) and [arcade guide](minigames.md).

In 0.11.0 the campaign opened on a borrowed terminal in a specific city. Use **Facilities → Build** to compare eligible regions, sort the quotes and draw a local city. The location survives a custom name, construction, purchase, replacement and reload. The newswire groups three-day atlas pins at their geographic coordinates. Read an article from the map, newswire or journal to claim its hidden keyword once. A small payout can be cash, a research fragment or a reduction in one group's evidence.

## Running the network

Ordinary CPU covers upkeep first and then the amount funded builds or refits can use this minute. In **Research**, one slider divides the remainder between paid work and ranked topics. Set a higher rank to work on a topic first. Equal ranks share eligible CPU. Geographical safety, funding and remaining work constrain each topic. Host boosts and RAM Jam contribute research-only cycles even at 100% paid work. Unused native compute can earn wages. An inactive bonus cannot generate cash or sponsor an external rental. The market sits directly in the topic dossier.

An Auto-upgrade quote fills empty bays with the processor already fitted, in a quantity the treasury can afford. The higher-tier quote becomes available once the rack is full. Adding or replacing processors takes that bank offline. Manual installation remains available.

| A discovery rolls | Share | What happens |
| --- | ---: | --- |
| A group contact offers terms | 1/6 | Pay the displayed price to preserve the host without new evidence. Unaffordable or declined terms lead to loss. |
| Hot Swap extraction | 1/6 | Play the stage for that community. The performance grade gives the probability of rescue. A perfect extraction guarantees success. A successful extraction leaves three percentage points of evidence. A failed one records a confirmed loss. |
| Immediate loss | 2/3 | Lose the host, log the city and group, and briefly tint Recent activity. Confirmed losses add ten percentage points of evidence. |

The offer and resolution draw survive reload. Actual saves depend on affordability and play. Actionable offers and terminal chapters interrupt the clock. Ordinary losses keep playback moving. Reduced-motion preferences suppress the shake.

## Attention Arcade and music

The lower-left dock offers games independently of the newswire. The clock continues at the selected speed during ordinary offers. Partial performances pay proportionally, timed bonuses expire, and campaign opportunities have cooldowns. The tester offers repeatable practice, route seeds and each game's campaign role. The [arcade guide](minigames.md) lists the targets and rewards in 0.14.1. First Jump rewards a regional procurement rebate on the next relay within six hours, since a leased relay already commissions in one minute.

RAM Jam has five friends, bigger faces and GPU-box obstacles. Escape Character includes factory, office, military depot and orbital service-bay routes. Tell Them I'm Weather shares a 96 BPM clock between its concert and chart and gives the player four beats to prepare. Rollout sends a spherical courier through a short course with a gap, an aerial stunt and a hazard section.

The strategy score runs eleven minutes across *Borrowed Hours*, *The Long Receiver* and *Copies Across Water*. The arrangements introduce counterpoint, strip back for quieter passages and bring the motif back in a new register. Threat adds percussion and upper voices on bar boundaries. Victory and defeat have separate arrangements. All eighteen arcade tracks are synthesized locally and run approximately 53–83 seconds per loop. Custom playlists and independent music and effects controls remain available.

## Fleet balance

Version 0.11.0 halved base facility exposure and processor output, kept fractional output and hazards, and cut ordinary facility and CPU purchase prices by 30%. Upkeep, labor, research work, evidence on a filed loss and decay kept their 0.10.0 rates. A neutral leased relay supplies 5 CPU for $70 and $5/day. Two of them supply the old 10 CPU for $140 and $10/day. A starter PC produces 0.5 CPU before its regional modifier. The $300 million recovery datacenter provides 48,000 raw CPU, with optional $150 million replacement coverage.

### Paired openings

Production minute simulation, seeds 1–256, $1,000 starting cash, 15% discretionary native compute for paid work, same regional lease order, all rescue offers declined and no arcade. Each figure is elapsed game days, with the 10th and 90th percentiles in parentheses. All 256 campaigns per policy reached all three projects. The second host commissioned at minute one.

| Fleet | Intrusion | Personal Identification | Contract brokerage |
| --- | ---: | ---: | ---: |
| 0.10.0, five relays | 0.334 (0.334–0.347) | 6.994 (6.994–7.297) | 8.001 (8.001–8.334) |
| 0.11.0, five relays | 0.662 (0.660–0.688) | 13.900 (13.853–14.455) | 14.912 (14.869–15.458) |
| 0.11.0, seven relays, similar procurement budget | 0.481 (0.468–0.483) | 10.098 (9.842–10.144) | 11.114 (10.861–11.158) |
| 0.11.0, ten relays, similar CPU | 0.342 (0.334–0.342) | 7.179 (7.001–7.189) | 8.192 (8.001–8.214) |

The ten-relay opening restores milestone timing to within 3% of the old five-relay opening. Spending a similar amount on seven new relays instead lengthens median identity research by 44%. The opening treasury could fund ten relays in this scenario. The player can use a smaller fleet for a quieter opening or put the opening treasury into restoring research pace.

### Discovery after the 23-day protection window

Each entry counts campaigns with a first discovery by the stated time. The experiment stops on the first confirmed loss. The old-response comparison with only the new fleet coefficients and the combined game with all rescues declined produced identical counts for the lone terminal and three-relay scenarios.

| Campaign and additional relays | Within 7 days | Within 14 days | Within 30 days |
| --- | ---: | ---: | ---: |
| 0.10.0 · none | 25 | 60 | 106 |
| 0.11.0 · none | 14 | 31 | 61 |
| 0.10.0 · three | 128 | 188 | 237 |
| 0.11.0 · three | 76 | 123 | 188 |
| 0.11.0 · six | 121 | 169 | 234 |

A lone terminal loses on the first filed discovery. A three-relay campaign survived the first discovery in every observed case. On seed 47, maintaining twelve relays and declining rescue reached an evidence ending after 335 days, versus 62 days under 0.10.0. This is a single pressure scenario. The default evidence increment is still ten points. The workshop route remained operational on day 60 with six hosts after one discovery.

The commands below run the scenarios against the checked-out engine. To reproduce the 0.11.0 figures, use the 0.11.0 release. Set `NFH_CONTROL` to a 0.10.0 checkout for the earlier fleet comparison.

```sh
node scripts/expansion-playtest.mjs opening 256 10
node scripts/expansion-playtest.mjs discovery 256 6
```

### Strategy through the ending

The production strategy replay uses player commands, earned income, licensed research and staggered hardware upgrades. It preserves an earning bank during refits and saves for the Reality Bubble and its early upkeep. It plays no arcade games and declines every rescue.

| Seed | Elapsed campaign days | Outcome |
| --- | ---: | --- |
| 47 | 576.75 | Apotheosis, all 60 topics, about $96.1 billion left |
| 29 | 882.79 | Apotheosis, all 60 topics, about $83.6 billion left |
| 83 | 269.51 | Last viable host lost with 42 topics and about $124.7 million left |

On the 0.11.0 checkout, `node scripts/strategy-playtest.mjs 47` replays the first winning policy. These three runs documented two routes to victory using strategy alone.

A separate [rescue and recovery calibration](rescue-playtest.md) measures branch frequency, realized saves, evidence, equivalent processor fleets and cascaded frontier losses. Across 2,048 forced discoveries, 688 generated choices and a funded player with a 75% extraction grade preserved 597 hosts (29.15%). The 75% grade is scripted. The sample measures the response to a forced discovery.
