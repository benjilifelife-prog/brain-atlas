import { useState } from 'react'
import { meshMeta, structureById } from '../data/atlas'
import { useBrainStore } from '../state/useBrainStore'

// Fixed width with figure spaces, so the readout does not jitter as the pointer moves.
const fmt = (v: number) => ((v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1)).padStart(6, '\u2007')

/** A workstation-style footer: space, live MNI coordinate under the pointer, structure, slice and convention. */
export function StatusBar() {
  const cursor = useBrainStore((s) => s.cursor)
  const hovered = useBrainStore((s) => s.hovered)
  const slice = useBrainStore((s) => s.slice)
  const pos = useBrainStore((s) => (s.slice === 'off' ? null : s.slicePos[s.slice]))
  const [credits, setCredits] = useState(false)
  const h = hovered ? structureById.get(hovered.id) : undefined
  const axis = slice === 'axial' ? 'z' : slice === 'coronal' ? 'y' : 'x'
  return (
    <>
      <footer className="statusbar">
        <span>{meshMeta.space}</span>
        <span>
          MNI{' '}
          <strong>
            {cursor ? `x ${fmt(cursor[0])}  y ${fmt(cursor[1])}  z ${fmt(cursor[2])}` : 'x      —  y      —  z      —'}
          </strong>{' '}
          mm
        </span>
        <span>
          {h ? (
            <>
              <strong>{h.abbr}</strong> {h.name}
              {hovered?.side ? ` (${hovered.side})` : ''}
            </>
          ) : (
            '—'
          )}
        </span>
        <span>
          slice <strong>{slice === 'off' ? 'off' : `${slice} ${axis} = ${pos! >= 0 ? '+' : ''}${pos} mm`}</strong>
        </span>
        <span className="statusbar__grow">radiological convention · patient left on screen right</span>
        <button type="button" onClick={() => setCredits(!credits)} aria-expanded={credits}>
          data sources
        </button>
      </footer>
      {credits && (
        <div className="credits__body panel">
          <p>
            Every shape comes from published MRI atlases in MNI152 space. None is drawn by hand, and nothing here has been
            checked by a clinician yet.
          </p>
          <ul>
            <li>
              <strong>Striatum, pallidum, STN, SN, RN:</strong> CIT168 subcortical atlas v1.1.0 (Pauli, Nili &amp; Tyszka,{' '}
              <em>Sci Data</em> 2018), CC BY 4.0.
            </li>
            <li>
              <strong>Thalamus, hippocampus, amygdala:</strong> Melbourne Subcortex Atlas (Tian et al., <em>Nat Neurosci</em>{' '}
              2020).
            </li>
            <li>
              <strong>Cortex, ventricles, MRI slices:</strong> ICBM 152 Nonlinear Asymmetric 2009c (Fonov et al.,{' '}
              <em>NeuroImage</em> 2011). © 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological
              Institute, McGill University.
            </li>
            <li>
              <strong>Internal capsule:</strong> derived here from ICBM 2009c white matter between the lentiform nucleus and
              the caudate and thalamus.
            </li>
            <li>
              <strong>Colours:</strong> after the FreeSurfer colour look-up table.
            </li>
          </ul>
          <p>For learning only. Not for diagnosis or treatment.</p>
        </div>
      )}
    </>
  )
}
