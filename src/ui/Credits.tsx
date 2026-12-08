import { useState } from 'react'

/** Attribution the atlas licences require, always one click away. */
export function Credits() {
  const [open, setOpen] = useState(false)
  return (
    <div className="credits">
      <button type="button" className="credits__toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
        Data sources
      </button>
      {open && (
        <div className="credits__body panel">
          <p>
            Every shape is built from published MRI atlases in MNI152 2009c space. None is drawn by hand, and nothing here has
            been checked by a clinician yet.
          </p>
          <ul>
            <li>
              <strong>Striatum, pallidum, subthalamic nucleus, substantia nigra, red nucleus:</strong> CIT168 subcortical atlas
              v1.1.0 (Pauli, Nili &amp; Tyszka, <em>Scientific Data</em> 2018), CC BY 4.0.
            </li>
            <li>
              <strong>Thalamus, hippocampus, amygdala:</strong> Melbourne Subcortex Atlas (Tian, Margulies, Breakspear &amp;
              Zalesky, <em>Nature Neuroscience</em> 2020).
            </li>
            <li>
              <strong>Cortex, ventricles, MRI slices:</strong> ICBM 152 Nonlinear Asymmetric 2009c template (Fonov et al.,{' '}
              <em>NeuroImage</em> 2011). Copyright © 1993–2004 Louis Collins, McConnell Brain Imaging Centre, Montreal
              Neurological Institute, McGill University.
            </li>
            <li>
              <strong>Internal capsule:</strong> derived here from ICBM 2009c white matter lying between the lentiform nucleus
              and the caudate and thalamus.
            </li>
          </ul>
          <p>For learning only. Not for diagnosis or treatment.</p>
        </div>
      )}
    </div>
  )
}
