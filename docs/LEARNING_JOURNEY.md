# Learning Journey

This is my reflection on the semester: where I started, the feedback I got at
the mid-term review, what I changed because of it, and what I learned along
the way. The [Project Timeline](<../Tutorials/Project Timeline.md>) has a
screenshot of every stage, and the [progress log](progress/README.md) records
what I built in each class.

| Where I started · Sep 16 | Where I ended up · Dec |
| :---: | :---: |
| ![The first version: a noise island with cone trees](<../Tutorials/timeline/01-034ffb5.jpg>) | ![New York City today, with Roosevelt Island](<../Tutorials/timeline/18-nyc.jpg>) |
| One island of noise, cone trees and weather. | Four hundred years of New York, with a simulated Roosevelt Island. |

---

## 1. Where I started

I came into this class as an MBA candidate, not a designer or a game developer.
Before I could build anything I had to learn the tools, so my first commits in
late August and early September aren't code at all: they're my Obsidian notes
and the tutorials I wrote for myself on Git, GitHub, React and three.js
([Tutorials](../Tutorials/README.md)). Writing them was how I taught myself.

My first working version, on Sep 16, was a single island: fractal noise shaped
into an island, colour bands for sand, grass, rock and snow, cone trees
scattered at random, some weather, and a separate "noise orb" scene. A week
later I had a minimap, a sea-level slider and snow that built up and melted,
and I'd put it on Firebase so it had a public link.

From there I added one technique after another, following the classes: noise,
voxels, erosion, L-system trees, water and grass shaders, real-world scale. I
was trying to recreate Roosevelt Island, where I study, and I was proud that
each feature worked. What I didn't have was a reason for any of it.

## 2. The mid-term review

At the mid-term I presented the project to a panel, and on Oct 25 my professor
sent me the rubric. It was hard to read:

| Area | Rating |
| --- | --- |
| Use of precedents | Poor |
| Transformation of precedents | Poor |
| Aesthetic intentionality | Poor |
| Conceptual goals, development and execution | Fair |
| Design position | Fair |
| Research ability and methodology | Fair |
| Self-critical of project | Good |

The message was clear once I sat with it. My world was technically impressive,
but it was a list of features, not an argument. I hadn't shown whose work I was
responding to, I hadn't made those ideas my own, and I couldn't say why my
world looked the way it did. The question I couldn't answer was: **what is this
world *for*?**

I'll be honest that my first reaction was disappointment. But it also made
sense. Precedents and a design position are habits that design students learn
in their first year, and I'd never been taught them. That was a gap in what I
knew, not in what I could do, so I set out to close it.

After the review I met with my professor one-on-one to get feedback
on where I could improve. He gave me a lot of helpful suggestions, and they
improved my overall project concept. I went in wanting to understand the
design marks, not to argue the grade, and I came out with a plan I could act
on. That meeting is where the changes in the rest of this page started.

## 3. The biggest change: from recreating an island to telling a story

Before the mid-term, I was **recreating Roosevelt Island**. I had no story and
I wasn't relying on any precedent. I was just trying to make a convincing copy.

After the review I started studying other people's work, and that turned out
to be the thing that unlocked my own ideas. Looking at how others had pictured
and planned New York didn't box me in. It gave me more ideas of my own than I'd
had all semester:

- **The Welikia / Mannahatta Project** (Eric Sanderson) reconstructs Manhattan
  as it was in 1609. That gave me a starting point, and a question: Welikia
  shows one moment, so what about everything that happened in between?
- **The Commissioners' Plan of 1811** made me see the street grid as something
  that *arrived* and flattened the land, rather than something that was always
  there.
- **Johnson and Burgee's Roosevelt Island plan** (1969) treated the island as a
  planned counter-city. That gave my island a role: the place that stays
  different.
- **Rem Koolhaas's *Delirious New York*** celebrates the grid as the machine
  that makes the city. I decided to show what the grid replaced.
- **Louis Kahn's Four Freedoms Park** showed me the island's tip as a place to
  look back at the city.
- **My classmate Jessica Hsiao's *Wildform*** taught me how to teach a user: a
  guided first run, and a simple view beside a Lab with every dial. Her story
  runs the other way from mine (there, nature builds; here, the city replaces
  nature).

Putting these together gave me my design position: **New York's ground is
made, not given.** The city grew by clearing forest, laying a grid and filling
in its own shoreline, and the ground it made is where the rising sea comes back
first. Roosevelt Island is the counterpoint, the one piece of ground that stays
green.

So the project changed from a copy of one island into **New York City, Made
Ground**: a timeline from 1609 to 2100 that shows the city's past and a
simulated prediction of its future. The full argument is in
[History and Design Position](<../Tutorials/History and Design Position.md>),
and the precedents table is in the [README](../README.md#standing-on-precedents).

## 4. What I changed after the review

Each piece of feedback turned into concrete changes:

| Feedback | What I changed |
| --- | --- |
| **Use and transformation of precedents** (Poor) | I studied six precedents and wrote down what I took from each and where I went a different way. Each one now shapes something you can see in the app. |
| **Design position** (Fair) | I wrote a position ("New York's ground is made, not given") and rebuilt the project around it, starting Nov 2. |
| **Aesthetic intentionality** (Poor) | I dropped things I couldn't justify. The noise orb went (Oct 25), and Roosevelt Island became flat, as it really is, instead of a noise hill. What stayed has a reason: forest for 1609, the grid at its real 29° angle, real building heights, water rising over the made land. |
| **Conceptual development** (Fair) | The idea grew from one island to four centuries of the whole city, with Roosevelt Island at its centre. |
| **Research and methodology** (Fair) | I grounded the world in real data: NYC's coastline, 422,000 building footprints and street centerlines, census population and the NOAA tide gauge at the Battery. I also began documenting what failed and why, not only what worked (section 6). |
| **Self-critique** (Good, but more reflection) | I added a section to the README, "Being honest about the model", that lists what is real, what is estimated and what is made up. |
| **Supporting classmates** (left blank) | I paid closer attention to classmates' work in critiques. *Wildform* changed how my app introduces itself. |

The procedural techniques didn't go away. They finally had a job. Noise now
rebuilds the hills that were flattened, agents play the wildlife that retreats
as the city grows, the timeline drives the growth, and the island simulation
shows the city today.

## 5. What I learned, class by class

| Stage | What I built | What I learned |
| --- | --- | --- |
| Noise (Sep–Oct) | Perlin and cellular noise, octaves, redistribution, terraces, a grayscale noise view | A landscape is a stack of simple layers. Each parameter has one visible job, and a debug view that shows one layer at a time makes them understandable. |
| Voxels (Oct 7) | The same height field drawn as instanced cubes | The data and how it's drawn are separate. One height function can feed a smooth mesh, voxels and the minimap. |
| Simulation (Oct 13) | Hydraulic erosion: thousands of raindrops carrying sediment | A simulation can sit on top of procedural noise as *offsets*, so I can switch it off or redo it without losing the original. |
| Grammars (Oct 13) | L-system trees, four levels of detail, a scatter tool, seasons, ivy | A short set of rules can grow a convincing tree, and the same rules can be cut back to make cheaper versions. Performance is a design constraint, not an afterthought. |
| Shaders (Oct 21–25) | Gerstner-wave water, per-pixel grass | Some detail is cheaper to compute per pixel on the GPU than to model. |
| Scale (Oct 25–27) | Readable and true-to-scale modes, natural tree sizes | At real scale a city looks empty and its trees disappear. I had to choose what to exaggerate, and say so. |
| Real data (Oct 29 – Nov 11) | New York's real coastline, building footprints and streets, built up year by year | Procedural methods are strongest when they fill the gaps in real data: the hills that no longer exist, the buildings that were torn down. |
| Agents (Nov 2) | Birds as boids, deer and foxes as state machines, a habitat that shrinks as the city grows | Believable behaviour comes from small local rules and a few states, not from scripting each animal. |
| City simulation (Nov 11) | Roosevelt Island's people, cars, Tram, subway and bus on daily schedules | A city simulation is units, agents, paths and resources (after Stone Librande's SimCity diagrams), and it needs debug views to make any sense. |

## 6. What went wrong, and how I fixed it

A lot of my learning came from things that didn't work the first time.

| Problem | Why it happened | What I did |
| --- | --- | --- |
| Trees floated over open water at the coast | They were placed on the height formula, not on what was drawn | Snapped them to the ground and kept them on land (Oct 7) |
| The cone trees looked fake | A cone has no structure | Replaced them with L-system trees (Oct 13) |
| Trees flickered as the camera moved | A tree right at a level-of-detail boundary kept switching | Added a dead band (hysteresis) around each boundary, which I found with the LOD debug view |
| The noise orb didn't belong | It was a separate demo, not part of the world | Removed it (Oct 25). Not every experiment has to stay. |
| Trees, buildings and animals were all at different scales | I'd sized each one by eye | Put everything on one scale ruler, with Readable and True-to-scale modes |
| Roosevelt Island was a hill | The noise treated it like the rest of the land | Made it flat, as it really is (Nov 11) |
| The fox sank under the ground | Animals stood on the height *formula*, but the mesh only samples it on a grid, so between grid points the drawn ground was higher | Made animals stand on the drawn mesh itself (Dec 1) |
| People and cars moved unnaturally fast | The island's clock runs 3 simulated minutes per second | Added a Real-time mode |
| A tree grew inside a car | Trees were scattered before the street data had loaded | Re-check the trees whenever the streets arrive |
| People walked in the road and through each other | Everyone used the same line down the middle of the pavement | Gave each walk its own lane, and made people step aside (boids separation) |
| Editing mode, flood heights and camera flights had bugs | Features interacted in ways I hadn't tested | Fixed them together (Nov 11) and added debug layers to catch these sooner |
| My repository was a mess of class folders | Each class started as its own project | Merged their histories into one repo with a clear layout (Oct 7) |

The pattern I noticed: most bugs were two systems disagreeing about the same
thing, like where the ground is, or whether the streets exist yet. The fix was
usually to make both read from one shared source, which is the main idea in my
note [How the World Fits Together](<../Tutorials/How the World Fits Together.md>).

## 7. How I worked

- **Small steps I could see.** I committed, deployed and screenshotted every
  stage, so I could always compare against the last version that worked.
- **Debug layers before tuning.** I couldn't tune what I couldn't see, so most
  systems got a debug switch ([Debug Layers](DEBUG_LAYERS.md)).
- **Seeds for everything,** so I could reproduce any bug exactly.
- **Real references.** NYC Open Data, the NOAA tide gauge, census figures and
  published methods (Reynolds, Lindenmayer, Gerstner, Librande), all listed in
  [Tools and Procedural Techniques](TECHNIQUES.md).
- **An AI coding assistant** helped write much of the code and documentation
  under my direction. I decided what to build, researched the history, tested
  each change in the browser and reported what was wrong. See
  [Assets and AI Disclosure](DISCLOSURE.md).

## 8. Where I ended up

[New York City, Made Ground](https://procedural-world-design-app.web.app) is a
browser app that walks through four hundred years of New York, from Mannahatta
in 1609 to a possible 2100.

- The ground is real where data exists and procedural where it doesn't.
- The city grows year by year from real building and street data.
- Animals live on the wild land and retreat as it's paved.
- Roosevelt Island runs as a small city of commuters, children, hospital staff
  and visitors on the Tram, subway and bus.
- The sea rises over the made ground first.

It uses eighteen procedural techniques, each documented with its algorithm and
key parameters in [Tools and Procedural Techniques](TECHNIQUES.md).

**What I'd tell myself in September:** start with the question, not the
technique. Find out who has worked on the same problem before, and decide what
you want to say. Once I knew what my world was for, every technique I'd learned
had a place in it.

**What I'd do next:** add the historical shoreline from Welikia so the landfill
itself appears year by year, add wind as a real vector field across the map,
and use greedy meshing so the voxel view can show more of the city.

---

Back to the [README](../README.md)
