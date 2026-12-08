#!/usr/bin/env bash
# Download the open atlases the meshes are built from into tools/atlas/raw (git-ignored).
# Licences: see data/meshes.json "sources" and the README's Credits section.
set -euo pipefail
cd "$(dirname "$0")" && mkdir -p raw && cd raw

# CIT168 subcortical atlas v1.1.0, MNI152-2009c (Pauli, Nili & Tyszka 2018), CC BY 4.0. OSF project jkzwp.
curl -sSfL -o CIT168_prob.nii.gz https://osf.io/download/w8zq2/
curl -sSfL -o CIT168_det.nii.gz https://osf.io/download/vak6p/
curl -sSfL -o CIT168_labels.txt https://osf.io/download/6qrcb/

# Melbourne Subcortex Atlas, 3T, MNI152NLin2009cAsym (Tian et al. 2020). github.com/yetianmed/subcortex
B=https://raw.githubusercontent.com/yetianmed/subcortex/master/Group-Parcellation/3T/Subcortex-Only
for s in S1 S2 S3; do
  curl -sSfL -o "Tian_${s}_2009c.nii.gz" "$B/Tian_Subcortex_${s}_3T_2009cAsym.nii.gz"
  curl -sSfL -o "Tian_${s}_label.txt" "$B/Tian_Subcortex_${s}_3T_label.txt"
done

# ICBM 152 Nonlinear Asymmetric 2009c template and tissue maps, via TemplateFlow.
T=https://templateflow.s3.amazonaws.com/tpl-MNI152NLin2009cAsym
for f in tpl-MNI152NLin2009cAsym_res-01_T1w.nii.gz \
         tpl-MNI152NLin2009cAsym_res-01_desc-brain_mask.nii.gz \
         tpl-MNI152NLin2009cAsym_res-01_label-CSF_probseg.nii.gz \
         tpl-MNI152NLin2009cAsym_res-01_label-GM_probseg.nii.gz \
         tpl-MNI152NLin2009cAsym_res-01_label-WM_probseg.nii.gz \
         template_description.json LICENSE; do
  curl -sSfL -o "$f" "$T/$f"
done
echo "done: $(ls | wc -l) files in $(pwd)"
