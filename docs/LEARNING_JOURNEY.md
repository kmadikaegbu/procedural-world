# Learning Journey

Where I started, what I learned, what went wrong, and where I ended up. The
[Project Timeline](<../Tutorials/Project Timeline.md>) has a screenshot of every
stage, and the [progress log](progress/README.md) records what I built in each
class. This page is the story that connects them.

| Where I started · Sep 16 | Where I ended up · Dec |
| :---: | :---: |
| ![The first version: a noise island with cone trees](<../Tutorials/timeline/01-034ffb5.jpg>) | ![New York City today, with Roosevelt Island](<../Tutorials/timeline/18-nyc.jpg>) |
| One island of noise, cone trees and weather. | Four hundred years of New York, with a simulated Roosevelt Island. |

---

## 1. Where I started

My first commits, in late August and early September, are not code at all: my Obsidian notes, and
tutorials I wrote for myself on Git, GitHub, React and three.js
([Tutorials](../Tutorials/README.md)). Writing those tutorials was how I learned
the tools.

The first working version (Sep 16) was a single island: fractal noise masked to
an island shape, colour bands for sand, grass, rock and snow, cone-shaped trees
scattered at random, weather, and a separate "noise orb" scene. A week later it had a minimap, a sea-level slider, snow that built
up and melted, and it was on Firebase, so it had a public link from early on.

## 2. What I learned, class by class

| Stage | What I built | What I learned |
| --- | --- | --- |
| Noise (Sep–Oct) | Perlin + cellular noise, octaves, redistribution, terraces, a grayscale noise view | A landscape is a stack of simple layers. Each parameter (frequency, octaves, persistence) has one visible job, and a debug view that shows one layer at a time makes them understandable. |
| Voxels (Oct 7) | The same height field drawn as instanced cubes | The data and how it is drawn are separate. One height function can feed a smooth mesh, voxels and the minimap. |
| Simulation (Oct 13) | Hydraulic erosion: thousands of raindrops carrying sediment | A simulation can be layered on top of procedural noise as *offsets*, so it can be switched off or redone without losing the original. |
| Grammars (Oct 13) | L-system trees, four levels of detail, a scatter tool, seasons, ivy | A short string of rules can grow a convincing tree, and the same rules can be cut back to make cheaper versions of it. Performance is a design constraint, not an afterthought. |
| Shaders (Oct 21–25) | Gerstner-wave water, per-pixel grass | Some detail is cheaper to compute per pixel on the GPU than to model. |
| Scale (Oct 25–27) | Readable and true-to-scale modes, natural tree sizes | Real scale makes a city look empty and its trees invisible. I had to choose what to exaggerate, and say so. |
| Real data (Oct 29 – Nov 11) | New York's real coastline, building footprints and streets, built up year by year | Procedural methods are strongest when they fill the gaps in real data: the hills that no longer exist, the buildings that were demolished. |
| Agents (Nov 2) | Birds as boids, deer and foxes as state machines, a habitat that shrinks as the city grows | Believable behaviour comes from small local rules and a few states, not from scripting each animal. |
| City simulation (Nov 11) | Roosevelt Island's people, cars, Tram, subway and bus on daily schedules | A city simulation is units, agents, paths and resources (after Stone Librande's SimCity diagrams), and it needs debug views to be readable at all. |

The biggest shift was in the project itself. Until late October it was a
procedural island that happened to look a bit like Roosevelt Island. In
November I rebuilt it around **New York's history of made ground**: the city
grew by filling in its own shoreline, and the land it built is where the sea
comes back first. From then on, every technique had a reason to be there: noise
for the lost hills, the timeline for the growth, agents for the wildlife that
retreated, and the island simulation for the city today.

## 3. What went wrong

Most of what I learned came from things that didn't work the first time.

| Problem | Why it happened | What I did |
| --- | --- | --- |
| Trees floated over open water at the coast | They were placed on the height formula, not on what was drawn | Snapped them to the ground and kept them on land (Oct 7) |
| The cone trees looked fake | A cone has no structure | Replaced them with L-system trees (Oct 13) |
| Trees flickered as the camera moved | A tree right at a level-of-detail boundary kept switching | Added a dead band (hysteresis) around each boundary, found with the LOD debug view |
| The noise orb didn't belong | It was a separate demo, not part of the world | Removed it (Oct 27). Not every experiment has to stay. |
| Trees, buildings and animals were all at different scales | Each was sized by eye, separately | Put everything on one scale ruler, with Readable and True-to-scale modes |
| Roosevelt Island was a hill | The noise treated it like the rest of the land | Made it flat, as it really is (Nov 11) |
| The fox sank under the ground | Animals stood on the height *formula*, but the mesh only samples it on a grid, so between grid lines the drawn ground was higher | Made animals stand on the drawn mesh itself (Dec 1) |
| People and cars moved unnaturally fast | The island's clock runs 3 simulated minutes a second | Added a Real-time mode |
| A tree grew inside a car | Trees were scattered before the street data had loaded | Re-checked the trees whenever the streets arrive |
| People walked in the road and through each other | Everyone used the same line down the middle of the pavement | Gave each walk its own lane, and made people step aside (boids separation) |
| Editing mode, flood heights and camera flights had bugs | Features interacted in ways I hadn't tested | Fixed them together (Nov 11) and added the debug layers to see such things sooner |
| The repository was a mess of class folders | Each class started as its own project | Merged their histories into one repo with a clear layout (Oct 7) |

The pattern I noticed: most bugs were two systems disagreeing about the same
thing, like where the ground is, or whether the streets exist yet. The fix was
usually to make both read one shared source, which is the main idea in
[How the World Fits Together](<../Tutorials/How the World Fits Together.md>).

## 4. How I worked

- **Small steps, each one visible.** Every stage was committed, deployed and
  photographed, so I could always compare against the last working version.
- **Debug layers before tuning.** I couldn't tune what I couldn't see. Most
  systems got a debug switch ([Debug Layers](DEBUG_LAYERS.md)).
- **Seeds for everything,** so any bug could be reproduced exactly.
- **Real references.** NYC Open Data, the NOAA tide gauge at the Battery, census figures,
  and published methods (Reynolds, Lindenmayer, Gerstner, Librande), all listed
  in [Tools and Procedural Techniques](TECHNIQUES.md).
- **An AI coding assistant** helped write much of the code and documentation
  under my direction. I decided what to build, researched the history, tested
  each change in the browser and reported what was wrong. See
  [Assets and AI Disclosure](DISCLOSURE.md).

## 5. Where I ended up

[New York, Made Ground](https://procedural-world-design-app.web.app): a
browser app that walks through four hundred years of New York, from Mannahatta
in 1609 to a possible 2100.

- The ground is real where data exists and procedural where it doesn't.
- The city grows year by year from real building and street data.
- Animals live on the wild land and retreat as it is paved.
- Roosevelt Island runs as a small city of commuters, children, hospital
  staff and visitors on the Tram, subway and bus.
- The sea rises over the made ground first.

It uses eighteen procedural techniques, each documented with its algorithm and
key parameters in [Tools and Procedural Techniques](TECHNIQUES.md).

**What I'd do next:** add wind as a real vector field that varies across the
map, and use greedy meshing so the voxel view can show more of the city.

---

Back to the [README](../README.md)
