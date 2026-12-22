import { Breadcrumbs, Typography, Button, Stack, Link } from "@mui/material";
import { ArrowBackIosNew } from "@mui/icons-material";
import { Institution } from "../../shared/nursery.interface";
import { Link as RouterLink, createSearchParams, generatePath, useNavigate } from "react-router-dom";
import PathConstants from "../../shared/pathConstants";
import { formatCity } from "../../shared/format";

export default function InstitutionDetailsTop(institution: Institution) {
    const navigate = useNavigate();
    const { voivodeship, county, city } = institution.address;
    const cityName = formatCity(city);

    const handleBackButton = () => {
        if (window.history?.length && window.history.length > 2) {
            navigate(-1);
        } else {
            navigate(PathConstants.HOME, { replace: true });
        }
    };

    return (
        <Stack direction="row" flexWrap="wrap" justifyContent="space-between" alignItems="center" columnGap={2}>
            <Button startIcon={<ArrowBackIosNew sx={{ fontSize: '0.875rem !important' }} />} onClick={handleBackButton} sx={{ ml: -1.5 }}>
                Wróć do listy
            </Button>
            <Breadcrumbs aria-label="Lokalizacja" sx={{ fontSize: '0.875rem' }}>
                <Link component={RouterLink} to={generatePath(PathConstants.INSTITUTION_BY_VOIVODESHIP, { voivodeship })} color="inherit" textTransform="lowercase">{voivodeship}</Link>
                <Typography fontSize="inherit">{county}</Typography>
                <Link component={RouterLink} to={{ pathname: PathConstants.HOME, search: createSearchParams({ city: cityName, voivodeship }).toString() }}>{cityName}</Link>
            </Breadcrumbs>
        </Stack>
    );
}
