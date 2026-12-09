import { useState } from 'react'
import { meshMeta, structureById } from '../data/atlas'
import { pathwayById } from '../data/tracts'
import { arteryById, familyById } from '../data/vessels'
import { useBrainStore } from '../state/useBrainStore'
import { useQuiz } from '../quiz/useQuiz'

// Fixed width with figure spaces, so the readout does not jitter as the pointer moves.
const fmt = (v: number) => ((v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1)).padStart(6, '\u2007')

/** A workstation-style footer: space, live MNI coordinate under the pointer, structure, slice and convention. */
export function StatusBar() {
  const cursor = useBrainStore((s) => s.cursor)
  const hovered = useBrainStore((s) => s.hovered)
  const arteryHover = useBrainStore((s) => s.arteryHover)
  const territoryHover = useBrainStore((s) => s.territoryHover)
  const layer = useBrainStore((s) => s.layer)
  const quiz = useQuiz((q) => q.active)
  const pathwayHover = useBrainStore((s) => s.pathwayHover)
  const pw = pathwayHover ? pathwayById.get(pathwayHover.id) : undefined
  const art = arteryHover ? arteryById.get(arteryHover.id) : undefined
  const fam = territoryHover ? familyById.get(territoryHover.replace(/-[LR]$/, '')) : undefined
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
          {quiz ? (
            '—'
          ) : pw ? (
            <>
              <strong>{pw.abbr}</strong> {pw.name} ({pathwayHover!.side})
            </>
          ) : art ? (
            <>
              <strong>{art.abbr}</strong> {art.name}
              {arteryHover?.side ? ` (${arteryHover.side})` : ''}
            </>
          ) : fam ? (
            <>
              territory <strong>{fam.name}</strong> ({territoryHover!.slice(-1)})
            </>
          ) : h ? (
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
        <span>
          layer <strong>{layer === 'vessels' ? 'blood supply' : layer}</strong>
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
              <strong>Arteries:</strong> statistical atlas of cerebral arteries from 544 MRAs (Mouches &amp; Forkert,{' '}
              <em>Sci Data</em> 2019), CC0. Perforators are schematic courses between real origins and real territories.
            </li>
            <li>
              <strong>Territories:</strong> Digital 3D Brain MRI Arterial Territories Atlas, from 1,298 stroke patients (Liu
              et al., <em>Sci Data</em> 2023), CC BY-SA 4.0. Both arterial atlases were moved from MNI152NLin6Asym to 2009c
              with TemplateFlow's ANTs transform.
            </li>
            <li>
              <strong>Fibre tracts:</strong> HCP-1065 population-averaged tractography atlas (Yeh, <em>Nat Commun</em> 2022),
              CC BY-SA 4.0. Body-part split by each streamline's cortical end; done here. Data were provided in part by the
              Human Connectome Project, WU-Minn Consortium (Principal Investigators: David Van Essen and Kamil Ugurbil;
              1U54MH091657) funded by the 16 NIH Institutes and Centers that support the NIH Blueprint for Neuroscience
              Research; and by the McDonnell Center for Systems Neuroscience at Washington University.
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
