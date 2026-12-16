# Debug Layers

How I kept track of what the simulations were doing. A procedural world is hard
to judge by eye: a tree that drops to a lower level of detail, a fox that has
given up a chase, or a queue at the Tram all look much the same as everything
else. So most systems have a switch that draws their hidden state on the map.

All of these are in the live app. Open the **Lab** tab in the right-hand panel;
each layer is under the tab named below.

| Layer | Where | What it shows | What it helped me catch |
| --- | --- | --- | --- |
| [Wireframe](#1-wireframe) | Any Lab tab · `W` key | The terrain mesh's triangles | Where the mesh is fine or coarse; seams |
| [Noise inset](#2-noise-inset) | Lab → 2D inset | The height noise in grayscale, before the coastline | Whether a slider changed the noise or the coastline and erosion |
| [Tree LOD view](#3-tree-lod-debug-view) | Lab → Props | Every tree tinted by its level of detail, with a ring at each switch distance | Trees flickering at the boundaries |
| [Animal states](#4-animal-states-vision-cones-and-tracks) | Lab → Wildlife | Each animal coloured by its state, the foxes' cones of vision, footprints | Animals stuck in a state, foxes that couldn't see |
| [Flows and roles](#5-island-life-flows-roles-and-queues) | Lab → People | Each person coloured by role, the trash in the AVAC tubes, the queue at every station | Too few people at rush hour, queues that never cleared |
| [Live counts](#6-live-counts) | Explore and Lab panels | Population, buildings, animals, people by activity, electricity | Numbers drifting away from the real data |
| [Time controls](#7-time-controls) | Lab → Simulation, Lab → People | Pause, speed, real time | Behaviour too fast to see |
| [Seed](#8-the-seed) | Lab → Terrain | One number that fixes all the randomness | Reproducing a bug exactly |

---

## 1. Wireframe

Press **W** anywhere, or tick **Wireframe (W)** at the bottom of any Lab tab.
The map is drawn as its triangles instead of solid.

![Wireframe over Roosevelt Island and the East River](images/debug/wireframe.jpg)

*Roosevelt Island with the buildings off. The grid is finer around the island
and coarser toward the edges of the city ([technique 4](TECHNIQUES.md#4-variable-density-mesh)).*

This is how I checked the variable-density mesh: that the detail was where the
camera spends its time, and that there were no seams where the fine grid meets
the coarse one.

## 2. Noise inset

The 2D inset in the bottom-left corner normally shows a top-down map. Switch it
to **Inset: noise** (Lab, under the 2D inset buttons) and it shows the noise
field that the height is built from, in grayscale: black is low, white is
high. The red line is the real shoreline.

![The noise inset](images/debug/noise-inset.jpg)

The inset shows the noise *after* shaping (redistribution and terraces) but
*before* the coastline and erosion are applied. That separates the steps. If
the inset changes when I move a slider, the slider changed the noise or its
shaping (frequency, octaves, persistence, the Perlin ↔ cellular blend,
redistribute, terraces). If only the 3D map changes, it was the coastline or
erosion.

## 3. Tree LOD debug view

Lab → Props → **Enable LOD**, then **Debug view**. Every tree is tinted by the
level it is drawn at, and a ring is drawn on the ground at each switch
distance:

| Level | Colour | Drawn when the camera is |
| --- | --- | --- |
| LOD0, the full tree | green | nearer than 45 units |
| LOD1 | yellow | 45–85 |
| LOD2 | orange | 85–125 |
| LOD3, the simplest | red | farther than 125 |

![Trees tinted by level of detail, with the switch rings](images/debug/lod.jpg)

*The forest in 1609. Near trees are yellow and orange, far ones red; the
orange line is a switch ring.*

The view showed that trees standing right on a ring flickered between two
levels as the camera moved slightly. That led to the **hysteresis** slider: a
dead band of ±8% around each ring, so a tree only switches once it is clearly
past it. The panel above the sliders also shows the average triangle count of
one tree, so I could see what each level saves.

## 4. Animal states, vision cones and tracks

Lab → Wildlife → **Show states** and **Tracks**.

- **Show states** tints every animal by what it is doing, and draws each fox's
  cone of vision on the ground:

  | State | Colour |
  | --- | --- |
  | graze, wander | green |
  | flock (birds) | blue |
  | alert (a deer that has noticed something) | pale yellow |
  | flee | yellow |
  | stalk (a fox creeping up) | pink |
  | hunt | red |
  | eat | purple |
  | drink | light blue |
  | rest | grey |
  | displaced (on paved land, heading for wild land) | orange |

- **Tracks** leaves footprints that fade, so you can see where an animal has
  been after it has gone.

![A fox in 1609 with its cone of vision drawn on the ground](images/debug/wildlife-states.jpg)

*Following a fox in 1609. The pink wedge is its cone of vision (130°, 14 units
long). A deer outside the cone can't be seen, however close it is.*

The cones were the most useful. Before them, I couldn't tell whether a fox
wasn't hunting because it wasn't hungry or because it couldn't see a deer. The
**Deer**, **Fox** and **Birds** buttons on the Explore tab also fly the camera
to an animal and follow it, with a caption saying what it is doing
("Following a fox: wandering").

## 5. Island life: flows, roles and queues

Lab → People → **Show flows** and **Colour by role**.

- **Colour by role** tints each person by who they are, with a legend:
  commuters blue, local workers teal, children yellow, retirees purple, Cornell
  Tech students red, hospital staff white, and so on.
- **Show flows** draws the AVAC trash tubes under Main Street with the trash
  moving through them, and labels each station with its queue ("Tram: 120
  waiting").

![Roosevelt Island at the morning rush, with role colours and station queues](images/debug/people-roles-flows.jpg)

*The morning rush. Commuters (blue) queue at the Tram, the subway and the
bus; the labels count who is waiting.*

The role colours checked the daily schedules: at the morning rush most of the
blue commuters should be heading for a station, and the yellow children for the
school. The queue labels showed whether the Tram, subway and bus timetables
could carry everyone. When a queue kept growing, the capacity or headway was
wrong.

## 6. Live counts

Several panels report numbers that update as the simulation runs:

- **History Timeline** (Explore): population, buildings, bridges open and
  kilometres of street for the current year, with the census curve. I checked
  these against the real figures for each year.
- **Wildlife** (Lab): how many birds, deer and foxes there are, against how
  many the remaining wild land can hold.
- **People** (Lab): who is on and off the island, how many are walking, in a
  building, in a park or queueing, how many cars and buses are on Main Street,
  and the island's electricity use through the day as a chart.

## 7. Time controls

- **Running / Paused** (Lab → Simulation) freezes every simulation, so I could
  orbit around one moment.
- **Minutes / s** (Lab → People) sets how fast the island's clock runs: at the
  default of 3, a whole day takes 8 minutes.
- **Real time** runs the island at its true pace, so people walk and cars drive
  at their real speeds. This is how I found that the people and cars were moving
  unnaturally fast at the default speed.

## 8. The seed

Nothing in the world uses `Math.random()`. Everything is drawn from a seeded
generator ([technique 1](TECHNIQUES.md#1-seeded-randomness)), so the same seed
always gives the same terrain, forest and animals. That made bugs
reproducible: if a tree grew in the wrong place on seed 1, it was in the same
place every time I reloaded, until it was fixed.

---

Back to the [README](../README.md) · See also: [Learning Journey](LEARNING_JOURNEY.md)
