import { Button, Stack } from "@mui/material";
import { Link as RouterLink, generatePath, useLocation } from "react-router-dom";
import PathConstants from "../../shared/pathConstants";

const majorCities = [
    ['Poznań', 'WIELKOPOLSKIE'],
    ['Wrocław', 'DOLNOŚLĄSKIE'],
    ['Gdańsk', 'POMORSKIE'],
    ['Kraków', 'MAŁOPOLSKIE'],
    ['Warszawa', 'MAZOWIECKIE'],
    ['Łódź', 'ŁÓDZKIE'],
];

export default function CityQuickFilters() {
    const { pathname } = useLocation();
    const currentPath = decodeURI(pathname);

    return (
        <Stack direction='row' flexWrap='wrap' useFlexGap spacing={0.5}>
            {majorCities.map(([cityName, voivodeship]) => {
                const path = generatePath(PathConstants.INSTITUTION_BY_CITY, { voivodeship, city: cityName.toUpperCase() });
                const isCurrent = decodeURI(path) === currentPath;
                return (
                    <Button
                        key={cityName}
                        component={RouterLink}
                        to={path}
                        color="inherit"
                        aria-current={isCurrent ? 'page' : undefined}
                        sx={{
                            fontSize: '0.9375rem',
                            px: 1.75,
                            bgcolor: isCurrent ? { xs: 'primary.light', md: 'rgba(255, 255, 255, 0.16)' } : undefined
                        }}
                    >
                        {cityName}
                    </Button>
                );
            })}
        </Stack>
    );
}
