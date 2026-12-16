import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { MOUSE } from 'three'
import { Map } from './map/Map'
import { VoxelMap } from './map/VoxelMap'
import { Minimap, type InsetMode } from './map/Minimap'
import { ScatterMaskBrush } from './map/trees/ScatterMaskBrush'
import { TreePanel } from './map/trees/TreePanel'
import { WATER_DEFAULTS, type WaterSettings } from './map/water/settings'
import { WaterPanel } from './map/water/WaterPanel'
import { GRASS_DEFAULTS, type GrassSettings } from './map/grass/settings'
import { GrassPanel } from './map/grass/GrassPanel'
import { WILDLIFE_DEFAULTS, type WildlifeSettings } from './map/wildlife/settings'
import { WildlifePanel } from './map/wildlife/WildlifePanel'
import type { WildlifeStats } from './map/wildlife/sim'
import { ISLAND_LIFE_DEFAULTS, type IslandLifeSettings } from './map/islandlife/settings'
import { IslandLifePanel } from './map/islandlife/IslandLifePanel'
import { clockText, jumpTo, MOMENTS } from './map/islandlife/clock'
import { TOWN_OPENS } from './map/islandlife/places'
import type { IslandLifeStats } from './map/islandlife/sim'
import { useTreeControls } from './map/trees/useTreeControls'
import { TERRAIN_DEFAULTS, erodeTerrain, type TerrainParams } from './map/noise'
import {
  EXAGGERATION,
  ISLAND_LENGTH_UNITS,
  METERS_PER_UNIT,
  applyScale,
  cameraAt,
  framingDistance,
  type ScaleMode,
} from './map/scale'
import { TerraformBrush } from './map/TerraformBrush'
import type { BrushTool, TerrainEdits } from './map/terraform'
import {
  BATTERY,
  TIMELINE_MIN,
  TIMELINE_MAX,
  TIMELINE_DEFAULT,
  TIMELINE_YEARS_PER_SECOND,
  cityNameForYear,
  cityReachForYear,
  islandNameForYear,
  latestEvent,
  seaLevelForYear,
  streetGridForYear,
} from './map/timeline'
import { CityStats } from './map/city/CityStats'
import { Tour } from './tour/Tour'
import { StoryCard } from './story/StoryCard'
import { CHAPTERS, HOLD_SECONDS, chapterAfter, chapterAt, type Chapter } from './story/chapters'
import { StoryMarker } from './story/StoryMarker'
import { CameraFlight, type Flight } from './map/CameraFlight'
import { height } from './map/noise'
import { at } from './map/world/project'
import { FollowCam } from './map/wildlife/FollowCam'
import type { Species } from './map/wildlife/sim'
import { STOPS, type Place, type TourActions } from './tour/stops'
import {
  Weather,
  WEATHER_PRESETS,
  type WeatherParams,
  type WeatherKind,
} from './weather/Weather'
import type { Precip } from './weather/presets'
import './App.css'
import { ReleaseTag } from './ReleaseTag'

type SceneMode = 'map' | 'voxel'

/**
 * Explore shows only the history: the Year, Play, the fly-to buttons and the
 * weather. The Lab is the same app with every slider showing.
 */
type UiMode = 'explore' | 'lab'

// remembered per browser; storage can be missing or blocked, so every access is guarded
const UI_MODE_KEY = 'pw.uiMode'
const TOUR_SEEN_KEY = 'pw.tourSeen'
const readStore = (key: string) => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
const writeStore = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // not remembered; nothing else depends on it
  }
}

/** The fly-to targets: where the camera looks, and from how far. */
const PLACES: Record<Place, { x: number; z: number; distance: number }> = {
  island: { x: 0, z: 0, distance: 110 },
  battery: { x: BATTERY.x + 6, z: BATTERY.z - 6, distance: 160 },
  midtown: { x: -86, z: 26, distance: 220 },
}

type Vec3 = [number, number, number]

// how many strokes Undo can step back through
const UNDO_LIMIT = 30

// Default orbit mapping, and the one used while sculpting: the left button
// belongs to the brush, so rotate moves to the right button. Wheel zoom is
// unchanged. (-1 is OrbitControls' "no action" for a button.)
const ORBIT_BUTTONS = {
  LEFT: MOUSE.ROTATE,
  MIDDLE: MOUSE.DOLLY,
  RIGHT: MOUSE.PAN,
}
const SCULPT_BUTTONS = {
  LEFT: -1 as MOUSE,
  MIDDLE: MOUSE.DOLLY,
  RIGHT: MOUSE.ROTATE,
}

const BRUSH_TOOLS: { tool: BrushTool; label: string; hint: string }[] = [
  { tool: 'raise', label: 'Raise', hint: 'Push the land up under the brush. Drag in the river to build new land.' },
  { tool: 'lower', label: 'Lower', hint: 'Dig the land down under the brush. Dig below sea level to cut channels and bays.' },
  { tool: 'flatten', label: 'Flatten', hint: 'Level everything under the brush to the height where you started the stroke. Good for plateaus, roads, and building pads.' },
]

// Map and Voxel share one camera, aimed at Roosevelt Island: from the
// south-east, pulled back just far enough for the island's whole 96-unit
// (3.2 km) length to fit the 50° view, plus 8% margin — the framing rule in
// scale.ts. Works out to ~111 units (3.7 km). You can zoom in to about 20 m, or out
// to ~37 km to see all of Manhattan and its neighbours (the map is ~21 × 26 km).
const CAMERA = {
  position: cameraAt([46, 44, 92], framingDistance(ISLAND_LENGTH_UNITS, 50) * 1.08),
  target: [0, 2, 0] as Vec3,
  minDistance: 0.6, // about 20 m: close enough to watch a deer graze or a bird fly
  maxDistance: 1100,
  far: 4000, // the default far plane (1,000) would cut the city off when zoomed out
}

const WEATHER_KINDS: WeatherKind[] = [
  'clear',
  'cloudy',
  'rain',
  'snow',
  'storm',
  'fog',
]

const WEATHER_KIND_HINTS: Record<WeatherKind, string> = {
  clear: 'Mostly clear sky, no precipitation.',
  cloudy: 'Heavier overcast, still dry.',
  rain: 'Overcast, foggy, windy, and raining.',
  snow: 'Overcast and snowing, with a gentler wind.',
  storm: 'Maximum cloud cover, fog, wind, and rain.',
  fog: 'Dense fog, dim sun, no precipitation.',
}

function App() {
  const [scene, setScene] = useState<SceneMode>('map')
  const [showMinimap, setShowMinimap] = useState(true)
  const [showCity, setShowCity] = useState(true)
  const [insetMode, setInsetMode] = useState<InsetMode>('terrain')
  const [terrainState, setTerrain] = useState<TerrainParams>(TERRAIN_DEFAULTS)
  // Readable (enlarged so everything stays visible) or true to scale — see map/scale.ts
  const [scaleMode, setScaleMode] = useState<ScaleMode>('readable')
  // erosion is simulated, not a formula, so it's computed here and handed down
  // as a grid. It depends on the procedural params only — not sea level, edits
  // or resolution — so the climate timeline and sculpting don't re-run it.
  const erosionGrid = useMemo(
    () => erodeTerrain(terrainState),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      terrainState.erosion,
      terrainState.seed,
      terrainState.amplitude,
      terrainState.frequency,
      terrainState.octaves,
      terrainState.persistence,
      terrainState.ridged,
      terrainState.noiseBlend,
      terrainState.redistribution,
      terrainState.terraces,
      terrainState.islandWidth,
      terrainState.offsetX,
      terrainState.offsetZ,
    ],
  )
  const terrain = useMemo(
    () => ({ ...terrainState, erosionGrid }),
    [terrainState, erosionGrid],
  )
  // What the scene draws: the sliders' values, scaled down to real proportions
  // when the True-to-scale switch is on (identical at the readable scale).
  const terrainView = useMemo(
    () => applyScale(terrain, scaleMode),
    [terrain, scaleMode],
  )
  const [weather, setWeather] = useState<WeatherParams>(WEATHER_PRESETS.clear)
  const [kind, setKind] = useState<WeatherKind | 'custom'>('clear')
  const [running, setRunning] = useState(true)
  const [water, setWater] = useState<WaterSettings>(WATER_DEFAULTS)
  const [grass, setGrass] = useState<GrassSettings>(GRASS_DEFAULTS)
  const [wireframe, setWireframe] = useState(false)
  const [wildlife, setWildlife] = useState<WildlifeSettings>(WILDLIFE_DEFAULTS)
  const [wildlifeReset, setWildlifeReset] = useState(0)
  const [wildlifeStats, setWildlifeStats] = useState<WildlifeStats | null>(null)
  const wildlifeView = useMemo(
    () => ({ settings: wildlife, resetKey: wildlifeReset, onStats: setWildlifeStats }),
    [wildlife, wildlifeReset],
  )
  const [islandLife, setIslandLife] = useState<IslandLifeSettings>(ISLAND_LIFE_DEFAULTS)
  const [islandLifeStats, setIslandLifeStats] = useState<IslandLifeStats | null>(null)
  const islandLifeView = useMemo(() => ({ settings: islandLife, onStats: setIslandLifeStats }), [islandLife])
  const [mapTab, setMapTab] = useState<
    'terrain' | 'sculpt' | 'weather' | 'props' | 'wildlife' | 'people'
  >('terrain')
  const [brushTool, setBrushTool] = useState<BrushTool>('raise')
  const [brushRadius, setBrushRadius] = useState(6)
  const [brushStrength, setBrushStrength] = useState(3)
  const [editHistory, setEditHistory] = useState<(TerrainEdits | null)[]>([])
  // everything about the trees: placement, shapes, LOD, look, season, ivy
  const trees = useTreeControls(scaleMode)
  const { forest, onPlaced, onLodStats, scatter, mask, setMask, maskTool, maskRadius } = trees
  const [timelineYear, setTimelineYear] = useState(TIMELINE_DEFAULT)
  const [timelinePlaying, setTimelinePlaying] = useState(false)
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const [uiMode, setUiModeState] = useState<UiMode>(() =>
    readStore(UI_MODE_KEY) === 'lab' ? 'lab' : 'explore',
  )
  const setUiMode = (m: UiMode) => {
    setUiModeState(m)
    writeStore(UI_MODE_KEY, m)
    if (m === 'explore') setScene('map') // Explore has no Voxel switch, so don't leave it on
  }
  const lab = uiMode === 'lab'
  // the guided tour opens by itself on a first visit
  const [tourOpen, setTourOpen] = useState(() => readStore(TOUR_SEEN_KEY) === null)
  const [tourStep, setTourStep] = useState(0)
  const [tourDone, setTourDone] = useState(0)
  const [place, setPlace] = useState<Place | null>(null)
  // the story card, and whether Play stops on each chapter so it can be read
  const [storyOpen, setStoryOpen] = useState(true)
  const [storyPause, setStoryPause] = useState(true)
  // the camera flies to each chapter's place as the story reaches it
  const [storyCamera, setStoryCamera] = useState(true)
  const [flight, setFlight] = useState<Flight | null>(null)
  const [holding, setHolding] = useState(false)
  // the follow camera: which kind of animal it's on, and what that animal is doing
  const [follow, setFollow] = useState<Species | null>(null)
  const [followStatus, setFollowStatus] = useState<string | null>(null)

  // fly the camera to a place, keeping the way it is looking
  const flyTo = (to: Place) => {
    const c = controlsRef.current
    if (!c) return
    const { x, z, distance } = PLACES[to]
    setFlight({ x, y: 2, z, distance })
    setPlace(to)
    setFollow(null)
  }

  // the brush is live exactly while the Sculpt tab is open
  // (off at true scale: brush strokes are stored at the readable scale)
  const sculpting = lab && mapTab === 'sculpt' && scaleMode === 'readable'
  // likewise for painting the planting mask, on the Props tab
  const painting = lab && mapTab === 'props' && maskTool !== 'off'
  const headerTitle = cityNameForYear(timelineYear) + (scene === 'voxel' ? ' — Voxel' : '')

  // the timeline's year decides how far the city has grown and whether the
  // 1811 street grid exists; the Grass panel's own sliders stay as they are
  const cityReach = cityReachForYear(timelineYear)
  const streetGrid = streetGridForYear(timelineYear)
  const grassView = useMemo(
    () => ({ ...grass, cityReach, streetGrid }),
    [grass, cityReach, streetGrid],
  )
  const islandName = islandNameForYear(timelineYear)
  const event = latestEvent(timelineYear)

  // Subtitle lists only what's actually present right now, not a fixed blurb.
  // terrain is always on (no toggle removes it); the rest track a real state:
  // biomes read from the colored surface, so wireframe hides them; trees and
  // weather (rain/snow) have their own on/off switches.
  const envItems = [
    { label: 'terrain', active: true },
    { label: 'biomes', active: !wireframe },
    { label: 'trees', active: forest.show },
    { label: 'weather', active: weather.precip !== 'none' },
  ]
    .filter((i) => i.active)
    .map((i) => i.label)

  // gates the ground's snow-accumulation animation — see Terrain.tsx
  const isSnowing = weather.precip === 'snow'

  const headerSubtitle =
    envItems.length <= 1
      ? envItems.join('')
      : `${envItems.slice(0, -1).join(', ')} & ${envItems[envItems.length - 1]}`

  // keyboard shortcut: "W" toggles wireframe (ignored while typing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key.toLowerCase() === 'w') setWireframe((w) => !w)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const setT = <K extends keyof TerrainParams>(k: K, v: TerrainParams[K]) =>
    setTerrain((t) => ({ ...t, [k]: v }))

  // the Year slider is a meta-control: it just drives the existing
  // Sea Level param through a stylized curve, rather than being a separate
  // terrain parameter of its own. Scrubbing manually stops any Play run.
  const yearRef = useRef(TIMELINE_DEFAULT)
  const setYear = (year: number) => {
    const clamped = Math.min(Math.max(year, TIMELINE_MIN), TIMELINE_MAX)
    yearRef.current = clamped
    setTimelineYear(clamped)
    setT('seaLevel', seaLevelForYear(clamped))
  }
  const storyPauseRef = useRef(storyPause)
  storyPauseRef.current = storyPause && storyOpen

  // Play: advance the year at a fixed real-time rate until 2100, then stop.
  // With the story on, it stops on each chapter's year for a few seconds first.
  useEffect(() => {
    if (!timelinePlaying) return
    let raf = 0
    let last = performance.now()
    let holdUntil = 0
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      if (now >= holdUntil) {
        if (holdUntil) {
          holdUntil = 0
          setHolding(false)
        }
        const y = yearRef.current
        let next = y + dt * TIMELINE_YEARS_PER_SECOND
        const chapter = storyPauseRef.current ? chapterAfter(y) : null
        if (chapter && next >= chapter.year) {
          next = chapter.year
          holdUntil = now + HOLD_SECONDS * 1000
          setHolding(true)
        }
        if (next >= TIMELINE_MAX) {
          setYear(TIMELINE_MAX)
          setTimelinePlaying(false)
          return
        }
        setYear(next)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      setHolding(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timelinePlaying])

  // the story card's buttons
  const jumpToChapter = (c: Chapter) => {
    setTimelinePlaying(false)
    setYear(c.year)
  }
  const showChapter = (c: Chapter) => {
    const [x, z] = at(...c.where.at)
    const y = Math.max(height(x, z, terrainView), terrainView.seaLevel)
    setFlight({ x, y, z, distance: c.where.view })
    setFollow(null)
  }
  // as the story reaches a new chapter, fly there (unless you're following an animal)
  const chapter = chapterAt(timelineYear)
  useEffect(() => {
    if (storyOpen && storyCamera && !follow) showChapter(CHAPTERS[chapter])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter, storyOpen, storyCamera])

  // the tour's stops tick off in order, each as soon as its condition holds
  useEffect(() => {
    if (!tourOpen || tourDone >= STOPS.length) return
    if (STOPS[tourDone].done({ year: timelineYear, place, playing: timelinePlaying })) {
      setTourDone(tourDone + 1)
    }
  }, [tourOpen, tourDone, timelineYear, place, timelinePlaying])

  const tourActions: TourActions = {
    setYear,
    play: () => {
      if (timelineYear >= TIMELINE_MAX) setYear(TIMELINE_MIN)
      setTimelinePlaying(true)
    },
    stop: () => setTimelinePlaying(false),
    fly: flyTo,
  }
  const openTour = () => {
    setTourStep(Math.min(tourDone, STOPS.length - 1))
    setTourOpen(true)
  }
  const closeTour = () => {
    setTourOpen(false)
    writeStore(TOUR_SEEN_KEY, '1')
  }

  // terraform edits: snapshot before each stroke so Undo can step back
  const pushHistory = () =>
    setEditHistory((h) => [...h, terrain.edits].slice(-UNDO_LIMIT))
  const setEdits = (edits: TerrainEdits | null) => setT('edits', edits)
  const undoEdit = () => {
    if (editHistory.length === 0) return
    setEdits(editHistory[editHistory.length - 1])
    setEditHistory((h) => h.slice(0, -1))
  }
  const maskBrushProps = {
    enabled: painting,
    erase: maskTool === 'erase',
    radius: maskRadius,
    mask,
    params: terrainView,
    // shown while painting, and while the mask is limiting where trees grow
    showOverlay: painting || (lab && scatter.maskEnabled && mapTab === 'props'),
    onChange: setMask,
  }
  const brushProps = {
    enabled: sculpting,
    tool: brushTool,
    radius: brushRadius,
    strength: brushStrength,
    params: terrain,
    onStrokeStart: pushHistory,
    onChange: setEdits,
  }

  const setW = <K extends keyof WeatherParams>(k: K, v: WeatherParams[K]) => {
    setWeather((w) => ({ ...w, [k]: v }))
    setKind('custom')
  }

  const applyPreset = (k: WeatherKind) => {
    setWeather(WEATHER_PRESETS[k])
    setKind(k)
  }

  return (
    <div className="app">
      <div className="canvas-wrap">
        <Canvas shadows>
          <PerspectiveCamera
            key={`p-${scene}`}
            makeDefault
            position={CAMERA.position}
            far={CAMERA.far}
            fov={50}
          />

          {scene === 'map' ? (
            <>
              <Weather params={weather} running={running} />
              <TerraformBrush {...brushProps}>
                <ScatterMaskBrush {...maskBrushProps}>
                <Map
                  params={terrainView}
                  forest={forest}
                  water={water}
                  grass={grassView}
                  weather={weather}
                  main
                  year={showCity ? timelineYear : undefined}
                  wildlife={wildlifeView}
                  islandLife={islandLifeView}
                  onPlaced={onPlaced}
                  onLodStats={onLodStats}
                  wireframe={wireframe}
                  snowing={isSnowing}
                  snowIntensity={weather.precipIntensity}
                  running={running}
                />
                </ScatterMaskBrush>
              </TerraformBrush>
            </>
          ) : (
            <>
              <Weather params={weather} running={running} />
              <TerraformBrush {...brushProps}>
                <ScatterMaskBrush {...maskBrushProps}>
                <VoxelMap
                  params={terrainView}
                  forest={forest}
                  water={water}
                  grass={grassView}
                  weather={weather}
                  running={running}
                  onPlaced={onPlaced}
                  onLodStats={onLodStats}
                  wireframe={wireframe}
                />
                </ScatterMaskBrush>
              </TerraformBrush>
            </>
          )}

          <OrbitControls
            key={scene}
            ref={controlsRef}
            enableDamping
            mouseButtons={sculpting || painting ? SCULPT_BUTTONS : ORBIT_BUTTONS}
            target={CAMERA.target}
            minDistance={CAMERA.minDistance}
            maxDistance={CAMERA.maxDistance}
            maxPolarAngle={Math.PI / 2.05} // keep the camera above the ground
          />
          <CameraFlight controls={controlsRef} flight={flight} />
          {scene === 'map' && (
            <FollowCam controls={controlsRef} species={follow} onStatus={setFollowStatus} />
          )}
          {scene === 'map' && storyOpen && (
            <StoryMarker where={CHAPTERS[chapter].where} params={terrainView} />
          )}
        </Canvas>
      </div>

      {showMinimap && (
        <Minimap
          params={terrainView}
          mode={insetMode}
          forest={forest}
          water={water}
          grass={grassView}
          weather={weather}
          wireframe={wireframe}
          snowing={isSnowing}
          snowIntensity={weather.precipIntensity}
          running={running}
        />
      )}

      <div className="ui-overlay">
        <header className="site-header">
          <h1 className="site-title">{headerTitle}</h1>
          <p className="site-subtitle">{headerSubtitle}</p>
        </header>

        {storyOpen && (
          <StoryCard
            year={timelineYear}
            holding={holding}
            onJump={jumpToChapter}
            onShow={showChapter}
            onClose={() => setStoryOpen(false)}
          />
        )}

        {tourOpen && (
          <Tour
            step={tourStep}
            doneCount={tourDone}
            actions={tourActions}
            onStep={setTourStep}
            onClose={closeTour}
            onOpenLab={() => {
              closeTour()
              setUiMode('lab')
            }}
          />
        )}

        <div className="panel">
          <div className="segmented" title="Explore shows the history. The Lab is the same app with every slider: terrain, sculpting, trees, animals.">
            <button className={!lab ? 'active' : ''} onClick={() => setUiMode('explore')}>
              Explore
            </button>
            <button className={lab ? 'active' : ''} onClick={() => setUiMode('lab')}>
              Lab
            </button>
          </div>
          <div className="panel-actions">
            <button
              onClick={() => (tourOpen ? closeTour() : openTour())}
              title="A guided run through the city's history, from 1609 to 2100, in five stops."
            >
              {tourOpen ? 'Hide the tour' : 'Take the tour'}
            </button>
          </div>

          {lab && (
            <>
          <div className="panel-title">Scene</div>
          <div className="segmented">
            <button
              className={scene === 'map' ? 'active' : ''}
              onClick={() => setScene('map')}
              title="The procedural Roosevelt Island terrain — noise, biomes, trees, weather."
            >
              Map
            </button>
            <button
              className={scene === 'voxel' ? 'active' : ''}
              onClick={() => setScene('voxel')}
              title="The same terrain and controls, rendered as blocky voxel cubes instead of a smooth mesh."
            >
              Voxel
            </button>
          </div>

          <div className="panel-title">Simulation</div>
          <div className="segmented">
            <button
              className={running ? 'active' : ''}
              onClick={() => setRunning(true)}
              title="Resume time-based motion: rain/snow falling, cloud drift, waves, wind sheen on the grass."
            >
              ▶ Running
            </button>
            <button
              className={!running ? 'active' : ''}
              onClick={() => setRunning(false)}
              title="Freeze rain/snow, cloud drift, waves and wind sheen in place. Terrain sliders still work."
            >
              ⏸ Paused
            </button>
          </div>
          <p className="hint-text">
            Pauses rain/snow, cloud drift and waves. Terrain, seed and biomes
            still respond live — the noise stack keeps driving the height field.
          </p>
            </>
          )}

          <>
            <div className="panel-title">History Timeline</div>

            <label
              className="row"
              title="1609 to 2100. Sets the sea level, how far the city and its streets have grown from the Battery, and the names of the city and the island. Dragging stops Play."
            >
              <span>Year</span>
              <input
                type="range"
                min={TIMELINE_MIN}
                max={TIMELINE_MAX}
                step={1}
                value={Math.round(timelineYear)}
                onChange={(e) => {
                  setTimelinePlaying(false)
                  setYear(Number(e.target.value))
                }}
              />
              <em>{Math.round(timelineYear)}</em>
            </label>

            <div className="segmented">
              <button
                className={timelinePlaying ? 'active' : ''}
                onClick={() => {
                  if (timelineYear >= TIMELINE_MAX) setYear(TIMELINE_MIN)
                  setTimelinePlaying(true)
                }}
                title="Animate forward from the current year to 2100 (from 1609 if you're already at 2100)."
              >
                ▶ Play
              </button>
              <button
                className={!timelinePlaying ? 'active' : ''}
                onClick={() => setTimelinePlaying(false)}
                title="Stop at the current year."
              >
                ⏸ Stop
              </button>
            </div>

            <div className="panel-actions">
              <button
                onClick={() => {
                  setTimelinePlaying(false)
                  setYear(TIMELINE_DEFAULT)
                }}
                title="Jump back to today and stop."
              >
                Reset to today
              </button>
            </div>

            <div className="segmented">
              <button
                className={storyOpen ? 'active' : ''}
                onClick={() => setStoryOpen(true)}
                title="Tell the story of New York at the bottom of the screen, a chapter for each turning point, as the years pass."
              >
                Story on
              </button>
              <button
                className={!storyOpen ? 'active' : ''}
                onClick={() => setStoryOpen(false)}
                title="Hide the story."
              >
                Story off
              </button>
            </div>
            <label
              className="row"
              title={`While playing, stop on each chapter for ${HOLD_SECONDS} seconds so it can be read.`}
            >
              <span>Pause at each chapter</span>
              <input
                type="checkbox"
                checked={storyPause}
                disabled={!storyOpen}
                onChange={(e) => setStoryPause(e.target.checked)}
              />
            </label>
            <label
              className="row"
              title="Fly the camera to each chapter's place as the story reaches it, and mark it on the map."
            >
              <span>Camera follows the story</span>
              <input
                type="checkbox"
                checked={storyCamera}
                disabled={!storyOpen}
                onChange={(e) => setStoryCamera(e.target.checked)}
              />
            </label>

            <div className="segmented">
              <button
                className={showCity ? 'active' : ''}
                onClick={() => setShowCity(true)}
                title="Draw the city's streets and buildings as they were in the chosen year. They are laid and raised as the years pass."
              >
                Buildings on
              </button>
              <button
                className={!showCity ? 'active' : ''}
                onClick={() => setShowCity(false)}
                title="Hide the streets and buildings."
              >
                Buildings off
              </button>
            </div>

            <CityStats year={timelineYear} />

            <div className="segmented">
              <button
                onClick={() => flyTo('island')}
                title="Fly to Roosevelt Island."
              >
                Island
              </button>
              <button
                onClick={() => flyTo('battery')}
                title="Fly to the Battery, the southern tip of Manhattan, where the city began."
              >
                Battery
              </button>
              <button
                onClick={() => flyTo('midtown')}
                title="Fly to Midtown Manhattan."
              >
                Midtown
              </button>
            </div>

            <div className="panel-title">Watch the wildlife</div>
            <div className="segmented" title="Fly down to an animal and follow it. Orbit and zoom around it as it moves.">
              {(['deer', 'fox', 'bird'] as const).map((sp) => (
                <button
                  key={sp}
                  className={follow === sp ? 'active' : ''}
                  onClick={() => {
                    setFlight(null)
                    setFollow(follow === sp ? null : sp)
                  }}
                >
                  {sp === 'deer' ? 'Deer' : sp === 'fox' ? 'Fox' : 'Birds'}
                </button>
              ))}
            </div>
            <p className="hint-text">
              {followStatus ??
                'Pick an animal to fly down and follow it, or zoom in anywhere on wild land. There are more in the early years, before the city paves their land.'}
            </p>

            <div className="panel-title">Island life</div>
            {timelineYear >= TOWN_OPENS && islandLife.show ? (
              <>
                <div className="preset-grid">
                  {MOMENTS.map((mo) => (
                    <button
                      key={mo.label}
                      onClick={() => {
                        jumpTo(mo.minute)
                        flyTo('island')
                      }}
                      title={mo.title}
                    >
                      {mo.label}
                    </button>
                  ))}
                </div>
                <p className="hint-text">
                  {islandLifeStats
                    ? `${clockText(islandLifeStats.minute)} on Roosevelt Island: ${islandLifeStats.onIsland.toLocaleString('en-US')} people there, ${islandLifeStats.doing.walk.toLocaleString('en-US')} walking, ${islandLifeStats.doing.queue.toLocaleString('en-US')} waiting for a ride. `
                    : ''}
                  The island's people keep a daily routine: commuting by Tram, subway and bus, school, shifts at the hospitals
                  and walks in the parks. Buses and cars come over the bridge onto Main Street. Their trash goes by tube to the
                  plant at the north end. See the People tab in Lab.
                </p>
              </>
            ) : (
              <p className="hint-text">
                {islandLife.show
                  ? `The island's town opens in ${TOWN_OPENS}, with its first apartment towers and the Tramway. Move the timeline to ${TOWN_OPENS} or later to see its people.`
                  : 'People are turned off in the People tab (Lab).'}
              </p>
            )}

            <p className="hint-text">
              <strong>{islandName}</strong>
              <br />
              {event.year}: {event.text}
            </p>

            <p className="hint-text">
              Sea level up to today follows the Battery tide gauge (measured
              since 1856, held flat before). After today it is a stylized
              curve, not a forecast. The city's spread is an estimate. Population is
              the census (before 1790, estimates; after 2020, stylized). The
              buildings standing today are real (NYC Building Footprints), and so
              are the streets (NYC Centerline); when each street was laid is an
              estimate, and the buildings before today's are procedural. Sources are in
              the History and Design Position note.
            </p>
          </>

          {!lab && (
            <>
              <div className="panel-title">Weather</div>
              <div className="preset-grid">
                {WEATHER_KINDS.map((k) => (
                  <button
                    key={k}
                    className={kind === k ? 'active' : ''}
                    onClick={() => applyPreset(k)}
                    title={WEATHER_KIND_HINTS[k]}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <p className="hint-text">
                The <strong>Lab</strong> (top of this panel) has every slider: the
                terrain's noise, the sculpt brush, the trees and the animals.
              </p>
            </>
          )}

          {lab && (
          <>

          <>
            <div className="panel-title">View</div>
            <div className="segmented">
              <button
                className={showMinimap ? 'active' : ''}
                onClick={() => setShowMinimap(true)}
                title="Show a fixed top-down inset of the whole city in the bottom-left corner."
              >
                2D inset on
              </button>
              <button
                className={!showMinimap ? 'active' : ''}
                onClick={() => setShowMinimap(false)}
                title="Hide the corner inset. The main view stays a free-orbiting 3D camera either way."
              >
                2D inset off
              </button>
            </div>
            <div className="segmented">
              <button
                className={insetMode === 'terrain' ? 'active' : ''}
                disabled={!showMinimap}
                onClick={() => setInsetMode('terrain')}
                title="The inset shows the rendered city from above — biomes and water (trees are too small to see at that size)."
              >
                Inset: terrain
              </button>
              <button
                className={insetMode === 'noise' ? 'active' : ''}
                disabled={!showMinimap}
                onClick={() => setInsetMode('noise')}
                title="The inset shows the raw noise field as grayscale (black = low, white = high), after shaping but before the coastline is applied. The red line is the real shoreline."
              >
                Inset: noise
              </button>
            </div>

            <div className="segmented" title="Readable enlarges hills, trees and the island's width so they stay visible from far away. True to scale draws everything at its real size.">
              {(['readable', 'true'] as const).map((sm) => (
                <button
                  key={sm}
                  className={scaleMode === sm ? 'active' : ''}
                  onClick={() => setScaleMode(sm)}
                >
                  {sm === 'readable' ? 'Readable scale' : 'True to scale'}
                </button>
              ))}
            </div>
            <p className="hint-text">
              1 unit = {METERS_PER_UNIT.toFixed(1)} m.{' '}
              {scaleMode === 'readable'
                ? `Hills ×${EXAGGERATION.readable.vertical}, trees ×${EXAGGERATION.readable.objects}, island width ×${EXAGGERATION.readable.islandWidth} so they read from the air.`
                : 'Everything at real size: ~9 m of relief, ~25 m trees, a 240 m-wide island.'}
            </p>
          </>

          <>
            <div className="segmented segmented--tabs">
              <button
                className={mapTab === 'terrain' ? 'active' : ''}
                onClick={() => setMapTab('terrain')}
                title="Noise stack, island outline, and mesh resolution — the shape of the land."
              >
                Terrain
              </button>
              <button
                className={mapTab === 'sculpt' ? 'active' : ''}
                onClick={() => setMapTab('sculpt')}
                title="Terraform by hand — raise, lower, and flatten the land with a brush."
              >
                Sculpt
              </button>
              <button
                className={mapTab === 'weather' ? 'active' : ''}
                onClick={() => setMapTab('weather')}
                title="Sky, sun, fog, and precipitation — the atmosphere above the land."
              >
                Weather
              </button>
              <button
                className={mapTab === 'props' ? 'active' : ''}
                onClick={() => setMapTab('props')}
                title="Trees and other objects scattered on the terrain."
              >
                Props
              </button>
              <button
                className={mapTab === 'wildlife' ? 'active' : ''}
                onClick={() => setMapTab('wildlife')}
                title="Birds, deer and foxes: the agents that live in the wild land, and retreat as the city paves it."
              >
                Wildlife
              </button>
              <button
                className={mapTab === 'people' ? 'active' : ''}
                onClick={() => setMapTab('people')}
                title="Roosevelt Island's people, run as a city simulation: daily schedules, the Tram's queues, trash in the tubes and electricity."
              >
                People
              </button>
            </div>

            {mapTab === 'weather' && (
              <>
            <div className="panel-title">Weather</div>
            <div className="preset-grid">
              {WEATHER_KINDS.map((k) => (
                <button
                  key={k}
                  className={kind === k ? 'active' : ''}
                  onClick={() => applyPreset(k)}
                  title={`${WEATHER_KIND_HINTS[k]} Sets sun, cloud, fog, wind, and precipitation together.`}
                >
                  {k}
                </button>
              ))}
            </div>

            <label
              className="row"
              title="Sun height above the horizon. 0 = sunrise/sunset, 1 = overhead noon, below 0 = night (stars appear). Also drives sun colour and shadow intensity."
            >
              <span>Sun</span>
              <input
                type="range"
                min={-0.15}
                max={1}
                step={0.01}
                value={weather.sunElevation}
                onChange={(e) => setW('sunElevation', Number(e.target.value))}
              />
              <em>{weather.sunElevation.toFixed(2)}</em>
            </label>

            <label
              className="row"
              title="Cloud cover, 0 = clear sky to 1 = fully overcast. Higher values also dim and thicken the sun's haze."
            >
              <span>Cloud</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weather.cloudCover}
                onChange={(e) => setW('cloudCover', Number(e.target.value))}
              />
              <em>{weather.cloudCover.toFixed(2)}</em>
            </label>

            <div className="panel-title">Cloud Puffs</div>

            <label
              className="row"
              title="How many individual cloud puffs are drawn. 0 hides them regardless of Cloud cover."
            >
              <span>Count</span>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={weather.cloudCount}
                onChange={(e) => setW('cloudCount', Number(e.target.value))}
              />
              <em>{weather.cloudCount}</em>
            </label>

            <label
              className="row"
              title="Height of the cloud band above the ground, in world units."
            >
              <span>Altitude</span>
              <input
                type="range"
                min={8}
                max={45}
                step={1}
                value={weather.cloudAltitude}
                onChange={(e) =>
                  setW('cloudAltitude', Number(e.target.value))
                }
              />
              <em>{weather.cloudAltitude}</em>
            </label>

            <label
              className="row"
              title="Horizontal spacing between puffs. Lower crowds them together; higher spreads them across the sky."
            >
              <span>Spread</span>
              <input
                type="range"
                min={4}
                max={40}
                step={1}
                value={weather.cloudSpread}
                onChange={(e) =>
                  setW('cloudSpread', Number(e.target.value))
                }
              />
              <em>{weather.cloudSpread}</em>
            </label>

            <label
              className="row"
              title="Volume of each puff — bigger values make fluffier, larger clouds."
            >
              <span>Size</span>
              <input
                type="range"
                min={2}
                max={30}
                step={1}
                value={weather.cloudSize}
                onChange={(e) => setW('cloudSize', Number(e.target.value))}
              />
              <em>{weather.cloudSize}</em>
            </label>

            <label
              className="row"
              title="Base opacity of the puffs, layered on top of the Cloud cover contribution."
            >
              <span>Opacity</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weather.cloudOpacity}
                onChange={(e) =>
                  setW('cloudOpacity', Number(e.target.value))
                }
              />
              <em>{weather.cloudOpacity.toFixed(2)}</em>
            </label>

            <label
              className="row"
              title="How fast each puff's turbulent surface morphs. 0 freezes their shape; still respects Pause."
            >
              <span>Speed</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weather.cloudSpeed}
                onChange={(e) => setW('cloudSpeed', Number(e.target.value))}
              />
              <em>{weather.cloudSpeed.toFixed(2)}</em>
            </label>

            <div className="panel-actions">
              <button
                onClick={() =>
                  setW('cloudSeed', Math.floor(Math.random() * 1000))
                }
                title="Reroll the puff shapes without changing count, size, or any other setting."
              >
                Reroll clouds
              </button>
            </div>

            <label
              className="row"
              title="Fog density. Higher values shorten visibility and fade the map's edges."
            >
              <span>Fog</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weather.fogDensity}
                onChange={(e) => setW('fogDensity', Number(e.target.value))}
              />
              <em>{weather.fogDensity.toFixed(2)}</em>
            </label>

            <label
              className="row"
              title="Horizontal drift speed applied to falling rain/snow particles."
            >
              <span>Wind</span>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={weather.wind}
                onChange={(e) => setW('wind', Number(e.target.value))}
              />
              <em>{weather.wind.toFixed(1)}</em>
            </label>

            <div className="segmented">
              {(['none', 'rain', 'snow'] as Precip[]).map((p) => (
                <button
                  key={p}
                  className={weather.precip === p ? 'active' : ''}
                  onClick={() => setW('precip', p)}
                  title={
                    p === 'none'
                      ? 'No precipitation.'
                      : p === 'rain'
                        ? 'Falling rain — small, fast, near-transparent streaks.'
                        : 'Falling snow — larger, slower flakes with a gentle sideways sway.'
                  }
                >
                  {p}
                </button>
              ))}
            </div>

            <label
              className="row"
              title="Precipitation intensity — how many particles fall and how visible they are. 0 hides them even if rain/snow is selected."
            >
              <span>Amount</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weather.precipIntensity}
                onChange={(e) =>
                  setW('precipIntensity', Number(e.target.value))
                }
              />
              <em>{weather.precipIntensity.toFixed(2)}</em>
            </label>

            <WaterPanel settings={water} setSettings={setWater} />
              </>
            )}

            {mapTab === 'terrain' && (
              <>
            <div className="panel-title">Terrain</div>

            <label
              className="row"
              title="Jumps to a completely different noise pattern — the coastline and every hill change at once."
            >
              <span>Seed</span>
              <input
                type="range"
                min={1}
                max={200}
                step={1}
                value={terrain.seed}
                onChange={(e) => setT('seed', Number(e.target.value))}
              />
              <em>{terrain.seed}</em>
            </label>

            <label
              className="row"
              title="Slides continuously through the same noise pattern along X — the coastline stays fixed, the hills underneath shift."
            >
              <span>Offset X</span>
              <input
                type="range"
                min={-50}
                max={50}
                step={0.5}
                value={terrain.offsetX}
                onChange={(e) => setT('offsetX', Number(e.target.value))}
              />
              <em>{terrain.offsetX.toFixed(1)}</em>
            </label>

            <label
              className="row"
              title="Same as Offset X, but along Z (north–south)."
            >
              <span>Offset Z</span>
              <input
                type="range"
                min={-50}
                max={50}
                step={0.5}
                value={terrain.offsetZ}
                onChange={(e) => setT('offsetZ', Number(e.target.value))}
              />
              <em>{terrain.offsetZ.toFixed(1)}</em>
            </label>

            <p className="hint-text">
              Seed jumps to a new noise pattern; Offset slides continuously
              through the same one — coastline stays put, the hills
              underneath shift.
            </p>

            <label
              className="row"
              title="Maximum terrain height, in world units. Also rescales where the sand/grass/rock/snow bands sit, so the biome mix holds together at any setting."
            >
              <span>Amplitude</span>
              <input
                type="range"
                min={1}
                max={16}
                step={0.5}
                value={terrain.amplitude}
                onChange={(e) => setT('amplitude', Number(e.target.value))}
              />
              <em>{terrain.amplitude.toFixed(1)}</em>
            </label>

            <label
              className="row"
              title="Height of the water surface. The land doesn't move — raise it to flood the coast, lower it to drain more shoreline. Biomes and tree placement shift with it."
            >
              <span>Sea Level</span>
              <input
                type="range"
                min={-terrain.amplitude / 2}
                max={terrain.amplitude}
                step={0.1}
                value={terrain.seaLevel}
                onChange={(e) => setT('seaLevel', Number(e.target.value))}
              />
              <em>{terrain.seaLevel.toFixed(1)}</em>
            </label>

            <label
              className="row"
              title="Base noise scale. Low = broad, gentle hills. High = small, busy bumps."
            >
              <span>Frequency</span>
              <input
                type="range"
                min={0.005}
                max={0.12}
                step={0.005}
                value={terrain.frequency}
                onChange={(e) => setT('frequency', Number(e.target.value))}
              />
              <em>{terrain.frequency.toFixed(3)}</em>
            </label>

            <label
              className="row"
              title="How many noise layers are summed. More octaves add finer detail on top of the big shapes, at the cost of regeneration speed."
            >
              <span>Octaves</span>
              <input
                type="range"
                min={1}
                max={7}
                step={1}
                value={terrain.octaves}
                onChange={(e) => setT('octaves', Number(e.target.value))}
              />
              <em>{terrain.octaves}</em>
            </label>

            <label
              className="row"
              title="How much each finer octave contributes. Higher values make the extra detail rougher and more prominent."
            >
              <span>Persistence</span>
              <input
                type="range"
                min={0.2}
                max={0.9}
                step={0.05}
                value={terrain.persistence}
                onChange={(e) => setT('persistence', Number(e.target.value))}
              />
              <em>{terrain.persistence.toFixed(2)}</em>
            </label>

            <label
              className="row"
              title="Folds the noise so valleys become sharp ridges — turns rolling hills into jagged mountains."
            >
              <span>Ridged</span>
              <input
                type="checkbox"
                checked={terrain.ridged}
                onChange={(e) => setT('ridged', e.target.checked)}
              />
            </label>

            <div className="panel-title">Noise Type</div>

            <label
              className="row"
              title="Mixes two noise types in every octave. 0 = pure Perlin (smooth rolling hills). 1 = pure cellular / Worley (rounded hills, one per cell, with creases between them). In between blends the two."
            >
              <span>Perlin ↔ Cell</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={terrain.noiseBlend}
                onChange={(e) => setT('noiseBlend', Number(e.target.value))}
              />
              <em>{terrain.noiseBlend.toFixed(2)}</em>
            </label>

            <div className="panel-title">Shaping</div>

            <label
              className="row"
              title="Redistributes heights with a power curve. 1 = unchanged. Below 1 lifts the lowlands into broad uplands; above 1 flattens the valleys and leaves sharp, isolated peaks."
            >
              <span>Redistribute</span>
              <input
                type="range"
                min={0.3}
                max={3}
                step={0.05}
                value={terrain.redistribution}
                onChange={(e) =>
                  setT('redistribution', Number(e.target.value))
                }
              />
              <em>{terrain.redistribution.toFixed(2)}</em>
            </label>

            <label
              className="row"
              title="Cuts the terrain into flat steps joined by short slopes, like mesas or rice terraces. 0 = off; more steps = finer terracing."
            >
              <span>Terraces</span>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={terrain.terraces}
                onChange={(e) => setT('terraces', Number(e.target.value))}
              />
              <em>{terrain.terraces === 0 ? 'off' : terrain.terraces}</em>
            </label>

            <label
              className="row"
              title="Hydraulic erosion: thousands of simulated raindrops run downhill, carving valleys and dropping sediment below them. 0 = off. Layers on top of the noise, so it follows the seed and shaping."
            >
              <span>Erosion</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={terrain.erosion}
                onChange={(e) => setT('erosion', Number(e.target.value))}
              />
              <em>{terrain.erosion === 0 ? 'off' : `${terrain.erosion}k`}</em>
            </label>

            <div className="panel-actions">
              <button
                onClick={() =>
                  setTerrain((t) => ({
                    ...t,
                    erosion: TERRAIN_DEFAULTS.erosion,
                    noiseBlend: TERRAIN_DEFAULTS.noiseBlend,
                    redistribution: TERRAIN_DEFAULTS.redistribution,
                    terraces: TERRAIN_DEFAULTS.terraces,
                  }))
                }
                title="Back to pure Perlin noise with no shaping or erosion."
              >
                Reset shaping
              </button>
            </div>

            <p className="hint-text">
              Switch the inset to <strong>noise</strong> (View, above) to
              see these change the raw noise field directly.
            </p>

            <div className="panel-title">New York City</div>

            <p className="hint-text">
              The land follows New York City's real coastline. Every slider
              below reshapes the whole city.
            </p>

            <label
              className="row"
              title="Scales Roosevelt Island's width. 1 = its real width (about 240 m); higher = fatter, so it reads more easily from the air. The rivers beside it stay open."
            >
              <span>Island width</span>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.05}
                value={terrain.islandWidth}
                onChange={(e) => setT('islandWidth', Number(e.target.value))}
              />
              <em>{terrain.islandWidth.toFixed(2)}</em>
            </label>

            <p className="hint-text">
              0.4 = Roosevelt Island's real width (about 13:1); higher fattens
              just the island so its detail reads. The rest of the city is
              always true to its real outline.
            </p>
              </>
            )}

            {mapTab === 'sculpt' && (
              <>
            <div className="panel-title">Terraform</div>

            <div className="segmented">
              {BRUSH_TOOLS.map(({ tool, label, hint }) => (
                <button
                  key={tool}
                  className={brushTool === tool ? 'active' : ''}
                  onClick={() => setBrushTool(tool)}
                  title={hint}
                >
                  {label}
                </button>
              ))}
            </div>

            <label
              className="row"
              title="Brush radius, in world units. The island is about 100 units long."
            >
              <span>Size</span>
              <input
                type="range"
                min={2}
                max={20}
                step={0.5}
                value={brushRadius}
                onChange={(e) => setBrushRadius(Number(e.target.value))}
              />
              <em>{brushRadius.toFixed(1)}</em>
            </label>

            <label
              className="row"
              title="How fast the brush works. For Raise/Lower it's height per second at the brush centre. For Flatten it's how quickly the land eases to the target height."
            >
              <span>Strength</span>
              <input
                type="range"
                min={0.5}
                max={10}
                step={0.5}
                value={brushStrength}
                onChange={(e) => setBrushStrength(Number(e.target.value))}
              />
              <em>{brushStrength.toFixed(1)}</em>
            </label>

            <div className="panel-actions">
              <button
                disabled={editHistory.length === 0}
                onClick={undoEdit}
                title="Step back one brush stroke (or one reset)."
              >
                Undo
              </button>
              <button
                disabled={!terrain.edits}
                onClick={() => {
                  pushHistory()
                  setEdits(null)
                }}
                title="Remove every hand edit and go back to the pure procedural terrain. Undo brings them back."
              >
                Reset edits
              </button>
            </div>

            {scaleMode === 'true' && (
              <p className="hint-text">
                Sculpting is paused while <strong>True to scale</strong> is
                on — switch back to Readable scale (View) to sculpt.
              </p>
            )}
            <p className="hint-text">
              While this tab is open, <strong>left-drag</strong> on the
              land or water to sculpt. <strong>Right-drag</strong> orbits
              and the wheel zooms. Edits sit on top of the noise, so they
              survive seed, shaping, and sea-level changes, and biomes,
              trees, and voxels follow them.
            </p>
              </>
            )}

            {mapTab === 'props' && <TreePanel c={trees} painting={painting} />}

            {mapTab === 'wildlife' && (
              <WildlifePanel
                settings={wildlife}
                setSettings={setWildlife}
                stats={wildlifeStats}
                onRestart={() => setWildlifeReset((k) => k + 1)}
              />
            )}

            {mapTab === 'people' && (
              <IslandLifePanel
                settings={islandLife}
                setSettings={setIslandLife}
                stats={islandLifeStats}
                year={timelineYear}
              />
            )}

            {mapTab === 'terrain' && (
              <>
            <div className="panel-title">Detail</div>

            <label
              className="row"
              title="Grid density of the terrain mesh around Roosevelt Island (the rest of the city is always coarser). Higher looks smoother but takes longer to regenerate on every change."
            >
              <span>Resolution</span>
              <input
                type="range"
                min={20}
                max={320}
                step={10}
                value={terrain.resolution}
                onChange={(e) => setT('resolution', Number(e.target.value))}
              />
              <em>{terrain.resolution}</em>
            </label>

            <GrassPanel settings={grass} setSettings={setGrass} />
              </>
            )}
          </>


          <label
            className="row"
            title="Show the current scene as a wireframe mesh instead of solid. Shortcut: press W anywhere (except while typing in a field)."
          >
            <span>Wireframe (W)</span>
            <input
              type="checkbox"
              checked={wireframe}
              onChange={(e) => setWireframe(e.target.checked)}
            />
          </label>

          <div className="panel-actions">
            <button
              onClick={() => setT('seed', Math.floor(Math.random() * 200) + 1)}
              title="Pick a new random terrain seed."
            >
              New seed
            </button>
          </div>
          </>
          )}

          <div className="panel-actions">
            <button
              onClick={() => {
                setFlight(null)
                controlsRef.current?.reset()
                setPlace(null)
                setFollow(null)
              }}
              title="Reset the camera to its starting position and zoom."
            >
              Reset view
            </button>
          </div>

          <ReleaseTag />
        </div>
      </div>
    </div>
  )
}

export default App
