# Assets and AI Disclosure

What in this project was downloaded or made by someone else, and how AI was
used. The procedural techniques themselves are described in
[Tools and Procedural Techniques](TECHNIQUES.md).

## Downloaded assets

### 3D models

The only imported models. Everything else, including the terrain, trees,
buildings, bridges, the Statue of Liberty and the birds, is generated in code.

| Models | Author | Licence | Source |
| --- | --- | --- | --- |
| Deer, Stag, Fox | Quaternius | CC0 | [Poly Pizza](https://poly.pizza/u/Quaternius) |
| Man, Man in Suit, Woman, Woman in Dress | Quaternius | CC0 | [Poly Pizza](https://poly.pizza/u/Quaternius) |
| Car, Sedan, SUV, Pickup Truck | Quaternius | CC0 | [Poly Pizza](https://poly.pizza/u/Quaternius) |
| [Bus](https://poly.pizza/m/4CPpvEmrMoF), [Van](https://poly.pizza/m/aT_24cDaW1a) | Poly by Google | CC-BY 3.0 | [Poly Pizza](https://poly.pizza/u/Poly%20by%20Google) |

The models came rigged and animated by their authors. What this project adds is
baking their animations into textures so hundreds can be drawn at once, and the
behaviour that drives them.

### Data

| Data | Source |
| --- | --- |
| Shoreline | NYC Department of City Planning, *Borough Boundaries (Clipped to Shoreline)* |
| Building footprints | [NYC Open Data, *Building Footprints*](https://data.cityofnewyork.us/d/5zhs-2jue) |
| Streets | [NYC Open Data, *Centerline*](https://data.cityofnewyork.us/d/inkn-q76z) |
| Sea level | [NOAA tide gauge at the Battery](https://tidesandcurrents.noaa.gov/sltrends/msltrendstable.htm) |
| Population | NYC Planning historical population, and the 2020 census |

### Libraries

three.js, React, @react-three/fiber, @react-three/drei and Vite, all open
source. The full list, with versions, is in
[Tools and Procedural Techniques](TECHNIQUES.md#software-and-libraries).

### The review video

These were used only in the review video, not in the app:

- **Music:** "Dreamer" by Kevin MacLeod
  ([incompetech.com](https://incompetech.com)), licensed under
  [Creative Commons: By Attribution 3.0](http://creativecommons.org/licenses/by/3.0/).
- **Narration:** my script, read by a macOS text-to-speech voice.
- **Fonts:** New York and Avenir Next, which ship with macOS.

There are no texture images, stock photos or AI-generated images anywhere in
the project. Every screenshot in this repository was captured from the app.

## Use of AI

An AI coding assistant was used throughout the project, working under my
direction. It filled in the gaps in the following ways:

- **Code.** It wrote much of the app's code from my descriptions of what I
  wanted, and fixed bugs that I found and described.
- **Documentation.** It drafted much of the documentation in this repository,
  including this page, from the code and my notes, and I reviewed it.
- **Data and video tools.** It wrote the scripts that download and pack the NYC
  data, and the scripts that recorded and assembled the review video.

**What was mine:** the project's idea and its argument about New York's made
ground; choosing which techniques to use and where; the historical research
and references; the look of the world; testing every change in the browser
and reporting what was wrong (the fox sinking into the ground, the tree inside
the car, people walking in the road); and the narration script.

---

Back to the [README](../README.md)
