import os
import sys
import pandas as pd
import requests

# Without a key, rows that still have no coordinates are left empty and listed in the -broken file
api_key = os.environ.get('GOOGLE_MAPS_API_KEY', '')

def get_coordinates(address):
    base_url = "https://maps.googleapis.com/maps/api/geocode/json"
    
    # Prepare parameters for the API request
    params = {
        'address': address,
        'key': api_key,
    }

    try:
        # Make the API request
        response = requests.get(base_url, params=params)
        data = response.json()

        # Check if the request was successful
        if data['status'] == 'OK':
            # Extract latitude and longitude from the response
            location = data['results'][0]['geometry']['location']
            latitude = location['lat']
            longitude = location['lng']
            
            return latitude, longitude
        else:
            print(f"Error: {data['status']}")
            return None
    except Exception as e:
        print(f"Error: {str(e)}")
        return None

# Read the input file
input_file = sys.argv[1]
df = pd.read_csv(input_file, sep=';')
print(f"Loaded input file with {len(df)} rows")

# Replace column names with the ones from the mapping file with format 'old_name;new_name'
mapping_file = sys.argv[2]
mapping = pd.read_csv(mapping_file, sep=';')
print(f"Loaded mapping file with {len(mapping)} rows")

for i in range(len(mapping)):
    old_name = mapping.at[i, 'old_name']
    new_name = mapping.at[i, 'new_name']
    df.rename(columns={old_name: new_name}, inplace=True)

print("Replaced column names")

# Split the geolocation column (longitude first) into separate columns if it contains a value.
# The register uses several separators, e.g. '20.5;49.6' and '15.09;;;52.05;]'
coordinates = df['geolocation'].astype(str).str.extract(r'^\s*(\d+(?:\.\d+)?)[;,\s]+(\d+(?:\.\d+)?)')
df['longitude'] = pd.to_numeric(coordinates[0], errors='coerce')
df['latitude'] = pd.to_numeric(coordinates[1], errors='coerce')
print("Split geolocation column where possible")

def address_key(row):
    # The register adds a type to some city names over time, e.g. 'Gostyń' -> 'Gostyń, miasto'
    city = str(row['city']).removesuffix(', miasto').removesuffix(', wieś')
    parts = [row['voivodeship'], city, row['street'], row['houseNumber']]
    return tuple('' if pd.isna(part) else str(part).strip().lower() for part in parts)

# Reuse coordinates from a previous enriched file when the address of the institution has not changed
if len(sys.argv) > 3:
    previous = pd.read_csv(sys.argv[3], sep=';').dropna(subset=['latitude', 'longitude'])
    known = {(row['id'], address_key(row)): (row['latitude'], row['longitude']) for _, row in previous.iterrows()}
    reused = 0
    for i in df.index[df['latitude'].isna() | df['longitude'].isna()]:
        location = known.get((df.at[i, 'id'], address_key(df.loc[i])))
        if location:
            df.at[i, 'latitude'], df.at[i, 'longitude'] = location
            reused += 1
    print(f"Reused coordinates for {reused} rows")

# Get coordinates for rows where latitude or longitude is still missing
missing = df.index[df['latitude'].isna() | df['longitude'].isna()]
print(f"{len(missing)} rows without coordinates")
broken_rows = []
for i in missing:
    address = f"{df.at[i, 'voivodeship']} > {df.at[i, 'county']} > {df.at[i, 'city']} > {df.at[i, 'street']} {df.at[i, 'houseNumber']}"
    lat, lon = (get_coordinates(address) if api_key else None) or (None, None)

    if lat is not None and lon is not None:
        df.at[i, 'latitude'] = lat
        df.at[i, 'longitude'] = lon
    else:
        broken_rows.append(df.loc[i])

df.to_csv(input_file.replace('.csv', '-enriched.csv'), sep=';', index=False)
pd.DataFrame(broken_rows).to_csv(input_file.replace('.csv', '-broken.csv'), sep=';', index=False)
print("End")