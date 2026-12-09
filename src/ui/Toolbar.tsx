import { strokeData } from '../data/strokes'
import { useQuiz } from '../quiz/useQuiz'
import { useBrainStore, type Layer, type SliceMode, type ViewPreset } from '../state/useBrainStore'

const VIEWS: [ViewPreset, string][] = [
  ['home', 'Home'],
  ['front', 'Front'],
  ['left', 'Left'],
  ['right', 'Right'],
  ['top', 'Top'],
  ['bottom', 'Below'],
]

const LAYERS: [Layer, string][] = [
  ['anatomy', 'Anatomy'],
  ['vessels', 'Blood supply'],
  ['tracts', 'Tracts'],
  ['stroke', 'Stroke'],
]

const SLICES: [SliceMode, string][] = [
  ['off', 'Off'],
  ['axial', 'Axial'],
  ['coronal', 'Coronal'],
  ['sagittal', 'Sagittal'],
]

/** The range each slice can travel, MNI mm, and the camera that looks at its cut face. */
const SLICE_RANGE: Record<Exclude<SliceMode, 'off'>, { min: number; max: number; view: ViewPreset; axis: string }> = {
  axial: { min: -40, max: 60, view: 'bottom', axis: 'z' },
  coronal: { min: -70, max: 50, view: 'front', axis: 'y' },
  sagittal: { min: -60, max: 60, view: 'left', axis: 'x' },
}

export function Toolbar() {
  const slice = useBrainStore((s) => s.slice)
  const slicePos = useBrainStore((s) => s.slicePos)
  const cortex = useBrainStore((s) => s.cortex)
  const hidden = useBrainStore((s) => s.cortexHidden)
  const labels = useBrainStore((s) => s.labels)
  const layer = useBrainStore((s) => s.layer)
  const quiz = useQuiz((q) => q.active)
  const imaging = useBrainStore((s) => s.imaging)
  const strokeTime = useBrainStore((s) => s.strokeTime)
  const tractColour = useBrainStore((s) => s.tractColour)
  const fibres = useBrainStore((s) => s.fibres)
  const { setTractColour, toggleFibres } = useBrainStore.getState()
  const { setImaging, setStrokeTime, setLayer, requestView, setSlice, setSlicePos, setCortex, toggleHemisphere, toggleLabels } = useBrainStore.getState()

  return (
    <div className="toolbar panel" role="toolbar" aria-label="View controls">
      <div className="tool">
        <span className="caps">Layer</span>
        <div className="seg">
          {LAYERS.map(([l, label]) => (
            <button
              key={l}
              type="button"
              aria-pressed={!quiz && layer === l}
              className={!quiz && layer === l ? 'is-on' : ''}
              onClick={() => {
                if (quiz) useQuiz.getState().stop()
                setLayer(l)
              }}
            >
              {label}
            </button>
          ))}
          <button type="button" aria-pressed={quiz} className={quiz ? 'is-on' : ''} onClick={() => (quiz ? useQuiz.getState().stop() : useQuiz.getState().start())}>
            Quiz
          </button>
        </div>
      </div>

      {!quiz && layer === 'tracts' && (
        <div className="tool">
          <span className="caps">Colour</span>
          <div className="seg">
            {(
              [
                ['somatotopy', 'Body part'],
                ['pathway', 'Pathway'],
                ['direction', 'Direction'],
              ] as const
            ).map(([m, label]) => (
              <button key={m} type="button" aria-pressed={tractColour === m} className={tractColour === m ? 'is-on' : ''} onClick={() => setTractColour(m)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {!quiz && layer === 'stroke' && (
        <>
          <div className="tool">
            <span className="caps">Fibres</span>
            <div className="seg">
              <button type="button" aria-pressed={fibres} className={fibres ? 'is-on' : ''} onClick={toggleFibres} title="Show the fibre tracts, with the ones the lesion cuts marked">
                {fibres ? 'On' : 'Off'}
              </button>
            </div>
          </div>
          <div className="tool">
            <span className="caps">Imaging</span>
            <div className="seg">
              {(['dwi', 'ct', 't1'] as const).map((m) => (
                <button key={m} type="button" aria-pressed={imaging === m} className={imaging === m ? 'is-on' : ''} onClick={() => setImaging(m)}>
                  {m === 't1' ? 'Map on T1' : m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="tool time">
            <span className="caps">Time</span>
            <input
              type="range"
              min={0}
              max={strokeData.times.length - 1}
              step={1}
              value={strokeTime}
              onChange={(e) => setStrokeTime(Number(e.target.value))}
              aria-label="Time since onset"
            />
            <span className="slider__value">{strokeData.times[strokeTime].label}</span>
          </div>
        </>
      )}

      <div className="tool">
        <span className="caps">View</span>
        <div className="seg">
          {VIEWS.map(([v, label]) => (
            <button key={v} type="button" onClick={() => requestView(v)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="tool">
        <span className="caps">MRI slice</span>
        <div className="seg">
          {SLICES.map(([m, label]) => (
            <button
              key={m}
              type="button"
              aria-pressed={slice === m}
              className={slice === m ? 'is-on' : ''}
              onClick={() => {
                setSlice(m)
                if (m !== 'off') requestView(SLICE_RANGE[m].view)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {slice !== 'off' && (
          <label className="slider">
            <input
              type="range"
              min={SLICE_RANGE[slice].min}
              max={SLICE_RANGE[slice].max}
              step={1}
              value={slicePos[slice]}
              onChange={(e) => setSlicePos(slice, Number(e.target.value))}
              aria-label={`${slice} slice position`}
            />
            <span className="slider__value">
              {SLICE_RANGE[slice].axis} = {slicePos[slice] > 0 ? '+' : ''}
              {slicePos[slice]} mm
            </span>
          </label>
        )}
      </div>

      <div className="tool">
        <span className="caps">Cortex</span>
        <div className="seg">
          {(['glass', 'solid', 'hidden'] as const).map((c) => (
            <button key={c} type="button" aria-pressed={cortex === c} className={cortex === c ? 'is-on' : ''} onClick={() => setCortex(c)}>
              {c[0].toUpperCase() + c.slice(1)}
            </button>
          ))}
        </div>
        <div className="seg">
          {(['L', 'R'] as const).map((side) => (
            <button
              key={side}
              type="button"
              aria-pressed={!hidden[side]}
              className={!hidden[side] ? 'is-on' : ''}
              onClick={() => toggleHemisphere(side)}
              title={`Show or hide the ${side === 'L' ? 'left' : 'right'} hemisphere's cortex`}
            >
              {side === 'L' ? 'Left' : 'Right'}
            </button>
          ))}
        </div>
      </div>

      <div className="tool">
        <span className="caps">Labels</span>
        <div className="seg">
          <button type="button" aria-pressed={labels} className={labels ? 'is-on' : ''} onClick={toggleLabels}>
            {labels ? 'On' : 'Off'}
          </button>
        </div>
      </div>
    </div>
  )
}
