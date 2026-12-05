"""Fetches the air-quality forecast for every district of Bangladesh and sends it to futels.com.

Run once or twice a day by .github/workflows/air-quality.yml:

    python scripts/fetch-air-quality.py            # prints the JSON
    python scripts/fetch-air-quality.py --post     # sends it to futels.com/api/climate/air

Data: the Copernicus Atmosphere Monitoring Service (CAMS) global atmospheric composition forecast, from the
Atmosphere Data Store (ads.atmosphere.copernicus.eu). It needs an ADS account whose dataset licence has been
accepted, and its key in ~/.cdsapirc (url + key) or ADS_URL / ADS_KEY. --post needs AIR_UPLOAD_SECRET.

Licence: the "Licence to use Copernicus products" (free, commercial use allowed). The page credits "Contains modified Copernicus Atmosphere Monitoring
Service information" (we interpolate to the district towns and average over each day).

For each district town (src/lib/climate/districts.ts, read from the file so the two can't drift apart) the 0.4°
grid is interpolated to the town, and the 3-hourly PM2.5 (µg/m³) is averaged over each calendar day in
Bangladesh (UTC+6). A day is kept only if at least 6 of its 8 steps are in the forecast.

Only PM2.5 is used: CAMS's PM10 here is almost the same number, because the model has no road and building dust,
so it would be misleading.
"""

import json
import math
import os
import re
import sys
import tempfile
import urllib.request
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

import cdsapi
import numpy as np
import xarray as xr

ROOT = Path(__file__).resolve().parent.parent
DATASET = "cams-global-atmospheric-composition-forecasts"
AREA = [27.0, 87.8, 20.4, 92.8]  # N, W, S, E: Bangladesh with a margin
LEADS = [str(h) for h in range(0, 121, 3)]
UPLOAD = os.environ.get("AIR_UPLOAD_URL", "https://www.futels.com/api/climate/air")
DHAKA = timedelta(hours=6)


def districts():
    src = (ROOT / "src/lib/climate/districts.ts").read_text(encoding="utf-8")
    rows = re.findall(r'key:\s*"([a-z]+)".*?lat:\s*([\d.]+),\s*lon:\s*([\d.]+)', src)
    if len(rows) != 64:
        sys.exit(f"expected 64 districts, found {len(rows)}")
    return [(k, float(lat), float(lon)) for k, lat, lon in rows]


def client() -> cdsapi.Client:
    url, key = os.environ.get("ADS_URL", "https://ads.atmosphere.copernicus.eu/api"), os.environ.get("ADS_KEY")
    return cdsapi.Client(url=url, key=key, quiet=True) if key else cdsapi.Client(quiet=True)


def download(run: datetime, folder: Path) -> xr.Dataset:
    """One forecast run (00 or 12 UTC); raises if it isn't published yet."""
    target = folder / f"cams-{run:%Y%m%d%H}.zip"
    client().retrieve(DATASET, {
        "variable": ["particulate_matter_2.5um"],
        "date": [f"{run:%Y-%m-%d}/{run:%Y-%m-%d}"],
        "time": [f"{run:%H}:00"],
        "leadtime_hour": LEADS,
        "type": ["forecast"],
        "area": AREA,
        "data_format": "netcdf_zip",
    }, str(target))
    with zipfile.ZipFile(target) as z:
        names = [n for n in z.namelist() if n.endswith(".nc") and "/" not in n and ".." not in n]
        if len(names) != 1:
            raise RuntimeError(f"unexpected files in the download: {z.namelist()}")
        z.extract(names[0], folder)
    with xr.open_dataset(folder / names[0]) as f:  # closed again at once, so the folder can be removed
        return f.load().copy(deep=True)


def latest(folder: Path) -> tuple[datetime, xr.Dataset]:
    """The newest run that is ready: today 12 UTC, today 00 UTC, yesterday 12 UTC, yesterday 00 UTC."""
    now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
    base = now.replace(hour=12 if now.hour >= 12 else 0)
    errors = []
    for back in range(4):
        run = base - timedelta(hours=12 * back)
        try:
            return run, download(run, folder)
        except Exception as error:  # not published yet (or a passing failure): try the run before
            errors.append(f"{run:%Y-%m-%d %H}Z: {str(error).splitlines()[0][:200]}")
    sys.exit("no CAMS run could be fetched:\n" + "\n".join(errors))


def at_town(field: np.ndarray, lats: np.ndarray, lons: np.ndarray, lat: float, lon: float) -> np.ndarray:
    """Bilinear interpolation of a (steps, lat, lon) field to one point; lats may run north to south."""
    if lats[0] > lats[-1]:
        lats, field = lats[::-1], field[:, ::-1, :]
    i = int(np.clip(np.searchsorted(lats, lat) - 1, 0, len(lats) - 2))
    j = int(np.clip(np.searchsorted(lons, lon) - 1, 0, len(lons) - 2))
    ty = (lat - lats[i]) / (lats[i + 1] - lats[i])
    tx = (lon - lons[j]) / (lons[j + 1] - lons[j])
    return (field[:, i, j] * (1 - ty) * (1 - tx) + field[:, i, j + 1] * (1 - ty) * tx
            + field[:, i + 1, j] * ty * (1 - tx) + field[:, i + 1, j + 1] * ty * tx)


def build(run: datetime, ds: xr.Dataset) -> dict:
    valid = ds["valid_time"].values.reshape(-1)  # one per forecast step
    steps = ds.sizes["forecast_period"]
    if len(valid) != steps:
        raise RuntimeError("unexpected valid_time shape")
    # The Bangladesh calendar day of each step.
    days_of = [(np.datetime64(v, "s").astype(datetime).replace(tzinfo=timezone.utc) + DHAKA).date().isoformat() for v in valid]
    keep = [d for d in sorted(set(days_of)) if days_of.count(d) >= 6]
    out = {
        "source": "CAMS global atmospheric composition forecast (Copernicus Atmosphere Monitoring Service, ECMWF)",
        "run": run.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "fetchedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "days": keep,
        "districts": {},
    }
    lats, lons = ds["latitude"].values, ds["longitude"].values
    fields = {v: ds[v].values.reshape(steps, len(lats), len(lons)) * 1e9 for v in ("pm2p5",)}  # kg/m³ → µg/m³
    for key, lat, lon in districts():
        entry = {}
        for var, name in (("pm2p5", "pm25"),):
            series = at_town(fields[var], lats, lons, lat, lon)
            daily = []
            for day in keep:
                vals = [float(series[i]) for i in range(steps) if days_of[i] == day and math.isfinite(float(series[i]))]
                if len(vals) < 6:
                    raise RuntimeError(f"{key} {day}: too few values")
                daily.append(round(sum(vals) / len(vals), 1))
            entry[name] = daily
        out["districts"][key] = entry
    return out


def post(payload: dict) -> None:
    secret = os.environ.get("AIR_UPLOAD_SECRET")
    if not secret:
        sys.exit("AIR_UPLOAD_SECRET is not set")
    body = json.dumps(payload, separators=(",", ":")).encode()
    req = urllib.request.Request(UPLOAD, data=body, method="POST", headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {secret}",
        "User-Agent": "FutelsClimate-air/1.0 (+https://www.futels.com/futels-climate)",
    })
    with urllib.request.urlopen(req, timeout=60) as res:
        print("uploaded:", res.status, res.read(300).decode(errors="replace"))


def main() -> None:
    with tempfile.TemporaryDirectory() as t:
        run, ds = latest(Path(t))
        payload = build(run, ds)
    dhaka = payload["districts"]["dhaka"]
    print(f"run {payload['run']}, days {payload['days']}, Dhaka PM2.5 {dhaka['pm25']}", file=sys.stderr)
    if "--post" in sys.argv:
        post(payload)
    else:
        print(json.dumps(payload, ensure_ascii=False))


if __name__ == "__main__":
    main()
