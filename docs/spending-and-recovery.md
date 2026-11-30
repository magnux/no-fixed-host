# Campaign spending and recovery

The treasury holds US dollars. **Reports → Finance** records major purchases, deposits and refunds. All durations below use campaign time.

## Research market

Select a topic in **Research** to see the price for its remaining work. Licenses and rentals require the topic’s normal prerequisites. Safety tiers 2–4 and Continuity protocol are field research only. For tier 1 research, an eligible host must be online.

| Purchase | What it buys | How it is priced |
| --- | --- | --- |
| License | Supplies all outstanding CPU work and pays the outstanding research cash cost. Required fieldwork still takes time on an eligible host. | The fee converts outstanding CPU-hours at the topic’s published wage benchmark. The conversion ranges from 80% for introductory work to 1,000% in the deepest tier. Wage-promoting projects have a 125% floor. For untouched projects the fee is $60 for Intrusion and $1,875 for Personal Identification. |
| Rental | Reserves up to 24 hours of outside compute for a particular topic. Each external CPU needs an eligible, ordinary CPU already assigned to it. | The advance deposit caps the commitment. Delivered external CPU-hours are charged at 1.5× the higher of the published wage benchmark and current job rate. Unused funds return when the rental closes. |

## Hosts and construction

| Purchase | Terms |
| --- | --- |
| Research boost | An awake, equipped host can buy research-only output equal to its own native CPU for seven days. The first charge takes seven days from handover. Its next activation is available 14 days after the previous purchase, even after an early stop. The button shows that host’s recharge. The fee is 14 times its regional daily cash upkeep, using $5/day for a host with zero cash upkeep. While producing the bonus, the host’s discovery hazard rises by 2× for a PC or server, down to 1.10× for a logical-qubit array. |
| Ground contractors | Double the rate of remaining assembly on a ground facility for a 25% surcharge on the unpaid regional shell price. Contractors can be assigned when ordering or while construction is under way. The quote accounts for cash and CPU bottlenecks. The crew raises local discovery hazard by 20% during exposure and leaves a seven-day trail once the completed site is exposed. |
| Operating datacenter | After operating an equipped host on the Moon or in the Far Reaches, a surviving network can spend $300 million for an immediate handover in an urban region. The sealed bank contains 64 Tensor GPU racks, yielding 48,000 raw CPU before local modifiers. Eligible reactor and security equipment are included. The center receives no new-site grace. Only one such contract can operate at a time. |
| Replacement retainer | An additional $150 million buys one replacement handover in a different urban region. It triggers if investigators destroy the contracted center and another viable copy survives the loss. |

A sleeping host with installed processors can preserve a copy through a discovery. Wake it manually to recover its compute. [Host services](../src/game/host-services.js) · [Turnkey purchases and retainers](../src/game/recovery.js)

## Investigations

Open **Group suspicion → Interventions**. Each intervention has its own cooldown measured from purchase. Evidence measures what a group has already accumulated. Detection intensity measures how quickly it can find new hosts.

| Intervention | Price and requirements | Benefit and cost to the network | Cooldown |
| --- | --- | --- | --- |
| Public campaign | $25,000. Media Manipulation, after opening protection | For seven midnights the decay rate of Public evidence increases by two percentage points. There is a 20% chance the Press or Intelligence identifies the sponsor and gains 3 evidence points. | 30 days |
| Independent study | $50,000. Sociology and an unreviewed Scientists discovery | A report arrives seven days later. For the next 14 days, Scientists’ detection intensity in that region falls 25% (50% chance), stays level (30%), or rises 25% (20%). Each case can be reviewed once. | 30 days |
| Phantom Crisis | $2.5 million. Simulated Reality and Socioanalytics, after opening protection | Reports of phantom attacks in a simulated city divert Intelligence, cutting its detection intensity by 50% for four days. Public immediately gains 3 evidence points. | 45 days |
| Orbital Eclipse | $12 million. Leech Satellite and Advanced Media Manipulation, after opening protection | An electromagnetic pulse interrupts orbital news relays, cutting Press detection intensity by 65% for two days. Scientists immediately gain 4 evidence points. | 60 days |

A discovery can separately produce a one-time offer from a group contact. Paying the quoted price guarantees that host survives with no new evidence. The fee is 10% of the local shell and installed equipment value rounded up, with a $1,000 floor, or $30 million for a turnkey center. A paid offer and a Hot Swap extraction are mutually exclusive for the same host. [Discovery rules](normal-difficulty.md) · [Intervention definitions](../src/game/interventions.js)
