"""Builds the US data files for /trainers/ (not run by the site build).

  cities: GeoNames cities15000 (CC BY 4.0), United States, population 50,000+
          -> assets/specialists/cities-us.json
  gyms:   Foursquare Open Source Places (Apache 2.0), category "Gym and Studio", open places,
          seed cities only -> assets/trainers/gyms-<city>.json

Usage: python3 _src/tools/make_us_data.py [cities|gyms|all]   (gyms needs `pip install duckdb`)
"""
import csv
import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GEONAMES = "https://download.geonames.org/export/dump/cities15000.zip"
FSQ = "s3://fused/fsq-os-places/2025-02-06/places/*.parquet"
FSQ_RELEASE = "2025-02-06"
GYM_LABEL = "Sports and Recreation > Gym and Studio"
MIN_POPULATION = 50_000
MIN_REFRESHED = "2023-01-01"  # older Foursquare rows are often closed or junk
SEED_CITIES = {
    "austin-tx": {"name": "Austin, TX", "bbox": (-98.0, 30.05, -97.5, 30.55)},
    "denver-co": {"name": "Denver, CO", "bbox": (-105.15, 39.6, -104.75, 39.92)},
}


def make_cities():
    raw = urllib.request.urlopen(GEONAMES, timeout=120).read()
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        text = z.read("cities15000.txt").decode("utf-8")
    rows = []
    for r in csv.reader(io.StringIO(text), delimiter="\t", quoting=csv.QUOTE_NONE):
        if r[8] != "US" or r[7] not in ("PPL", "PPLA", "PPLA2", "PPLC") or int(r[14] or 0) < MIN_POPULATION:
            continue
        rows.append((int(r[14]), {"id": r[0], "name": f"{r[1]}, {r[10]}", "lat": round(float(r[4]), 4), "lng": round(float(r[5]), 4)}))
    rows.sort(key=lambda x: -x[0])
    out = {"source": f"GeoNames cities15000 (CC BY 4.0), United States, population {MIN_POPULATION:,}+", "cities": [c for _, c in rows]}
    path = ROOT / "assets/specialists/cities-us.json"
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(path, len(rows))


def make_gyms():
    import duckdb

    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs;")
    con.execute("SET s3_endpoint='data.source.coop'; SET s3_url_style='path'; SET s3_region='us-west-2';"
                "SET s3_access_key_id=''; SET s3_secret_access_key='';")
    for slug, city in SEED_CITIES.items():
        gyms = []
        x0, y0, x1, y1 = city["bbox"]
        rows = con.execute(f"""
            SELECT fsq_place_id, name, latitude, longitude, address, locality, region, website
            FROM read_parquet('{FSQ}')
            WHERE bbox.xmin >= ? AND bbox.xmax <= ? AND bbox.ymin >= ? AND bbox.ymax <= ?
              AND country = 'US' AND date_closed IS NULL
              AND len(list_filter(fsq_category_labels, l -> starts_with(l, ?))) > 0
              AND date_refreshed >= ?
              AND regexp_matches(coalesce(address, ''), '^[0-9]+ ')
            ORDER BY name""", [x0, x1, y0, y1, GYM_LABEL, MIN_REFRESHED]).fetchall()
        for pid, name, lat, lng, address, locality, region, website in rows:
            site = website if website and website.startswith("https://") else None
            where = ", ".join(p for p in (address, locality, region) if p)
            gyms.append({"id": pid, "city": slug, "name": name, "lat": round(lat, 5), "lng": round(lng, 5),
                         "address": where or None, "website": site})
        write_gyms(slug, gyms)


def write_gyms(slug, gyms):
    out = {"source": f"Foursquare Open Source Places, release {FSQ_RELEASE} (Apache License 2.0, © Foursquare Labs, Inc.)",
           "gyms": gyms}
    path = ROOT / f"assets/trainers/gyms-{slug}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(path, len(gyms))


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what in ("cities", "all"):
        make_cities()
    if what in ("gyms", "all"):
        make_gyms()
