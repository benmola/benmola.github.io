"""Make data/post-adm1.json, the results shown in posts/adm1-seven-states.html.

Repeats the method of hal.science/hal-02928872 for 1 to 20 states, on the paper's
own simulation data. Get ADM1DataONE.mat from
github.com/benmola/Order-Reduction-of-ADM1-model-using-DMD-method- and run:

    pip install numpy h5py
    python scripts/make_adm1_post.py ADM1DataONE.mat
"""
import json
import sys
from pathlib import Path

import h5py
import numpy as np

DAYS = 100
SHOWN = [33, 6, 21, 9]  # methane gas, acetate, acetate eaters, inorganic carbon

states = np.array(h5py.File(sys.argv[1])["ADM1DataONE"]).T
now, after = states[:, 1:179], states[:, 2:180]
U, s, Vt = np.linalg.svd(now, full_matrices=False)
# Errors are relative to how much each variable moves (at least 1% of its size).
scale = np.maximum(np.ptp(now, axis=1), 0.01 * np.abs(now).mean(axis=1))


def reduced(r):
    """Dynamic mode decomposition truncated to r states, run forward from day 1."""
    B = after @ Vt[:r].T / s[:r]
    eigenvalues, W = np.linalg.eig(U[:, :r].T @ B)
    modes = B @ W
    b = np.linalg.lstsq(modes, now[:, 0].astype(complex), rcond=None)[0]
    return ((modes * b) @ np.vander(eigenvalues, now.shape[1], increasing=True)).real


short = lambda row: [float(f"{v:.4g}") for v in row[:DAYS]]
out = {"states": [short(now[i]) for i in SHOWN], "ranks": {}}
for r in range(1, 21):
    x = reduced(r)
    error = np.sqrt(((x - now) ** 2).mean(axis=1)) / scale
    out["ranks"][r] = {"e": [round(min(float(e), 9.99), 3) for e in error], "s": [short(x[i]) for i in SHOWN]}
target = Path(__file__).resolve().parent.parent / "data" / "post-adm1.json"
target.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8", newline="\n")
print("Wrote", target.name)
