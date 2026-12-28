# Marmo: marble downhill

A 3D downhill mountain bike game in the browser. Ride down 3,450 worn stone steps, past waterfalls and old rainforest, to the lake at the bottom.

**Play it: https://marmo-downhill.pages.dev**

![A rider jumping down the stone staircase](share.jpg)

Everything is made in code with Three.js: the terrain, forest, animals, rider, bike and sound. There are no imported 3D models or audio files.

## Controls

| Key | Action |
| --- | --- |
| W / S or Up / Down | Pedal / brake |
| A / D or Left / Right | Steer and lean |
| Shift | Tuck for speed |
| Space | Hold and release to hop |
| R | Restart |
| C | Change camera |
| P | Pause |
| M | Sound on / off |

On a phone: hold to pedal, steer left or right of centre, and use two fingers to brake.

## Run it locally

There is no build step. Start a static server and open http://localhost:8741.

```bash
npm start
```

This uses Python 3. Any other static file server works too.

## Structure

```
index.html    Page, HUD and styles
share.jpg     Preview image for shared links
src/          Game code
vendor/       Three.js
film/         Tools that rendered the gameplay video
phys.html     Physics development page
plan.html     Route development page
```

### Main modules in `src/`

| Area | Files |
| --- | --- |
| Game loop and opening shot | `main.js`, `intro.js` |
| Route and terrain | `route.js`, `terrain.js`, `ground.js` |
| Riding and crashing | `physics.js`, `crash.js` |
| Rider and bike | `rider.js`, `bikemodel.js`, `sdf.js` |
| World | `world.js`, `peaks.js`, `shelter.js`, `dress.js` |
| Plants | `forest.js`, `veg.js`, `woods.js`, `vines.js` |
| Water, light and effects | `cascade.js`, `finale.js`, `beams.js`, `fx.js`, `gfx.js`, `tod.js`, `env.js` |
| Animals | `life.js` |
| Sound | `audio.js` |
| Streaming | `stream.js` |
| Development helpers | `dev.js`, `poptest.js`, `util.js` (shared maths) |

The rendered videos and raw film data are not in this repository because of their size.

## Licence notes

Three.js is under the MIT licence; see `vendor/THREE-LICENSE.txt`.
