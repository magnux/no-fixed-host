# Campaign economy

The campaign trades in US dollars and accounts for work in CPU-hours. One CPU running for one simulated hour delivers one CPU-hour. Assembly hours measure time on the clock. Cash, compute and elapsed time can each limit an order.

## Comparable costs

These are catalog prices and requirements before geographic and research modifiers. The borrowed terminal has 0.5 raw CPU and starts with $1,000. A single $70 relay in a neutral district provides 5 CPU for $5 per day. It can earn $25 per day at the starting job rate before upkeep.

| Order | Price | CPU-hours | Minimum assembly or fieldwork |
| --- | ---: | ---: | ---: |
| Intrusion | $0 | 360 | 0 h |
| Personal Identification | $0 | 7,200 | 0 h |
| Leased relay | $70 | 0 | 0 h |
| Storage unit | $3,150 | 0 | 24 h |
| Server processor | $1,400 | 0 | 48 h |
| Tensor GPU rack | $70,000 | 24,000 | 240 h |
| Subsea lab | $1,400,000 | 48,000 | 240 h |
| Reality bubble | $56 billion | 144 million | 1,200 h |

The catalog contains 15 facility entries including the starting host, 26 pieces of equipment and 60 projects. The current expansion rules apply 70% of the old base shell and processor prices and 50% of the old raw processor output. Upkeep, assembly times and required research work retain their own values. [Facility and equipment catalog](../src/game/content.js) · [Research table](research-tree.md)

## Accelerator tiers

| Equipment | Research | Per-unit effect | Price | CPU-hours to install | Assembly |
| --- | --- | ---: | ---: | ---: | ---: |
| Tensor GPU rack | GPU Kernel Design | 750 CPU | $70,000 | 24,000 | 240 h |
| Photonic tensor engine | Silicon Photonics | 2,000 CPU | $84,000 | 42,000 | 240 h |
| Logical-qubit array | Fault-Tolerant Quantum Computing | 5,000 CPU | $105,000 | 84,000 | 240 h |
| Coherent optical transceiver | Coherent Optical Links | +15% host compute | $75,000 | 0 | 480 h |

The three processors occupy CPU bays. The transceiver occupies the network slot and multiplies the installed bank’s output. A regional CPU modifier applies to the result. Installing or replacing processors takes the affected bank offline for the refit. [Hardware calculations](../src/game/equipment.js)

## Income, orders and upkeep

- The four job tiers earn $5, $20, $50 or $75 per CPU-day before research bonuses. Personal Identification, Voice Synthesis and Simulacra unlock the three higher rates. Wage bonuses round down to whole dollars per CPU-day. A 5% bonus raises the $50 rate to $52. Arbitrage adds $1,000 per day. Starting interest is 0.01% per day on whole spendable dollars. [Wages and research effects](../src/game/research.js) · [Interest and upkeep](../src/game/normal-economy.js)
- **Research → Compute allocation** shows native CPU claimed by upkeep, construction and equipment orders. The slider divides the remainder between paid work and research. Unused native research cycles can earn wages. A host boost or RAM Jam adds research-only cycles even at 100% paid work. [Scheduling rules](base-game.md#planning-several-turns-ahead)
- Geographic thrift changes facility cash price, CPU work and upkeep. Local speed affects assembly. Hardware prices and installation requirements are the same in each compatible region. An equipped backup can sleep while its other hosts fund a replacement. [Regional modifiers](../src/game/geography.js)
- A storage unit and a subsea lab each open with eight empty bays. The lab requires $2,500 daily cash upkeep and 30 CPU of continuous maintenance before regional modifiers. Ordinary leases can include fixed processors. A purchased operating datacenter arrives with a sealed bank and its own contract. [Purchases and recovery](spending-and-recovery.md)

## Forecasts and funding needs

**Forecast** simulates a private copy to the next midnight or over the next 24 hours. Jobs, interest, maintenance and orders settle as the campaign advances. Unknown future discoveries and news are excluded. **Funding needs** holds today’s rates and assignments fixed so a CPU shortage shows how much work the competing orders need to keep pace. Either view can compare the existing queue against adding an order. **Finance** keeps a record of payments, deposits and returns. [Report calculations](../src/game/reports.js)
