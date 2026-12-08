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
# Statistical atlas of cerebral arteries (Mouches & Forkert 2019), CC0. figshare collection 4215089.
curl -sSfL -o vesselProbabilities.nii.gz https://ndownloader.figshare.com/files/14460467
curl -sSfL -o vesselRadius.nii.gz https://ndownloader.figshare.com/files/14475920

# Digital 3D Brain MRI Arterial Territories Atlas (Liu et al. 2023), CC BY-SA 4.0, from the authors' GitHub
# (the NITRC copy needs a login). FSL 182x218x182 grid.
L=https://raw.githubusercontent.com/Chin-Fu-Liu/Arterial_Atlas/main/data
curl -sSfL -o ArterialAtlas.nii "$L/Atlas_182/ArterialAtlas.nii"
curl -sSfL -o ArterialAtlas_level2.nii "$L/Atlas_182/ArterialAtlas_level2.nii"
curl -sSfL -o ArterialAtlasLabels.txt "$L/ArterialAtlasLables.txt"

# TemplateFlow's ANTs transform from MNI152NLin6Asym (FSL) to MNI152NLin2009cAsym (~200 MB).
curl -sSfL -o xfm_NLin6_to_2009c.h5 "$T/tpl-MNI152NLin2009cAsym_from-MNI152NLin6Asym_mode-image_xfm.h5"

# HCP-1065 population-averaged tractography atlas (Yeh 2022), CC BY-SA 4.0, derived from HCP data.
# The DSI Studio data repository (github.com/data-others/tract; frankyeh/data-atlas redirects there).
mkdir -p tracts
D=https://raw.githubusercontent.com/data-others/tract/main
curl -sSfL -o tracts/human.tt.gz "$D/human.tt.gz"
curl -sSfL -o tracts/human.txt "$D/human.txt"
curl -sSfL -o tracts/README.md "$D/README.md"

echo "done: $(ls | wc -l) files in $(pwd)"
