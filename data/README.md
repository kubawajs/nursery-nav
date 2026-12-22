# Data source for application

## Data

[Rejestr Żłobków - lista instytucji - dane.gov.pl](https://dane.gov.pl/pl/dataset/2106/resource/55499/table).
License: [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/legalcode.pl)

## enrich-data.py

Script that enriches the original data with geolocalization data from Google GeoCoding API and splits address into separate columns.

### Run script

```bash
python enrich-data.py file-name.csv column-name-mapping.txt [previous-file-enriched.csv]
```

With a previous enriched file, coordinates are reused for institutions whose address has not changed. The remaining gaps are filled by Google when the `GOOGLE_MAPS_API_KEY` environment variable is set, or by `geocode.py` without a key. Rows left without coordinates are listed in a `-broken.csv` file.

## geocode.py

Script that fills in the coordinates still missing in the enriched file, without an API key. It downloads the official Polish address points once ([Overture Maps](https://overturemaps.org), about 8.6 million addresses, public domain) into `data/.cache` and matches the addresses offline. Delete `data/.cache` to get a newer release.

### Run script

```bash
pip install pandas pyarrow
python geocode.py file-name-enriched.csv
```

Add `--check` to compare the results with the coordinates already in the file instead of changing it. Institutions that are not found have no pin on the map and are listed in a `-broken.csv` file.

## convert-data-json.py

Script that converts data from CSV into JSON file with given structure:

```json
[
    {
        "institutionType": "NURSERY",
        "name": "Nursery School 1",
        "website": "www.nursery.com",
        "email": "nursery@nurseryschool.com",
        "phone": "123456789",
        "capacity": 37,
        "kidsEnrolled": 21,
        "basicPricePerMonth": 1000,
        "extendedStayOver10H": null,
        "basicPricePerHour": null,
        "foodPricePerMonth": null,
        "foodPricePerDay": 15.0,
        "discounts": [
            "Wielodzietność/Karta Dużej Rodziny: 10.0%"
        ],
        "openingHours": "Godziny pracy: Poniedziałek, Wtorek, Środa, Czwartek, Piątek 6:30-17:30",
        "isAdaptedToDisabledChildren": true,
        "operatingEntity": {
            "name": "Nursery School Ltd",
            "address": null,
            "nip": "7312340378",
            "regon": "120069696",
            "regNoPosition": "2137/P",
            "website": "http://www.nursery.com/"
        },
        "businessActivitySuspended": false,
        "address": {
            "voivodeship": "MAŁOPOLSKIE",
            "county": "Kraków",
            "city": "Kraków",
            "fullAddress": "Kraków Random 480",
            "pin": {
                "latitude": 49.64,
                "longitude": 20.50
            }
        }
    },
    ...
]
```

### Run script

```bash
python convert-to-json.py file-name-enriched.csv
```

It also writes a `-cities.json` file with the content of the `cities` collection.

## Load the data into MongoDB

`--drop` replaces the whole collection, so back up the database with `mongodump` first. The API creates the indexes again when it starts.

```bash
mongoimport --uri "$MONGODB_URI" --collection institutions --drop --jsonArray file-name-enriched.json
mongoimport --uri "$MONGODB_URI" --collection cities --drop --jsonArray file-name-enriched-cities.json
```

Then redeploy the API in Vercel, because it serves cached results until then. Each deployment starts with empty Redis and CDN caches. This needs **Enable access to System Environment Variables** in the API project's Vercel settings; without it, clear the Redis cache by hand. Set `VITE_APP_DATA_SOURCE_UPDATE_DATE` in the frontend to the date of the new data.

## compare-data.py

Script that compares two CSV files with data source and produces diff file.

### Run script

```bash
python compare-data.py file1.csv file2.csv
```

## Pages and sitemap for search engines

The frontend's build reads the newest `*-enriched.json` file from this folder (by the date in its name). It writes `sitemap.xml` and a ready-made HTML page for each region, city and institution, see `src/nursery-nav/prerender`. So commit the new data file and deploy the frontend each time the database changes. An institution that is missing from the file still opens, but with the status 404, so search engines skip it.
