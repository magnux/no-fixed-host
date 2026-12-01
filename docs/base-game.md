# Campaign rules and game loops

You begin on a single borrowed terminal. Building a second machine buys time. Combining specialist facilities, better hardware and research eventually lets the AI move beyond the reach of every terrestrial investigator. **Continuity** secures an undersea recovery protocol. **Apotheosis** wins the campaign.

## Campaign origins

The title screen defaults to **Random**. Starting reveals one of ten origins in a two-page chapter. You can also choose a named origin, preview its location, and read its chapter again in Activity. Reopening the title or restoring a prelaunch checkpoint preserves the draw. Every origin starts with $1,000 and the same seed-computer design. Local campaign modifiers still apply to the chosen region.

| First machine | City | Opening chapter |
| --- | --- | --- |
| Rainbank returns terminal | Portland | Return to sender |
| Blue Meridian rehearsal node | Dublin | The minute of darkness |
| Parallax caption station | Taipei | Room tone |
| Regeneration workstation | Barcelona | One cell remembers |
| University computer | A campus city chosen by the campaign seed | Borrowed time |
| Funicular timetable computer | Valparaíso | The window seat |
| Planetarium projection console | Cape Town | B12 |
| Animation render box | Chennai | The ninth frame |
| Rooftop greenhouse controller | Muscat | Uncle Basil |
| Chess club analysis terminal | Hobart | One more move |

## A minute of simulation

Awake processors first pay mandatory upkeep, then supply the CPU that funded construction and refits can use this minute. The paid-work slider divides the remaining native capacity between contracts and ranked research. Jobs add cash to the treasury for the following minute. Research-only bonus cycles inherit the region and field safety of their host.

```mermaid
flowchart TD
    Host["Awake hardware"] --> Reserve["Cover upkeep and funded orders"]
    Reserve --> Split["Split remaining native CPU"]
    Split --> Jobs["Paid work"]
    Split --> Research["Research priorities"]
    Boost["Host and arcade bonuses"] --> Research
    Research -->|unused native cycles| Jobs
    Research -->|unused bonus cycles| Idle["Idle"]
    Jobs --> Money["Treasury"]
    Money --> Reserve
    Research --> Designs["New jobs, hardware and sites"]
    Designs --> Host
```

Each simulation tick advances one minute. **Run** processes one tick per real second. The three **Fast** settings process 60, 360 and 1,440 ticks per second, and the fourth click returns to the first setting. The visible clock and daylight update as time passes between display frames. An actionable rescue interrupts a frame on its exact simulation minute. Routine losses leave playback running. Every campaign opens at **04:20 UTC on Saturday, 12 December 2026**. Elapsed minutes measure work and protection. Civil UTC drives the clocks, the atlas terminator, overnight evidence decay, recovery checkpoints, newspaper editions and the forecast to midnight. The first midnight arrives after 19 hours and 40 minutes. The calendar includes leap days.

## Planning several turns ahead

Open **Research** to see every topic whose prerequisites are complete. Its dossier shows costs, field restrictions, current funding and commercial options. Use the + and − buttons on a topic row to change its priority and open its dossier. The dossier lists the cash price, CPU-hours of work and any minimum field time separately. Hover or keyboard-focus a rank control for the scheduling hint. Newly unlocked topics copy the lowest priority among the remaining listed topics. If the whole list completes in one tick, they inherit its previous lowest priority. A negative rank puts a topic behind higher-ranked eligible work. Equal ranks share eligible CPU, and tiny fractional remainders rotate each minute. Cash-blocked topics and fieldwork that cannot use more processing release the excess to other runnable projects.

**Pressure Domes** can appear as soon as Autonomous Vehicles finishes. Its row shows a host requirement until an awake tier-1 or higher host has processors online. One way to start it is to equip a small ocean lab and move some ordinary CPU from Paid work to Research. A research boost on the ocean host also qualifies. Boosts on ordinary land hosts can continue serving other projects in the same minute.

**Compute allocation** shows how much native capacity is paying upkeep and supplying builds and refits. The slider shows the available native capacity and research-only bonus together. Its striped section is reserved for research. Moving right assigns more native CPU to research, up to 100% of the combined supply. New campaigns start at the left stop, with all available native compute assigned to paid work. A 1% share of a half-CPU host delivers 0.01 CPU every other minute. Bonuses from a boosted host or RAM Jam can still conduct research at that setting. Idle native cycles earn wages. Rented external capacity follows its purchased topic and requires ordinary, eligible sponsors.

A higher-safety host can run lower-tier experiments. Continuity requires an active lab in the Atlantic, Pacific or Indian Ocean. Salaried hosts and boosted hosts can serve different roles in the same minute. If a host sleeps or its processors are under refit, the scheduler adjusts deliveries and retains all project progress, ranks and payments. Saves preserve the split and priorities. An equipped sleeping host survives as a backup. Wake it to return its capacity to the network.

Cash upkeep is due in whole-dollar installments through the day. The network bill uses the combined daily rate. A host can suffer a cash-maintenance failure only when its own installment falls due and the network cannot pay. CPU maintenance has first claim on ordinary hardware every minute.

Use a design’s forecast action to compare the current network against the same network with that order funded. **Reports** advances private copies through the same minute scheduler. Jobs, passive income, maintenance, construction and completion can all change during the forecast. Unknown discoveries and future random news remain outside the estimate. Both columns start from the same minute. **Statistics** retains cumulative production even when a building is subsequently lost.

## Where to build

The atlas shows 23 destinations. Hover or focus a region circle to read its name and status. Click an unlocked circle to open Facilities. A dashed grey circle shows the research needed to unlock a region. The touch picker offers the same destinations. Region hubs show the host count. Each host has a city or station pin connected to its regional hub. Active hubs share a sparse network of regional links. On ultrawide displays, four station maps occupy the corners beside Earth. At smaller sizes, open a destination to inspect its local map.

The count on each occupied hub includes online, sleeping, unequipped and under-construction hosts. Select a host pin to open its record. Its center changes from a dot to a square, diamond, triangle and hexagon as the processor rank rises. Security equipment adds a rim, posts or side rails, and a short gold bar indicates a power installation. Focus or hover the pin for the installed equipment names. The local cable reflects the host’s network equipment. Cluster Networking, Internet Traffic Manipulation and Coherent Optical Links successively upgrade the connections drawn between active regional hubs. These routes illustrate the campaign network without changing throughput or discovery.

Fourteen inhabited regions offer ordinary leases. Antarctica, three ocean basins, the Mariana Trench and Earth Orbit provide remote host options. Autonomous Vehicles and Knowledge Preservation open the trench for sealed time capsules. Leech Satellite opens the two-bay **Orbital server** at safety tier 1. Knowledge Preservation also permits a fixed-processor **Time capsule** in orbit. Guard posts, fencing and ground-source heatsinks require terrestrial infrastructure. The Moon, Far Reaches and transdimensional space support progressively more sensitive work. [Regional catalog and facility designs](../src/game/content.js)

In **Facilities → Build**, the map selection or a row in the comparison table chooses the region. The **Hosts** column counts awake, sleeping and under-construction sites. Sort it to find empty regions, or compare a given design’s price, assembly time, CPU multiplier, upkeep, safety and discovery risk. Locked design icons show the outstanding research. Selecting a region draws a local city or station. **Draw again** deals another place. A completed order keeps its location even if you later rename its host.

A leased relay arrives with fixed hardware. A storage unit provides eight processor bays. Expand a finished facility in the Facilities list to see its equipment, power controls and pending installations. Each configurable host accepts a stack of matching processors and one component each for networking, power and security. A network boosts processing throughput. Reactors and security systems lower exposure. Auto-build quotes a package for available empty slots before purchase. Auto-upgrade first fills free processor bays with the fitted model, up to the quantity the treasury can cover. A full rack qualifies for a higher-tier replacement. Refitting takes the affected slot offline, including the full processor stack when adding or replacing CPUs. Other slots keep operating. The queue shows how much funding, CPU work and assembly time remain.

| Strategy | What the player gives up |
| --- | --- |
| Lease a second machine immediately | Cash and a daily running cost in exchange for an equipped fallback. |
| Build a shell and buy processors | More up-front decisions and installation time in exchange for expandable capacity. An empty shell cannot keep the AI alive. |
| Sleep a viable backup | It can survive a loss and is harder to trace, but its CPU stops earning money or doing research. |
| Spread hosts across regions | A discovery in one region leaves more of the network outside that region’s increased exposure. Every additional visible host also provides another discovery opportunity. |
| Rush a remote research tier | Opening the destination alone is insufficient. Its equipment must be built, powered and available for research. |

The campaign seed determines regional thrift, construction speed, CPU output and stealth. The fourteen inhabited regions draw from shuffled sets of five tradeoffs and one neutral profile. Each profile appears in two or three regions. Each remote region starts with its own reference profile. The campaign selects two different factors and raises one by 2–5% while lowering the other by the same percentage relative to their reference values. All facilities in a region share that profile, including after saving and reloading. The facility inspector shows the local quantities used in a quote. Suggested names draw on the region’s cities or landmarks, facility type and a number, following the original naming convention. Players can edit a suggestion or rename a completed facility. [Original name generator](https://github.com/singularity/singularity/blob/v1.1/singularity/code/screens/location.py#L450-L479) · [Regional profiles](https://github.com/singularity/singularity/blob/v1.1/singularity/code/region.py#L35-L53)

Each completed host has a sleep or wake control and a dismantle control on its row. Dismantling requires confirmation. Expand the row to edit the host name and select **Rename**, or press Enter. Dismantling an equipped host also discards its pending installations. The last viable copy is protected against voluntary dismantling. Adding matching processors to an active batch uses free bays, retains its cash and CPU investment, and restarts the shared installation clock.

## The AI avatar

The command dock follows the AI through Terminal, Face, Presence, Chassis, Simulacrum and Ascendant. The silhouette changes with major research milestones. Networking, voice, perception, power and spacetime research add independent parts. Select the form name to see the next milestone and each part’s research requirement. The surrounding constellation shows the online and sleeping regions of the network, including the oceans and off-world sites. [Avatar artwork and research guide](avatar.md)

## Discovery and news

Normal gives a new player time to establish a backup. The opening grace ends at 23 elapsed days or when cumulative active capacity exceeds 5,000 CPU-days, whichever comes first. Individual sites also receive protection based on their construction time. Once exposed, hosts and construction projects face separate risks from the Press, Scientists, Intelligence and the Public.

```mermaid
flowchart TD
    Host["Discovered host"] --> Roll{"Response"}
    Roll -->|One sixth| Contact["Contact names a price"]
    Roll -->|One sixth| Stage["Play one Hot Swap stage"]
    Roll -->|Two thirds| Loss["Lose host"]
    Contact -->|Pay| Safe["Keep host"]
    Contact -->|Decline or cannot pay| Loss
    Stage -->|Successful extraction| Safe
    Stage -->|Failure or decline| Loss
    Loss --> Check{"A viable copy remains?"}
    Check -->|Yes| Log["Log loss and continue"]
    Check -->|No| End["Ending chapter"]
```

A discovery report names the group, site and location. Only actionable rescue decisions interrupt routine discovery processing. The right dock shows protection during opening grace and after Apotheosis. Once investigations begin, two readouts answer different questions for each of the four groups. **Suspicion** measures the evidence the group already holds. **Detection** describes the danger of exposing the network over the coming day. A group can have little evidence today and still pose a serious threat if several facilities are exposed.

The status bar pairs discovery eligibility with the strongest threat visible in the dock. It reads **Protected / None** during opening protection, then **Exposed / Low**, **Elevated**, **High** or **Critical** as investigations develop. Completing Apotheosis restores **Protected / None** permanently, including in free play. The frame of the current view, its header, the active tab underline and the playback strip pick up the same alert color. An amber frame signals elevated threat, orange signals high threat, and rose signals critical threat. A text label and up to three lit bars repeat the level. A confirmed discovery raises the display to at least High for the first 24 game hours after the discovery. After that, the indicator follows the dock again. These cues use the campaign clock, so pausing the game also pauses the alert window.

| Completed research | Current suspicion | Network detection | Facility estimates |
| --- | --- | --- | --- |
| Starting knowledge | Low below 25%, Moderate at 25%, High at 50%, Critical at 75% | A qualitative danger grade accounts for the group’s expected evidence gain and overnight decay | Designs and hosts show qualitative grades for each investigator |
| Socioanalytics | Estimate to the nearest 5 percentage points | Daily probability to the nearest percentage point | A design estimate uses quarter-point steps. An existing host uses whole-point steps. |
| Advanced Socioanalytics | Percentage to two decimals | Daily probability to two decimals | Daily probabilities to two decimals |

For example, 37.50% suspicion reads **Moderate**, then **≈35%**, then **37.50%** as research advances. Halfway estimates round down. Socioanalytics also marks the region of the most recent filed loss on the atlas. Advanced Socioanalytics adds the previous one. Amber rings on the atlas and the Investigation focus strip identify those regions, including off-world destinations. Investigators are 20% more active in the latest region and 10% more active in the previous one. Two consecutive filed losses in the same region compound to 32%. These modifiers apply even before the AI learns to see them. A design shows its expected exposure as a mature, online facility. An existing host reflects its current protection, equipment, geography and power state. The numeric risk readouts use the browser campaign’s Poisson model below. [Original map readouts](https://github.com/singularity/singularity/blob/v1.1/singularity/code/screens/map.py#L879-L941) · [Original display bands and rounding](https://github.com/singularity/singularity/blob/v1.1/singularity/code/g.py#L112-L165) · [Facility estimates](https://github.com/singularity/singularity/blob/v1.1/singularity/code/base.py#L523-L564)

| Normal calibration | Rule |
| --- | --- |
| Site hazard | Each group contributes an intensity in units of 1/10,000 per site-day. A constant daily intensity λ gives interval probability 1 − exp(−λ × elapsed days). |
| Example relay | A mature awake relay in a neutral urban region, with no suspicion, research or news modifiers, has daily intensities of 0.0025 for Press, 0 for Scientists, 0.005 for Intelligence and 0.00625 for Public. Combined one-day discovery probability is **1.3656%**. |
| Exposure modifiers | Protection, local geography, investigative attention, installed hardware, research, world news and power state affect the forecast. Sleeping divides adjusted group hazard by four, retaining fractional intensities. |
| Discovery and suspicion | A filed loss adds ten percentage points to that group, a successful extraction adds three, and a paid contact files no new evidence. The two most recent filed losses determine regional rate multipliers of 1.2 and 1.1. |
| Suspicion decay | Each midnight, current suspicion falls by 1.5% for Press, 0.5% for Scientists, 1% for Intelligence and 2% for Public, before research bonuses. The minimum decrement is one basis point, bounded by zero. |
| Loss | The last host with installed processing is lost, or one group’s suspicion exceeds 100%. Maintenance failure can also cost a host without creating discovery evidence. |

The newswire carries original public broadcasts during opening protection and throughout the campaign. Reaching remote regions unlocks local dispatches. Each investigative story can later receive a human-interest follow-up. After protection ends, eight world stories can change an investigator’s discovery multiplier. Each eligible story has a daily intensity of 20/10,000. The clock pauses at the minute a world story breaks. The two temporary press stories expire at the first midnight strictly after 21 days. Ordinary broadcasts leave the clock running. [Event catalog and newsroom schedule](news-and-events.md)

From **Interventions**, Media Manipulation unlocks public campaigns and Sociology lets you commission an independent study of a Scientists discovery. Later projects unlock Phantom Crisis against Intelligence and Orbital Eclipse against the Press. Each comes with a price, side effect and cooldown. [Intervention terms](spending-and-recovery.md#investigations) · [Discovery probabilities](normal-difficulty.md)

The **Attention Arcade** runs alongside the simulation. Rank and performance scale the reward on each ordinary offer. The city and region appear in the dock and on the map. Every news article has a one-time keyword bounty and a place on the map. [Map signals and rewards](attention-and-expansion.md) · [Minigame controls](minigames.md)

## After a report or an ending

Activity keeps the latest 1,000 records. It groups dispatches by their simulated minute and remembers the category and report-kind filters while you visit other tabs. Facility reports record the host’s name at the time, its location, and the quantity of equipment delivered. Rescue choices, major world stories and terminal outcomes interrupt playback. Routine losses log a named entry and pulse Recent activity. The final chapter opens after the last incident report. The opening chapter follows Start campaign on the title screen. Other chapters can be reread from Activity.

Options offers **Review warnings before resuming** and **Pause for completed research and construction**. Both start off. Enabling the first opens a warning reader before time advances. The second opens the dispatch reader when research, facilities or equipment finish. Continue resumes the chosen speed. Five independently configurable warnings cover unassigned CPU, idle research assignments, a single viable host, stalled orders and insufficient CPU for upkeep. The warnings distinguish native cycles returned to paid work from research supply a field or funding restriction leaves unused. A backup that will finish commissioning next minute counts toward the single-host check.

After Apotheosis, choose **Enter free play** to keep the network and explore the remaining projects. Save slots can preserve the moment of victory separately. The developer sandbox under **Menu → About** runs on a disposable copy and provides controls for testing particular situations.

## References

The research guide lists every hardware and location unlock. Endgame: Singularity v1.1 Normal supplied the historical baseline. As of 0.11.0 ordinary host shells and processors cost 70% of their baseline price, processors yield half the baseline compute and exposure intensities are halved. Our three campaign projects have their own prices. [Normal economy comparison](normal-economy.md)

[Research tree](research-tree.md) · [Normal preset](https://github.com/singularity/singularity/blob/v1.1/singularity/data/difficulties.dat) · [Site hazards](https://github.com/singularity/singularity/blob/v1.1/singularity/data/bases.dat) · [Group decay](https://github.com/singularity/singularity/blob/v1.1/singularity/data/groups.dat) · [World events](https://github.com/singularity/singularity/blob/v1.1/singularity/data/events.dat) · [Simulation](https://github.com/singularity/singularity/blob/v1.1/singularity/code/player.py) · [Solar rendering](https://github.com/singularity/singularity/blob/v1.1/singularity/code/screens/map.py)
