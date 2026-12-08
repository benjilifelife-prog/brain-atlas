"""Draw atlas label outlines over the ICBM 2009c T1 at standard axial/coronal levels, for checking by eye."""
from pathlib import Path
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, nibabel as nib, numpy as np
ROOT = Path(__file__).resolve().parents[2]
t1 = nib.load(ROOT / 'tools/atlas/raw/tpl-MNI152NLin2009cAsym_res-01_T1w.nii.gz')
lab = np.asanyarray(nib.load(ROOT / 'tools/atlas/out/labels.nii.gz').dataobj)
names = (ROOT / 'tools/atlas/out/labels.txt').read_text().split()
A = t1.affine; T = np.asanyarray(t1.dataobj).astype(float)
cmap = plt.get_cmap('tab20', 20)
fig, axes = plt.subplots(2, 4, figsize=(22, 11), facecolor='k')
def k_of(z): return int(round((z - A[2, 3]) / A[2, 2]))
def j_of(y): return int(round((y - A[1, 3]) / A[1, 1]))
for ax, z in zip(axes[0], [-8, 0, 8, 16]):
    k = k_of(z); ax.imshow(T[:, :, k].T, cmap='gray', origin='lower')
    L = lab[:, :, k].T
    for n in np.unique(L)[1:]:
        ax.contour(L == n, levels=[0.5], colors=[cmap(n % 20)], linewidths=1)
        yy, xx = np.argwhere(L == n).mean(0); ax.text(xx, yy, names[n - 1][:14], color='w', fontsize=5)
    ax.set_title(f'axial z={z}', color='w'); ax.axis('off')
for ax, y in zip(axes[1], [12, 0, -12, -24]):
    j = j_of(y); ax.imshow(T[:, j, :].T, cmap='gray', origin='lower')
    L = lab[:, j, :].T
    for n in np.unique(L)[1:]:
        ax.contour(L == n, levels=[0.5], colors=[cmap(n % 20)], linewidths=1)
        yy, xx = np.argwhere(L == n).mean(0); ax.text(xx, yy, names[n - 1][:14], color='w', fontsize=5)
    ax.set_title(f'coronal y={y}', color='w'); ax.axis('off')
plt.tight_layout(); out = ROOT / 'tools/atlas/out/qc_slices.png'; plt.savefig(out, dpi=110); print(out)
