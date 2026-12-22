"""Fills in missing coordinates in an enriched CSV file, offline, from the official Polish address points.

The addresses come from the state register, republished by Overture Maps (https://overturemaps.org) as one
public dataset. They are downloaded once, to data/.cache, so no API key or per-address request is needed.

    pip install pandas pyarrow
    python geocode.py file-name-enriched.csv            fill in the gaps, list what is left in -broken.csv
    python geocode.py file-name-enriched.csv --check    compare results with the coordinates already in the file
"""
import math
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import pandas as pd
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.fs as fs
import pyarrow.parquet as pq

BUCKET = 'overturemaps-us-west-2'
CACHE_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.cache', 'addresses-pl.parquet')
# Candidates further apart than this are different places, so the address is ambiguous
MAX_SPREAD_KM = 0.5
STREET_PREFIX = re.compile(r'^(ulica|ul|aleja|aleje|al|plac|pl|osiedle|os|skwer|rondo)\b\.?\s*')
TITLES = {'gen', 'generała', 'ks', 'księdza', 'marsz', 'marszałka', 'św', 'świętego', 'świętej', 'dr', 'doktora',
          'prof', 'profesora', 'płk', 'pułkownika', 'kard', 'kardynała', 'bp', 'biskupa', 'im', 'hm', 'mjr', 'kpt'}


def download_addresses():
    proxy = os.environ.get('HTTPS_PROXY')
    s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', **({'proxy_options': proxy} if proxy else {}))
    release = max(f.path for f in s3.get_file_info(fs.FileSelector(f'{BUCKET}/release')))
    print(f'Downloading Polish addresses from {release}')
    files = [f.path for f in s3.get_file_info(fs.FileSelector(f'{release}/theme=addresses/type=address'))
             if f.path.endswith('.parquet')]

    def read(path):
        # The filter skips most of the worldwide file: only parts that contain Polish addresses are downloaded
        table = pq.read_table(path, filesystem=s3, columns=['street', 'number', 'postcode', 'address_levels', 'bbox'],
                              filters=[('country', '=', 'PL')])
        levels = [pc.struct_field(pc.list_element(table['address_levels'], i), 'value') for i in range(3)] \
            if table.num_rows else [pa.array([], pa.string())] * 3
        return pa.table({
            'voivodeship': levels[0], 'community': levels[1], 'city': levels[2],
            'street': table['street'], 'number': table['number'], 'postalCode': table['postcode'],
            'longitude': pc.struct_field(table['bbox'], 'xmin'), 'latitude': pc.struct_field(table['bbox'], 'ymin'),
        })

    with ThreadPoolExecutor(4) as executor:
        addresses = pa.concat_tables(executor.map(read, files))
    os.makedirs(os.path.dirname(CACHE_FILE), exist_ok=True)
    pq.write_table(addresses, CACHE_FILE)
    print(f'Saved {addresses.num_rows} addresses')


def text(value):
    return '' if pd.isna(value) else str(value).strip()


def city_name(value):
    """'Gostyń, miasto' -> 'gostyń', 'Kraków-Krowodrza, delegatura' -> 'kraków', 'Warszawa - Ursynów, dzielnica ...' -> 'warszawa'"""
    name, _, kind = text(value).lower().partition(',')
    if 'delegatura' in kind or 'dzielnica' in kind:
        name = name.split('-')[0]
    return name.strip()


def street_words(value):
    street = text(value).lower()
    while STREET_PREFIX.match(street):
        street = STREET_PREFIX.sub('', street, count=1)
    street = re.sub(r'(\d+)-?(go|ego)\b', r'\1', street)
    return [w for w in re.split(r'[\s.,"„”-]+', street) if w and w not in TITLES]


def same_street(a, b):
    """The last word (surname) must match; every other word of the shorter name must match a word or an initial."""
    if not a or not b:
        return a == b
    if a[-1] != b[-1]:
        return False
    short, long = sorted((a[:-1], b[:-1]), key=len)
    # A number is part of the name: '3 Maja' is not '1 Maja'
    if {w for w in short if w.isdigit()} != {w for w in long if w.isdigit()}:
        return False
    return all(any(w == other or (min(len(w), len(other)) == 1 and w[0] == other[0]) for other in long) for w in short)


def number_key(value):
    return re.sub(r'\s', '', text(value)).lower()


def leading_number(value):
    match = re.match(r'\d+', number_key(value))
    return int(match.group()) if match else None


def distance_km(a, b):
    x = math.radians(b[1] - a[1]) * math.cos(math.radians((a[0] + b[0]) / 2))
    return 6371 * math.hypot(x, math.radians(b[0] - a[0]))


def centre(candidates):
    """The middle of the candidates, or None when they are not all in one place."""
    if candidates.empty:
        return None
    point = (candidates['latitude'].median(), candidates['longitude'].median())
    if max(distance_km(point, p) for p in zip(candidates['latitude'], candidates['longitude'])) > MAX_SPREAD_KM:
        return None
    return point


def locate(row, places):
    """Returns ((latitude, longitude), 'exact' or 'nearby'), or None"""
    voivodeship = text(row['voivodeship']).lower()
    place = places.get((voivodeship, city_name(row['city'])))
    if place is None:
        return None

    words = street_words(row['street'])
    matching = {s for s in place['street'].unique() if same_street(words, street_words(s))}
    street = place[place['street'].isin(matching)]
    if street.empty:
        return None

    # Several places in a voivodeship can share a name, so prefer the same community, then the same postal code
    in_community = street[street['community'].str.lower() == city_name(row['community'])]
    street = in_community if not in_community.empty else street
    scopes = [street, street[street['postalCode'] == row['postalCode']]]

    number = number_key(row['houseNumber'])
    for wanted in dict.fromkeys([number, *re.split(r'[/,-]', number)]):
        for scope in scopes:
            point = centre(scope[scope['key'] == wanted]) if wanted else None
            if point:
                return point, 'exact'

    # The building is not in the address register: use the closest number, e.g. 12 for 12a
    first = leading_number(number)
    if first is not None:
        for scope in scopes:
            gap = (scope['leading'] - first).abs()
            point = centre(scope[gap == gap.min()]) if gap.min() <= 10 else None
            if point:
                return point, 'nearby'
    return None


def load_places(rows):
    wanted = {(text(r['voivodeship']).lower(), city_name(r['city'])) for _, r in rows.iterrows()}
    table = pq.read_table(CACHE_FILE)
    city = pc.utf8_lower(table['city'])
    table = table.filter(pc.is_in(city, value_set=pa.array(sorted({c for _, c in wanted}))))
    addresses = table.to_pandas()
    addresses['street'] = addresses['street'].fillna('')
    addresses['key'] = addresses['number'].map(number_key)
    addresses['leading'] = addresses['number'].map(leading_number)
    groups = addresses.groupby([addresses['voivodeship'].str.lower(), addresses['city'].str.lower()])
    return {key: group for key, group in groups if key in wanted}


def main():
    input_file = sys.argv[1]
    if not os.path.exists(CACHE_FILE):
        download_addresses()

    # Read everything as text, so that the other columns are written back unchanged
    df = pd.read_csv(input_file, sep=';', dtype=str)
    has_location = df['latitude'].notna() & df['longitude'].notna()

    if '--check' in sys.argv:
        rows = df[has_location].sample(min(1500, has_location.sum()), random_state=0)
        places = load_places(rows)
        distances = {'exact': [], 'nearby': []}
        for _, row in rows.iterrows():
            found = locate(row, places)
            if found:
                known = (float(row['latitude']), float(row['longitude']))
                distances[found[1]].append(distance_km(found[0], known))
        for kind, values in distances.items():
            values = pd.Series(values, dtype=float)
            print(f'{kind}: {len(values)} of {len(rows)}, median {values.median() * 1000:.0f} m, '
                  f'within 200 m {(values < 0.2).mean():.1%}, within 1 km {(values < 1).mean():.1%}')
        return

    missing = df[~has_location]
    places = load_places(missing)
    counts = {'exact': 0, 'nearby': 0}
    for i, row in missing.iterrows():
        found = locate(row, places)
        if found:
            (latitude, longitude), kind = found
            df.at[i, 'latitude'], df.at[i, 'longitude'] = f'{latitude:.6f}', f'{longitude:.6f}'
            counts[kind] += 1

    broken = df[df['latitude'].isna() | df['longitude'].isna()]
    df.to_csv(input_file, sep=';', index=False)
    broken.to_csv(input_file.replace('-enriched.csv', '-broken.csv'), sep=';', index=False)
    print(f'{len(missing)} rows without coordinates: {counts["exact"]} exact, {counts["nearby"]} at the closest '
          f'house number, {len(broken)} not found')


if __name__ == '__main__':
    main()
