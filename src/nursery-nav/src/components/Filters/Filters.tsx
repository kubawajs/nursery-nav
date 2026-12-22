import { Autocomplete, TextField, ToggleButton, ToggleButtonGroup } from "@mui/material";
import { useSearchParams } from "react-router-dom";

import { getCitiesResponse } from "../../api/CitiesFetcher";
import { InstitutionType } from "../../shared/nursery.interface";

interface FiltersProps {
    defaultVoivodeship?: string;
    defaultCity?: string;
    citiesResponse?: getCitiesResponse[];
}

interface City {
    city: string;
    voivodeship: string;
}

const voivodeships = [
    'DOLNOŚLĄSKIE',
    'KUJAWSKO-POMORSKIE',
    'LUBELSKIE',
    'LUBUSKIE',
    'ŁÓDZKIE',
    'MAŁOPOLSKIE',
    'MAZOWIECKIE',
    'OPOLSKIE',
    'PODKARPACKIE',
    'PODLASKIE',
    'POMORSKIE',
    'ŚLĄSKIE',
    'ŚWIĘTOKRZYSKIE',
    'WARMIŃSKO-MAZURSKIE',
    'WIELKOPOLSKIE',
    'ZACHODNIOPOMORSKIE',
] as const;

export default function Filters({ defaultVoivodeship, defaultCity, citiesResponse }: FiltersProps) {
    const [searchParams, setSearchParams] = useSearchParams();

    const citiesSource = Array.isArray(citiesResponse) ? citiesResponse : [];

    const cities = citiesSource
        .reduce<City[]>((uniqueCities, { city, voivodeship }) => {
            // Check if city exists and if it's already in the uniqueCities array
            if (city && !uniqueCities.some(c => c.city === city)) {
                // If not, add the city to the uniqueCities array
                uniqueCities.push({ city, voivodeship });
            }
            return uniqueCities;
        }, []);

    const handleInstitutionTypeFilter = (value: string | null) => {
        // The group sends null when the selected button is pressed again
        if (!value) {
            return;
        }
        value === 'ALL' ? searchParams.delete('insType') : searchParams.set('insType', value);
        setSearchParams(searchParams);
    }

    return (
        <>
            {!defaultCity &&
                <Autocomplete
                    id="cityFilter"
                    options={cities.filter(city =>
                        (defaultVoivodeship && city.voivodeship === defaultVoivodeship) ||
                        (!defaultVoivodeship && (!searchParams.get('voivodeship') || city.voivodeship === searchParams.get('voivodeship'))))?.map(city => city.city) || []}
                    value={searchParams.get('city') || null}
                    onChange={(_event, value) => {
                        if (!value && searchParams.has('city')) {
                            searchParams.delete('city');
                        }
                        else if (value) {
                            searchParams.set('city', value);
                            searchParams.set('voivodeship', cities.find(city => city.city === value)?.voivodeship || '');
                        }
                        setSearchParams(searchParams);
                    }}
                    renderInput={(params) => <TextField {...params} label="Miasto" />}
                    size="small"
                    sx={{ flex: { md: '1 1 160px' } }}
                />
            }

            {!defaultVoivodeship &&
                <Autocomplete
                    id="voivodeshipFilter"
                    options={voivodeships || []}
                    value={searchParams.get('voivodeship') || null}
                    onChange={(_event, value) => {
                        if (!value && searchParams.has('voivodeship')) {
                            searchParams.delete('voivodeship');
                        }
                        else if (value) {
                            searchParams.set('voivodeship', value);
                        }
                        setSearchParams(searchParams);
                    }}
                    renderInput={(params) => <TextField {...params} label="Województwo" />}
                    size="small"
                    sx={{ flex: { md: '1 1 160px' } }}
                />
            }

            <ToggleButtonGroup
                exclusive
                aria-label="Typ placówki"
                value={searchParams.get('insType') || 'ALL'}
                onChange={(_event, value) => handleInstitutionTypeFilter(value)}
                sx={{ '& .MuiToggleButton-root': { flex: { xs: 1, md: 'none' } } }}
            >
                <ToggleButton value="ALL">Wszystkie</ToggleButton>
                <ToggleButton value={InstitutionType.NURSERY}>Żłobki</ToggleButton>
                <ToggleButton value={InstitutionType.CHILDCLUB}>Kluby dziecięce</ToggleButton>
            </ToggleButtonGroup>
        </>
    );
}
