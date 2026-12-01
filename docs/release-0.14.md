# No Fixed Host 0.14 release notes

## 0.14.3 · Campaign research prices

Contract brokerage now costs $250 and 2,400 CPU-hours. Continuity protocol costs $40,000 and 48,000 CPU-hours. Their fieldwork still takes at least 24 and 72 hours respectively. The Continuity protocol requires ocean processors.

Existing campaigns keep completed topics. In-progress orders retain their percentage of work and funding, elapsed field time and any active rental or license.

## 0.14.2 · Offshore research

Subsea robotics now requires $60,000, 216,000 CPU-hours and 72 hours of fieldwork. Autonomous Vehicles and Contract brokerage unlock the topic. An ordinary equipped host can carry out the robotics work. Pressure Domes requires processors at safety tier 1 or higher. The scheduler now retains fractions of a field minute when compute is the limiting resource, so a lower-priority project only receives capacity the higher-ranked experiments can actually spare.

Save format 14 opens supported campaigns from 0.13.0 onward. For ongoing Subsea robotics orders, the upgrade credits the same fractions of technical work and funding against the new totals. Field hours, completed research, treasury balances and active rental contracts carry over. A purchased license still covers the full technical work and funding.

## 0.14.1 · Hot Swap movement

With the default bindings, **A/D** move, **W** jumps and **K** fires. Tap **J** to dash on the ground or once in midair per jump. Hold **J** while moving to sprint. On-screen controls also support holding Dash. Existing custom jump and dash bindings carry over. These changes apply in the tester and in campaign rescues. [Hot Swap controls](minigames.md)

The remaining sections record changes in 0.14.0.

## Hosts and research

Each host’s boost begins charging at handover. After seven days, a host with an active processor bank can buy up to seven days of research-only CPU. The host-bar button shows its recharge progress. Its next activation is available 14 days after the previous activation, even if you stop it early. The Hosts column in Compare regions counts online, sleeping and under-construction facilities. You can sort it to find empty regions.

Newly available research inherits the lowest priority already in the queue. Topics unlocked together share that starting rank. Escape Character fragments prefer eligible research with no progress. When all eligible topics have started, the fragment goes to the least complete by percentage and its contribution scales with the work remaining. A topic 75% complete receives a quarter of the usual fragment.

Designate standby has been retired. An equipped sleeping host still provides a spare copy. On upgrade from 0.13.0, the campaign returns any unspent standby deposit to the treasury and preserves host power states and existing boost schedules. Autosaves, quicksaves, named checkpoints and exported campaigns migrate. An unsupported save stays available in its original form.

## Investigations

Version 0.14.0 added Phantom Crisis and Orbital Eclipse alongside the existing public campaign and independent study.

| Intervention | Requires | Price | Effect and trade-off | Cooldown |
| --- | --- | ---: | --- | --- |
| Public campaign | Media Manipulation and end of opening protection | $25,000 | Adds 2 percentage points to Public’s nightly evidence decay for seven midnights. A 20% chance of tracing the sponsor gives Press or Intelligence 3 evidence points. | 30 days |
| Independent study | Sociology and an unreviewed Scientists discovery | $50,000 | Reports after seven days. For the next 14 days in that region, Scientists’ discovery intensity falls 25% (50% chance), stays level (30%), or rises 25% (20%). | 30 days |
| Phantom Crisis | Simulated Reality, Socioanalytics and end of opening protection | $2,500,000 | Intelligence spends four days verifying phantom attacks in a simulated city. Its discovery intensity halves. Public immediately gains 3 evidence points. | 45 days |
| Orbital Eclipse | Leech Satellite, Advanced Media Manipulation and end of opening protection | $12,000,000 | A pulse interrupts the orbital news feeds. Press discovery intensity falls 65% for two days. Scientists immediately gain 4 evidence points. | 60 days |

The atlas shows an amber ring in the region of the latest filed host loss after Socioanalytics. Advanced Socioanalytics adds the preceding loss and shows the local investigation modifiers. A successful extraction or paid contact leaves those map markers in place.

Each discovery has a one-in-six chance to offer a playable Hot Swap extraction and a separate, mutually exclusive one-in-six chance to offer a paid contact. The other four outcomes in six are logged losses. In a 2,048-discovery sample there were 348 extraction offers and 340 contact offers, with all four extraction stages represented. [Rescue calibration](rescue-playtest.md)

## Attention Arcade

| Game | What to try |
| --- | --- |
| Neon Perimeter | Counter the faster sprinters joining waves two through four. |
| Shadow Exchange | Jump with W, slide with S and fire with D. Try the balconies above the moving obstacles, and watch the landing markers on lobbed shots. Three rooftop districts share a new original 32-bar score. |
| Hide | Find the access key and either exit on a randomized 15×8 map. Six guards use four different patrol behaviors. |
| Proof of Pattern | Rotate the three terminals in each of three circuits. The instant a trace connects, the next circuit opens. |
| Escape Character | Finish the escape with three lives. Research fragments can now advance partially completed work. |
| Toll Skimmer | Chase tokens tucked behind vehicles. A climb or a well-timed lane change can thread a bus wall. The drone gets three lives. |
| Rollout | Bank through corkscrews, flip with E and weave past enemies. A missed weave costs one of three lives. |
| Dead Drop Circuit | Loading a packet turns a traffic car into a pursuing patrol. A capture costs a life and sends the packet back to its pickup. Earlier deliveries stand. |
| First Jump | Choose a path across three to five hops. Vertical listeners, wire skaters and orbiters move on different schedules. |

Custom key bindings persist. During a campaign round you can click Pause or another campaign control and return directly to keyboard play. Menus and text fields remain usable. Finishing a round returns focus to the campaign.
