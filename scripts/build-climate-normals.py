"""Builds public/data/climate-normals.json: the climate of every district of Bangladesh, from CRU TS.

  pip install xarray netCDF4 numpy
  python scripts/build-climate-normals.py <folder with the CRU TS 4.09 decade files>

The folder needs, for tmx, tmn, pre and wet, the files cru_ts4.09.<decade>.<var>.dat.nc.gz for 1981.1990,
1991.2000, 2001.2010, 2011.2020 and 2021.2024, from
https://crudata.uea.ac.uk/cru/data/hrg/cru_ts_4.09/cruts.2503051245.v4.09/<var>/ (about 300 MB in all).

For each district town (src/lib/climate/districts.ts, read from the file so the two can't drift apart):
  - normals for 1991-2020, the standard 30-year period: per month the average daytime high and night low,
    the average rain and the average number of days with rain;
  - every year since 1981: the average temperature ((high + low) / 2 over the year) and the total rain.

CRU TS 4.09 (Climatic Research Unit, University of East Anglia, and Met Office): monthly grids interpolated
from weather-station records, 0.5 degree (about 55 km). Open Government Licence v3; cite Harris et al. (2020),
Sci Data 7, 109. Values at a district town are weighted from the surrounding land cells.
"""

import gzip
import json
import math
import re
import shutil
import sys
import tempfile
from datetime import date
from pathlib import Path

import numpy as np
import xarray as xr

ROOT = Path(__file__).resolve().parent.parent
VERSION = "4.09"
DECADES = ["1981.1990", "1991.2000", "2001.2010", "2011.2020", "2021.2024"]
NORMAL_FROM, NORMAL_TO = 1991, 2020
YEARS_FROM, YEARS_TO = 1981, 2024
# 2024 rests on very few Bangladeshi stations (the rest is filled with the
# long-term average), so the yearly series stops at the last full year.
SHOW_TO = 2023


def districts():
    src = (ROOT / "src/lib/climate/districts.ts").read_text(encoding="utf-8")
    rows = re.findall(r'key:\s*"([a-z]+)".*?lat:\s*([\d.]+),\s*lon:\s*([\d.]+)', src)
    if len(rows) != 64:
        sys.exit(f"expected 64 districts, found {len(rows)}")
    return [(k, float(lat), float(lon)) for k, lat, lon in rows]


def load(folder: Path, tmp: Path, var: str) -> xr.DataArray:
    parts = []
    for decade in DECADES:
        gz = folder / f"cru_ts{VERSION}.{decade}.{var}.dat.nc.gz"
        nc = tmp / gz.name[:-3]
        with gzip.open(gz, "rb") as src, open(nc, "wb") as dst:
            shutil.copyfileobj(src, dst)
        ds = xr.open_dataset(nc)
        # Only the Bangladesh area is kept, so the rest of the world never sits in memory.
        parts.append(ds[var].sel(lat=slice(19.5, 27.5), lon=slice(87.0, 93.5)).load())
        ds.close()
    return xr.concat(parts, dim="time")


def at_town(grid: xr.DataArray, lat: float, lon: float) -> np.ndarray:
    """The monthly series at a point: inverse-distance weights over the land cells within 0.75 degrees."""
    lats, lons = grid.lat.values, grid.lon.values
    weights, series = [], []
    for i, la in enumerate(lats):
        for j, lo in enumerate(lons):
            dist = math.hypot(la - lat, (lo - lon) * math.cos(math.radians(lat)))
            if dist > 0.75:
                continue
            s = grid.values[:, i, j]
            if np.isnan(s).all():
                continue  # sea
            weights.append(1 / max(dist, 0.05) ** 2)
            series.append(s)
    if not series:
        sys.exit(f"no land cell near {lat},{lon}")
    w = np.array(weights)[:, None]
    return (np.array(series) * w).sum(axis=0) / w.sum()


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    with tempfile.TemporaryDirectory() as t:
        grids = {v: load(folder, Path(t), v) for v in ("tmx", "tmn", "pre", "wet")}
    times = grids["tmx"].time.values.astype("datetime64[M]").astype(int)  # months since 1970-01
    years = times // 12 + 1970
    months = times % 12
    if years[0] != YEARS_FROM or years[-1] != YEARS_TO or len(times) != (YEARS_TO - YEARS_FROM + 1) * 12:
        sys.exit(f"unexpected time range {years[0]}-{years[-1]}")

    out = {
        "source": f"CRU TS {VERSION} (Climatic Research Unit, University of East Anglia, and Met Office)",
        "normals": [NORMAL_FROM, NORMAL_TO],
        "years": [YEARS_FROM, SHOW_TO],
        "built": date.today().isoformat(),
        "districts": {},
    }
    normal = (years >= NORMAL_FROM) & (years <= NORMAL_TO)
    for key, lat, lon in districts():
        s = {v: at_town(g, lat, lon) for v, g in grids.items()}
        if any(np.isnan(x).any() for x in s.values()):
            sys.exit(f"{key}: missing values")
        month_normals = []
        for m in range(12):
            sel = normal & (months == m)
            month_normals.append({
                "hi": round(float(s["tmx"][sel].mean()), 1),
                "lo": round(float(s["tmn"][sel].mean()), 1),
                "rain": round(float(s["pre"][sel].mean())),
                "wet": round(float(s["wet"][sel].mean()), 1),
            })
        temp, rain = [], []
        for y in range(YEARS_FROM, SHOW_TO + 1):
            sel = years == y
            temp.append(round(float(((s["tmx"][sel] + s["tmn"][sel]) / 2).mean()), 2))
            rain.append(round(float(s["pre"][sel].sum())))
        out["districts"][key] = {"months": month_normals, "temp": temp, "rain": rain}

    path = ROOT / "public/data/climate-normals.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {path} ({path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
