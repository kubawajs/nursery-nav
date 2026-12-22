import { Badge, Box, IconButton } from "@mui/material";
import { Close, FilterList } from "@mui/icons-material";
import { useContext, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import Filters from "./Filters";
import CityQuickFilters from "./CityQuickFilter";
import NameSearch from "./NameSearch";
import { InstitutionContext } from "../Layout/Layout";
import { getCitiesResponse } from "../../api/CitiesFetcher";

interface FiltersBarProps {
    defaultVoivodeship?: string;
    defaultCity?: string;
    citiesResponse?: getCitiesResponse[];
}

export default function FiltersBar({ defaultVoivodeship, defaultCity, citiesResponse }: FiltersBarProps) {
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [searchParams] = useSearchParams();
    const { institutionIds } = useContext(InstitutionContext);

    const activeFilters = ['city', 'voivodeship', 'insType'].filter(name => searchParams.has(name)).length;

    useEffect(() => {
        setIsExpanded(false);
    }, [institutionIds]);

    return (
        <Box
            component="section"
            aria-label="Filtry"
            sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 1.5,
                px: { xs: 2, md: 3 },
                py: 1.75,
                bgcolor: 'background.paper',
                borderBottom: 1,
                borderColor: 'divider',
            }}
        >
            <Box sx={{ flex: { xs: '1 1 0', md: '2 1 240px' }, minWidth: 0 }}>
                <NameSearch />
            </Box>
            <IconButton
                aria-label={isExpanded ? 'Zamknij filtry' : 'Pokaż filtry'}
                aria-expanded={isExpanded}
                onClick={() => setIsExpanded(!isExpanded)}
                sx={{
                    display: { md: 'none' },
                    width: 48,
                    height: 48,
                    borderRadius: 1,
                    bgcolor: 'primary.light',
                    color: 'primary.main',
                }}
            >
                <Badge color="secondary" badgeContent={isExpanded ? 0 : activeFilters}>
                    {isExpanded ? <Close /> : <FilterList />}
                </Badge>
            </IconButton>
            <Box sx={{ display: { xs: isExpanded ? 'flex' : 'none', md: 'contents' }, flexDirection: 'column', gap: 1.5, width: '100%' }}>
                <Filters defaultVoivodeship={defaultVoivodeship} defaultCity={defaultCity} citiesResponse={citiesResponse} />
                <Box component="nav" aria-label="Miasta" sx={{ display: { md: 'none' }, color: 'primary.main' }}>
                    <CityQuickFilters />
                </Box>
            </Box>
        </Box>
    );
}
