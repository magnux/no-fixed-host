# The AI avatar

![Six in-game portraits. A text smile becomes a pixel face, gains a head and body, then develops a sculpted mask and a crown of floating facets.](images/avatar-forms.png)

Each campaign draws one of sixteen names for the AI. Click the name above the portrait to edit it. Press Enter or leave the field to save, or press Escape to cancel. The name belongs to the campaign and travels with its save.

The portrait in the command dock shows the highest form your completed research unlocks. Six segments beneath the image mark its place in the sequence. Select the form name beside the AI’s name to see the current milestone, the next form and the research behind each part. Parts unlock independently of the form. Select a checked part to highlight it on the portrait and show its name. Select it again or close the guide to clear the highlight.

## Forms

| Form | Unlock | In the portrait |
| --- | --- | --- |
| Terminal | Awakening | A blinking cursor beside `^-^`. |
| Face | Complete any research | The smile becomes a pair of pixel eyes that can glance toward the newswire or a lost region. |
| Presence | Telepresence | A tilted, metal shell surrounds the face. Telepresence can be the first completed project. |
| Chassis | Autonomous Vehicles | The head fits onto a segmented neck with articulated shoulders and a chest plate. |
| Simulacrum | Simulacra | The shoulders broaden, the mask tapers and the optical slits follow the eyes. |
| Ascendant | Apotheosis | The face becomes prismatic and four facets float free of the body. This form carries into free play. |

## Research and parts

| Complete this research | Effect on the avatar |
| --- | --- |
| Cluster Networking | Two relay antennae appear at the temples. |
| Voice Synthesis | A seven-bar waveform appears next to the face and responds to incoming news. |
| Socioanalytics | A tracking lens frames one eye. |
| Solar Collectors | Blue photovoltaic fins unfold on either side of the body. |
| Fusion Power | An amber core lights up in the chest. |
| Space-Time Manipulation | Two intersecting orbits form a halo behind the body. |

## The network around the portrait

Each region has a fixed place on the outer ring. Several hosts in one region share a light. It is solid when at least one host there has an active processor and hollow when every available processor there is asleep. A link dims when either of its endpoints is asleep. An empty facility or a processor bank undergoing a refit contributes no light. The **Online** and **Asleep** counts refer to regions. The portrait’s accessible description names each lit region, its state, the form and unlocked parts.

When discovery, maintenance failure or dismantling removes a region’s last processor bank, a dashed trace marks its place for 2.5 seconds and the portrait looks toward it. A refit can temporarily darken a region while its bank still occupies the site. From Face onward, a new bulletin or world story draws the gaze toward the newswire for 1.2 seconds. A loss takes priority when both arrive together. Loading a save restores the portrait from completed research and surviving hardware without replaying old reactions. The system’s reduced-motion setting suppresses blinking and pulsing.

[Form and part requirements](../src/game/avatar.js) · [Regional loss rules](../src/game/facility-operations.js) · [Portrait reactions](../src/ui/avatar-panel.js)
