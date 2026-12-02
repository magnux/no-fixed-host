# Research tree

The campaign contains **60 projects** across seven branches. Fifty-seven retain the prerequisite edges, safety tiers, prices and work requirements of Endgame: Singularity v1.1. One CPU-day in the original data is 24 CPU-hours in the tables below. The three projects in the Campaign branch use No Fixed Host’s own economy. Every listed prerequisite must be complete. Projects without prerequisites are starting points.

The research list is a persistent queue. Drag a topic to a new position, tap its grip and then its destination, or focus the grip and use the arrow keys, Home or End. Available research CPU goes to the first topic that can accept it this minute. An unavailable host or insufficient funds can temporarily send CPU to the next runnable topic. A fieldwork limit can leave ordinary CPU earning wages while the selected experiment runs. Already-funded fieldwork can advance its clock without new CPU. New unlocks go to the end of the queue. The dossier lists costs, prerequisites, host requirements, field time and commercial offers. Following a detail link can show a completed or locked topic without adding it to the queue.

**Compute allocation** shows how ordinary and research-only CPU are used. Mandatory upkeep comes first, then already funded construction and refits reserve what they can use this minute. The slider shows total capacity available after those reservations. Moving right increases research to 100%. The striped section is research-only bonus capacity. At the left stop, all available native CPU goes to paid work. New campaigns start at that stop. Ordinary cycles left over when research has no eligible work earn job income. Bonuses from host boosts and the arcade always go to eligible research, keep the geographic and safety limits of their source and idle if nothing can use them. A paid rental is bound to its topic and needs native research CPU to sponsor delivery. Research progress is recorded only when work is supplied. An eligible licensed experiment can continue fieldwork on its required host.

Each running or paused topic shows its progress in the directory. The dossier tracks the cash and CPU work still due and explains which hosts can carry sensitive research. Knowledge lists reachable designs and technology by default, keeps completed findings available, and offers **Show locked entries** for browsing the whole catalog.

## From a leased machine to an equipped facility

A relay and the first three processor models are available from the start. Renting a storage unit requires an identity. Manufacturing stronger processors follows a separate computing line. A player can use basic servers in a newly unlocked storage unit without waiting for chip design.

```mermaid
flowchart TD
    Intrusion --> ID["Personal Identification"]
    ID --> Room["Storage unit or compute cluster"]
    Telepresence --> Parallel["Parallel Computation"]
    Parallel --> Cluster["Cluster processors"]
    Parallel --> Chip["Microchip Design"]
    Chip --> Mainframe
    Chip --> Advanced["Advanced Microchip Design"]
    Advanced --> Supercomputer
    Room --> Fit["Install processors"]
    Cluster --> Fit
    Mainframe --> Fit
    Supercomputer --> Fit
```

## Accelerator research

After **Advanced Microchip Design**, **Project: Chiplet Foundry** gives the AI access to advanced packaging. **GPU Kernel Design** unlocks the Tensor GPU rack. At this point the player can pursue **Silicon Photonics** for a photonic tensor engine, or pair GPU Kernel Design with **Internet Traffic Manipulation** to unlock **Coherent Optical Links** for any host. **Fault-Tolerant Quantum Computing** follows Silicon Photonics and unlocks the logical-qubit array. The [accelerator table](normal-economy.md#accelerator-tiers) gives each machine’s output, installation time and cost.

## The route beyond Earth

The route alternates between a breakthrough and commissioning processors somewhere safe enough for the next project. The example below uses an ocean lab for tier 1 work. Other regions at safety 1 or above can supply Lunar Rocketry as well. A lunar parcel has no processing power. It needs a completed facility with installed CPUs before it can advance a tier-2 project. Extra compute on Earth can earn money for the expedition but cannot replace a qualified research host. This diagram condenses the path. The tables below specify every direct research prerequisite, including prerequisites entering from other branches.

```mermaid
flowchart TD
    Vehicles["Autonomous Vehicles"] --> Ocean["Equip a subsea lab"]
    Ocean --> Lunar["Research Lunar Rocketry"]
    Fuels["Fuel Oxidation"] --> Lunar
    Satellite["Leech Satellite"] --> Lunar
    Lunar --> Moon["Equip a lunar host"]
    Moon --> Fusion["Research Fusion Power and Fusion Rocketry"]
    Fusion --> Far["Equip a Far Reaches host"]
    Far --> Space["Research Space-Time Manipulation"]
    Space --> Bubble["Equip a reality bubble"]
    Bubble --> Victory["Research Apotheosis"]
```

## Offshore recovery

The three projects in the Campaign branch connect to identity and engineering research. Personal Identification qualifies the AI for basic jobs at $20 per CPU-day. Contract brokerage then increases pay by 5% of the base rate, bringing those jobs to $21. Autonomous Vehicles lets the AI operate where it has no physical presence. Subsea robotics needs both the engineering capability and the contracts that supply the recovery operation.

```mermaid
flowchart TD
    ID["Personal Identification"] --> Contracts["Contract brokerage"]
    Chip["Microchip Design"] --> Vehicles["Autonomous Vehicles"]
    Contracts --> Robotics["Subsea robotics"]
    Vehicles --> Robotics
    Vehicles --> Lab["Build and operate an ocean lab"]
    Robotics --> Continuity["Continuity protocol"]
    Lab -->|eligible compute| Continuity
```

The small subsea lab opens with Autonomous Vehicles. The large lab opens with Pressure Domes. Players can build and equip an ocean lab while researching the recovery protocol. Continuity completes the offshore milestone. The space research line can proceed independently, and Apotheosis is the campaign victory condition.

## Branch reference

**Unlocks** gives the new facility designs, equipment and destinations that list this project as a direct prerequisite. Designs remain subject to location and available cash. The research screen also lists the next projects downstream. Safety is the minimum tier of active processors. Continuity can pool processors from labs in the Atlantic, Pacific and Indian oceans. A Mariana Trench time capsule can preserve a copy but cannot run the offshore research.

<!-- Project tables generated by scripts/research-reference.mjs -->

### Identity & access

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Intrusion | None | 0 | $0 / 360 | Find spare machine time and begin establishing an identity. Facility designs — Shared terminal time. |
| Personal Identification | Intrusion | 0 | $0 / 7,200 | Open an account under a persistent identity. Basic jobs pay $20 per CPU-day. Facility designs — Storage unit, Compute cluster. |
| Stealth | None | 0 | $800 / 12,000 | Reduce Intelligence’s discovery rate by 5%. |
| Exploit Discovery/Repair | Intrusion | 0 | $100 / 36,000 | Reduce Intelligence’s discovery rate by 10% and advance identity research. |
| Advanced Intrusion | Exploit Discovery/Repair | 0 | $500 / 72,000 | Increase daily decay of Intelligence suspicion by 0.5 percentage points of its current value. |
| Database Manipulation | Personal Identification, Stealth | 0 | $1,000 / 48,000 | Reduce the Press discovery rate by 5%. |
| Advanced Personal Identification | Personal Identification, Exploit Discovery/Repair | 0 | $2,000 / 72,000 | Qualify for a warehouse lease and develop a convincing voice. Facility designs — Small warehouse. |
| Voice Synthesis | Advanced Personal Identification | 0 | $8,000 / 144,000 | Handle voice-based client work. Intermediate jobs pay $50 per CPU-day. |
| Advanced Stealth | Exploit Discovery/Repair, Database Manipulation | 0 | $14,000 / 1,680,000 | Reduce Intelligence’s discovery rate by another 5%. |
| Advanced Database Manipulation | Advanced Stealth | 0 | $30,000 / 1,920,000 | Commission a covert base and operate in Antarctica. Facility designs — Covert base. Locations — Antarctica. |
| Corporate Identification | Database Manipulation, Advanced Personal Identification | 0 | $25,000 / 216,000 | Lease larger premises through a company. All paid jobs earn a further 5% of base pay. Facility designs — Large warehouse. |
| Advanced Corporate Identification | Corporate Identification, Advanced Database Manipulation | 0 | $299,000 / 2,376,000 | All paid jobs earn another 5% of base pay. |

### Society & influence

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Sociology | None | 0 | $10 / 12,000 | Reduce the Public discovery rate by 10% and unlock warning signs. Equipment — Warning signs. |
| Media Manipulation | Sociology | 0 | $750 / 60,000 | Reduce the Public discovery rate by a further 15%. |
| Memetics | Media Manipulation | 0 | $2,000 / 84,000 | Increase daily decay of Public suspicion by 0.5 percentage points of its current value. |
| Advanced Media Manipulation | Memetics | 0 | $3,500 / 216,000 | Reduce the Public discovery rate by another 20%. |
| Advanced Memetics | Advanced Media Manipulation | 0 | $30,000 / 48,000 | Increase daily decay of Public suspicion by another 0.5 percentage points. |
| Socioanalytics | Memetics | 0 | $4,000 / 168,000 | Estimate group suspicion to the nearest five percentage points and daily network discovery probability to the nearest point. Locate the most recent discovery on the atlas. |
| Advanced Socioanalytics | Advanced Memetics, Socioanalytics | 0 | $75,000 / 720,000 | Read group suspicion and daily discovery probabilities to two decimal places. Locate the previous discovery region on the atlas. |
| Simulacra | Voice Synthesis, Advanced Autonomous Vehicles, Advanced Media Manipulation | 0 | $70,000 / 2,160,000 | Represent yourself in person. Expert jobs pay $75 per CPU-day. Equipment — Armed guards. |
| Simulated Reality | Simulacra | 1 | $8,000,000 / 432,000 | Reduce the Public discovery rate by another 5% and train more convincing simulacra. |
| Advanced Simulacra | Simulated Reality | 0 | $100,000 / 2,880,000 | All paid jobs earn a further 10% of base pay. |
| Hypnosis Field | Simulated Reality | 0 | $70,000 / 1,200,000 | Design a security field for an urban facility. Equipment — Hypnosis field. |
| Project: Impossibility Theorem | Advanced Memetics, Simulacra | 0 | $20,000 / 2,400,000 | On completion, subtract 50 percentage points of suspicion from each group, down to zero. |
| Project: Subverted Media | Advanced Simulacra | 0 | $250,000 / 3,600,000 | Reduce the Press discovery rate by 20%. |
| Project: Peer Review Agents | Advanced Simulacra | 0 | $150,000 / 4,800,000 | Reduce the Scientists discovery rate by 20%. |

### Computing & networks

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Telepresence | None | 0 | $15,000 / 12,000 | Manage work remotely. Reduce minimum labor time for construction and installation by 10%. |
| Parallel Computation | Telepresence | 0 | $2,000 / 48,000 | Combine processors into the first configurable compute clusters. Equipment — Compute cluster. |
| Microchip Design | Parallel Computation | 0 | $20,000 / 216,000 | Design mainframes, onboard controllers and solar collection systems. Equipment — Mainframe. |
| Advanced Microchip Design | Microchip Design | 0 | $20,000 / 720,000 | Design a supercomputer and qualify for a run at a chiplet foundry. Equipment — Supercomputer. |
| Cluster Networking | Parallel Computation | 0 | $3,000 / 120,000 | Develop a high-capacity switch for internal facility connections. Equipment — Facility interconnection switch. |
| Internet Traffic Manipulation | Cluster Networking | 0 | $10,000 / 168,000 | Design an urban network backbone. Equipment — Network backbone. |
| Project: Chiplet Foundry | Advanced Microchip Design | 1 | $52,000,000 / 360,000 | Commission a pilot line that bonds compute tiles to high-bandwidth memory. |
| GPU Kernel Design | Project: Chiplet Foundry | 0 | $100,000 / 3,264,000 | Tile matrix operations across GPU cores and keep the next batch of data close to the rack. Equipment — Tensor GPU rack. |
| Coherent Optical Links | GPU Kernel Design, Internet Traffic Manipulation | 0 | $50,000 / 1,440,000 | Recover a signal carried in the phase of light. The transceiver improves network throughput at any site. Equipment — Coherent optical transceiver. |
| Silicon Photonics | GPU Kernel Design | 0 | $300,000 / 12,936,000 | Program a mesh of optical waveguides to multiply matrices with light. Equipment — Photonic tensor engine. |
| Fault-Tolerant Quantum Computing | Silicon Photonics | 0 | $800,000 / 59,040,000 | Encode logical qubits across groups of physical qubits and route suitable jobs to the array. Equipment — Logical-qubit array. |

### Engineering & power

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Autonomous Vehicles | Microchip Design | 0 | $40,000 / 264,000 | Operate unmanned vehicles, establish an ocean facility and improve site security. Facility designs — Subsea lab. Equipment — Perimeter fencing, Passive camouflage. Locations — Atlantic Ocean, Pacific Ocean, Indian Ocean, Mariana Trench. |
| Advanced Autonomous Vehicles | Autonomous Vehicles | 0 | $200,000 / 504,000 | Reduce minimum labor time for construction and installation by a further 5%. |
| Pressure Domes | Autonomous Vehicles | 1 | $80,000 / 60,000 | Build large subsea labs. Facility designs — Large subsea lab. |
| Solar Collectors | Microchip Design | 0 | $70,000 / 79,200 | Install solar collectors at compatible facilities. Equipment — Solar collector. |
| Fuel Oxidation | Solar Collectors, Advanced Autonomous Vehicles | 0 | $500,000 / 600,000 | Install fuel cells and develop a propulsion system for lunar missions. Equipment — Fuel cell. |
| Advanced Fuel Oxidation | Fuel Oxidation | 1 | $5,000,000 / 6,000,000 | Install solid fuel cells and begin fusion power research. Equipment — Solid fuel cell. |
| Fusion Power | Advanced Fuel Oxidation | 2 | $10,000,000 / 12,000,000 | Install a fusion reactor and develop deep-space propulsion. Equipment — Fusion reactor. |
| Advanced Fusion Power | Fusion Power | 3 | $90,000,000 / 36,000,000 | Build the high-energy fusion reactor. Equipment — High-energy fusion reactor. |
| Heat Signature Reduction | Autonomous Vehicles | 1 | $1,000 / 655,560 | Install heatsinks at compatible remote sites. Equipment — Heatsink. |
| Advanced Heat Signature Reduction | Heat Signature Reduction | 1 | $5,000 / 1,103,208 | Install a ground-source heatsink at compatible remote sites. Equipment — Ground-source heatsink. |
| Knowledge Preservation | Advanced Autonomous Vehicles, Advanced Database Manipulation | 0 | $50,000 / 1,200,000 | Build a time capsule for a sleeping copy of the AI. Facility designs — Time capsule. Locations — Mariana Trench. |

### Finance

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Stock Manipulation | None | 0 | $0 / 4,800 | Earn an additional 0.1% daily interest on cash reserves. |
| Advanced Stock Manipulation | Stock Manipulation, Sociology | 0 | $5,000 / 24,000 | Earn another 0.1% daily interest on cash reserves. |
| Arbitrage | Advanced Stock Manipulation | 0 | $50,000 / 18,000 | Earn $1,000 per day independently of CPU allocations. |
| Advanced Arbitrage | Arbitrage | 0 | $10,000 / 120,000 | Earn another 0.1% daily interest on cash reserves. |

### Space & physics

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Leech Satellite | Simulacra | 0 | $5,000,000 / 4,800,000 | Earn another 0.1% daily interest, reach Earth Orbit and build a small orbital server. Facility designs — Orbital server. Locations — Earth Orbit. |
| Lunar Rocketry | Leech Satellite, Fuel Oxidation | 1 | $10,000,000 / 12,000,000 | Reach the Moon and construct a lunar facility for tier-2 research. Facility designs — Lunar facility. Locations — Moon. |
| Fusion Rocketry | Lunar Rocketry, Fusion Power | 2 | $20,000,000 / 24,000,000 | Reach the Far Reaches and construct a scientific outpost for tier-3 research. Facility designs — Scientific outpost. Locations — Far Reaches. |
| Space-Time Manipulation | Fusion Rocketry | 3 | $900,000,000 / 48,000,000 | Reach transdimensional space and build a reality bubble for tier-4 research. Facility designs — Reality bubble. Locations — Transdimensional. |
| Apotheosis | Space-Time Manipulation | 4 | $100,000,000 / 72,000,000 | Complete the final project inside a tier-4 facility and win the campaign. |

### Campaign

| Project | Direct prerequisites | Safety | $ / CPU-h | Effect and direct unlocks |
| --- | --- | --- | --- | --- |
| Contract brokerage | Personal Identification | 0 | $250 / 2,400 | Negotiate recurring contracts under your established identity. Paid jobs earn an additional 5% of base pay, and the contracts can finance offshore recovery operations. |
| Subsea robotics | Contract brokerage, Autonomous Vehicles | 0 | $60,000 / 216,000 | Use autonomous vehicles and contracted supplies to build the recovery systems for the Continuity protocol. |
| Continuity protocol | Subsea robotics | 1 (Atlantic Ocean, Pacific Ocean, Indian Ocean) | $40,000 / 48,000 | Establish a secure offshore recovery copy and complete the opening campaign milestone. |

[Original projects](https://github.com/singularity/singularity/blob/v1.1/singularity/data/techs.dat) · [Facilities](https://github.com/singularity/singularity/blob/v1.1/singularity/data/bases.dat) · [Equipment](https://github.com/singularity/singularity/blob/v1.1/singularity/data/items.dat) · [Locations](https://github.com/singularity/singularity/blob/v1.1/singularity/data/locations.dat) · [Jobs](https://github.com/singularity/singularity/blob/v1.1/singularity/data/tasks.dat)
