# News and investigations

A **world story** adds or subtracts 10 percentage points from one investigator’s discovery multiplier. For example, a multiplier of 100% becomes 110% while a +10-point story is active. The group’s accumulated evidence is a separate value. Routine news can carry a small reward for the reader. Paid interventions can change evidence or discovery rates.

## The eight world stories

These investigations adapt the event effects and durations from *Endgame: Singularity* v1.1. The first column identifies the source events. The browser game uses its own headlines, dispatch text, characters and story IDs. Both games also record operational events such as research completions, facility openings, equipment deliveries and losses. [Reference rules](https://github.com/singularity/singularity/blob/v1.1/singularity/data/events.dat) · [English event catalog](https://github.com/singularity/singularity/blob/v1.1/singularity/data/events_str.dat) · [Reference log message types](https://github.com/singularity/singularity/blob/v1.1/singularity/code/logmessage.py)

| Reference story | No Fixed Host headline | Investigator | Change to multiplier | Duration |
| --- | --- | --- | ---: | --- |
| the-plague | The neighbourhood outage map stays online | Public | −10 points | Campaign |
| stranger-than-fiction | Viewers trace the edits in a viral lift video | Public | +10 points | Campaign |
| the-watchers | Cloud incident desks adopt a common case number | Intelligence | +10 points | Campaign |
| politics-as-usual | Review panel suspends automated referrals | Intelligence | −10 points | Campaign |
| lab-ai | Labs share a blind test for wandering models | Scientists | +10 points | Campaign |
| discrediting | An autonomy benchmark contained its own answers | Scientists | −10 points | Campaign |
| scandal | City paid for thousands of silent hotline calls | Press | −10 points | 21 days, then midnight check |
| investigation | Whose servers kept the substation awake? | Press | +10 points | 21 days, then midnight check |

The reference checks eligible stories after discoveries and before the daily update. Each has a Poisson intensity of 0.002 per eligible day. With all eight eligible, the mean wait for the first event is about 62.5 days after protection ends. The probability of at least one in the first 30 eligible days is about 38.1%. The six permanent stories leave the pool once published. Each Press story can return after its previous run expires. [Player update](https://github.com/singularity/singularity/blob/v1.1/singularity/code/player.py#L419-L480) · [Poisson interval roll](https://github.com/singularity/singularity/blob/v1.1/singularity/code/chance.py#L28-L45) · [Normal preset](https://github.com/singularity/singularity/blob/v1.1/singularity/data/difficulties.dat#L23-L31)

After opening protection ends, the browser campaign checks each eligible story once per simulated minute with probability 1 − exp(−0.002/1440). Free play suppresses new world-story rolls. Scheduled bulletins can still run during protection and free play. It stops after the first success for that minute. A temporary story that starts on day 10 at 14:37 ends on day 32 at 00:00. A story starting at midnight also survives the check exactly 21 days later. The event roll happens before expiration, so its earliest recurrence is the following minute. The investigator’s modifier is derived from currently active stories. Saving and reloading preserve its start time and the next random draw. [Reference expiry](https://github.com/singularity/singularity/blob/v1.1/singularity/code/event.py#L102-L125) · [Reference discover effect](https://github.com/singularity/singularity/blob/v1.1/singularity/code/effect.py#L91-L102) · [Browser rules](../src/game/events.js)

## Paid interventions

Open **Interventions** to see the quote, research requirements and next eligible time for each action. The clock measures cooldowns from purchase. The Public campaign and both diversions become available after opening protection ends. The Independent study requires a confirmed Scientists discovery.

| Intervention | Research and price | Investigation effect | Cooldown |
| --- | --- | --- | --- |
| Public campaign | Media Manipulation · $25,000 | Adds 2 percentage points to the nightly decay rate of remaining Public evidence for seven midnights. There is a 20% chance the sponsor is traced, adding 3 evidence points to Press or Intelligence. | 30 days |
| Independent study | Sociology · $50,000 per unreviewed case | A lab reports seven days after purchase. For the following 14 days, Scientists’ discovery rate in the case region falls 25% (50% chance), stays level (30%) or rises 25% (20%). Each case can be reviewed once. | 30 days |
| Phantom Crisis | Simulated Reality and Socioanalytics · $2,500,000 | Halves Intelligence discovery rates for four days. Public immediately gains 3 evidence points. | 45 days |
| Orbital Eclipse | Leech Satellite and Advanced Media Manipulation · $12,000,000 | Cuts Press discovery rates by 65% for two days. Scientists immediately gain 4 evidence points. | 60 days |

The Newswire publishes the purchase and any later exposure or replication findings. [Intervention rules](../src/game/interventions.js) · [Interventions screen](../src/ui/interventions.js)

## Listening to the campaign

| Broadcast | Publication | What the player sees |
| --- | --- | --- |
| Opening bulletins | Dec 12 at 04:20 and 10:20, then Dec 14 at 04:20 UTC | The opening highway bulletin is followed by the night-sky volunteer survey and secondhand accelerator market. |
| Correspondents | Day 1 at 05:00 UTC, then every four days while an assignment is available | Twelve city stories appear in a campaign-specific order. Six more come from remote stations after their regions' first field reports. [Assignments and sources](newsroom-sources.md) |
| City wire | Every day at 21:00 UTC | A city bureau files a short report on local technology, infrastructure or culture. Twelve beats rotate before repeating, with local counts and datelines. |
| Public editions | Day 6 at noon, then every four days through day 66 | Sixteen original reports cover everyday computing, orbital radio, machine cognition and local currencies. |
| Follow-up coverage | At 15:00 UTC, once an active world story is at least 24 hours old | Each of the eight investigative stories has a separate follow-up from the people affected. The desk publishes at most one follow-up each afternoon and each follow-up once per campaign. |
| Field reports | At 18:00, when a completed host occupies a previously uncovered remote region | Antarctica, the Atlantic, Pacific and Indian Oceans, the Mariana Trench, Earth Orbit, the Moon, the Far Reaches and Transdimensional space have distinct reports. At most one airs per evening. Each airs once per campaign. |
| Private network brief | Day 70 at noon and every four days thereafter | The AI summarizes the network’s current footprint and recent recorded operations. The byline identifies the information as private. |
| Investigation update | Any eligible minute | A new world story normally pauses playback. During an ordinary arcade round it goes to the Newswire without interrupting play. An actionable rescue or the end-of-protection chapter takes priority. Press-story expiry posts a coverage notice. |

The dock shows up to four headlines. It keeps a place for the latest world story or expiry notice for up to 22 days. While stories are active, **Coverage** opens their effects and expiration dates in **Activity**. Under **Event types**, choose **News** to find an earlier article, or use **Report kind → World stories** for the investigations. World-story rolls use their own seeded random stream. Scheduled news leaves that stream untouched. [News desk](../src/game/news-desk.js) · [Regression cases](../test/events.test.js)

## Reporting from December 2026

The newswire is an in-world publication. Its neighbourhoods, incidents, agencies, labs and quotations are fictional. The data-centre power investigation draws on the way power demand concentrates around computing infrastructure. The lift-video story uses signed edit histories as evidence for a particular edit. An unlabelled video gives its readers less information about provenance. Both stories leave the technical interpretation to the people reporting them. [IEA, Energy and AI](https://www.iea.org/reports/energy-and-ai) · [C2PA, Content Credentials](https://spec.c2pa.org/specifications/specifications/2.3/specs/ContentCredentials.html)

Each news dispatch carries a dateline. A local report inherits its host’s city, ocean station or off-world destination. A global story names the city of its filing bureau. Terrestrial pins use real geographic coordinates. Reports from the same point share a marker with a count and a page for each article. Markers fade over three game days. After the pin expires, you can still read the article from Activity while it is among the latest 1,000 campaign entries. [News markers and datelines](../src/game/news-markers.js)

Every article on the Newswire has one clickable keyword in its body. This includes the opening bulletins, correspondents, public editions, city wire, field reports, follow-ups, private network briefs, world stories, coverage endings, and paid-intervention announcements and results. One second after the article opens, the word lights up and fades over 0.2 seconds. Players who prefer reduced motion see a dotted underline. The same clipping pays once across the dock, reader, languages and saved campaigns.

A keyword pays $50–$200, credits up to 0.01% of one eligible topic’s total CPU work, or removes up to 0.1 percentage point of suspicion from one group. When there is no eligible research or evidence to reduce, the clipping pays cash. The journal records the result. The daily city wire and regular editions run independently of arcade invitations. [Finds and payout rules](../src/game/news-bounties.js) · [Attention Arcade invitations](minigames.md)
