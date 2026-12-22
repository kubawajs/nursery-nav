import { useMemo } from "react";
import { Autocomplete, TextField, ToggleButton, ToggleButtonGroup, Typography, createFilterOptions } from "@mui/material";
import { useSearchParams } from "react-router-dom";

import { getCities } from "../../api/CitiesFetcher";
import { formatCity } from "../../shared/format";
import { InstitutionType } from "../../shared/nursery.interface";
import { useInstitutionParams } from "../../shared/useInstitutionParams";
import { useLoaded } from "../../shared/useLoaded";

interface FiltersProps {
    defaultVoivodeship?: string;
    defaultCity?: string;
}

interface City {
    name: string;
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
];

// Showing all 2,800 cities at once makes the menu slow to open
const filterCities = createFilterOptions<City>({ limit: 100 });

export default function Filters({ defaultVoivodeship, defaultCity }: FiltersProps) {
    const [searchParams, setSearchParams] = useSearchParams();
    const { params } = useInstitutionParams();
    const { data: allCities } = useLoaded(getCities);

    const selectedVoivodeship = params.get('voivodeship');
    const selectedCity = params.get('city');

    // The same city can be registered as "Gdańsk" and "Gdańsk, miasto", so keep one of them
    const cities = useMemo(() => {
        const citiesByKey = new Map<string, City>();
        allCities?.forEach(({ city, voivodeship }) => {
            const name = formatCity(city);
            if (name && (!selectedVoivodeship || voivodeship === selectedVoivodeship)) {
                citiesByKey.set(`${name}|${voivodeship}`, { name, voivodeship });
            }
        });
        return [...citiesByKey.values()];
    }, [allCities, selectedVoivodeship]);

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
                    options={cities}
                    filterOptions={filterCities}
                    getOptionLabel={({ name }) => name}
                    getOptionKey={({ name, voivodeship }) => `${name}|${voivodeship}`}
                    isOptionEqualToValue={(option, value) => option.name === value.name && option.voivodeship === value.voivodeship}
                    renderOption={({ key, ...props }, { name, voivodeship }) => (
                        <li key={key} {...props}>
                            {name}
                            {!selectedVoivodeship && (
                                <Typography component="span" variant="body2" color="text.secondary" textTransform="lowercase" ml={1}>{voivodeship}</Typography>
                            )}
                        </li>
                    )}
                    value={selectedCity ? { name: formatCity(selectedCity), voivodeship: selectedVoivodeship ?? '' } : null}
                    onChange={(_event, value) => {
                        if (value) {
                            searchParams.set('city', value.name);
                            searchParams.set('voivodeship', value.voivodeship);
                        } else {
                            searchParams.delete('city');
                        }
                        setSearchParams(searchParams);
                    }}
                    noOptionsText="Brak wyników"
                    renderInput={(inputParams) => <TextField {...inputParams} label="Miasto" />}
                    size="small"
                    sx={{ flex: { md: '1 1 160px' } }}
                />
            }

            {!defaultVoivodeship &&
                <Autocomplete
                    id="voivodeshipFilter"
                    options={voivodeships}
                    value={selectedVoivodeship}
                    onChange={(_event, value) => {
                        if (value) {
                            searchParams.set('voivodeship', value);
                        } else {
                            searchParams.delete('voivodeship');
                        }
                        // The chosen city lies in the previous voivodeship
                        searchParams.delete('city');
                        setSearchParams(searchParams);
                    }}
                    noOptionsText="Brak wyników"
                    renderInput={(inputParams) => <TextField {...inputParams} label="Województwo" />}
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
