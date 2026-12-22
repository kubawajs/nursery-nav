import { useCallback, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Button, Stack, Typography } from "@mui/material";

import MapPanel from "../components/MapComponent/MapPanel";
import Loader from "../components/Layout/Loader";
import LoadError from "../components/Layout/LoadError";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";
import InstitutionDetails from "../components/InstitutionDetails/InstitutionDetails";

import { isNotFound } from "../api/fetcher";
import { getInstitutionDetails } from "../api/InstitutionsFetcher";
import { Institution } from "../shared/nursery.interface";
import PathConstants from "../shared/pathConstants";
import { useLoaded } from "../shared/useLoaded";

const NOT_FOUND_TEXT = 'Nie znaleziono placówki';

function NotFound() {
    return (
        <Stack alignItems="center" textAlign="center" gap={2} sx={{ px: 2, py: 10 }}>
            <Typography variant="h1">{NOT_FOUND_TEXT}</Typography>
            <Typography color="text.secondary">Mogła zostać usunięta z rejestru.</Typography>
            <Button variant="contained" href={PathConstants.HOME}>Przejdź do listy</Button>
        </Stack>
    );
}

function getTitle(institution: Institution | undefined, isMissing: boolean) {
    if (institution) {
        return `${institution.name.trim()} - ${institution.address.city} (${institution.address.voivodeship})`;
    }
    return isMissing ? `${NOT_FOUND_TEXT} | ${import.meta.env.VITE_APP_NAME}` : import.meta.env.VITE_APP_NAME;
}

export default function InstitutionDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const loadInstitution = useCallback(() => getInstitutionDetails(parseInt(id ?? "")), [id]);
    const { data: institution, error, retry } = useLoaded(loadInstitution);
    const isMissing = isNotFound(error);

    // On phones the whole page scrolls, so don't start where the list was
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    const title = getTitle(institution, isMissing);
    const description = `Informacje o placówce wraz z lokalizacją na mapie - ${title}`;
    const image = institution?.institutionType === 'NURSERY' ? '/images/nursery-placeholder.jpg' : '/images/child-club-placeholder.jpg';

    let content = <Loader />;
    if (institution) {
        content = <InstitutionDetails {...institution} />;
    } else if (error) {
        content = isMissing ? <NotFound /> : <LoadError onRetry={retry} />;
    }

    return (
        <>
            <Metadata title={title} description={description} image={image} url={title} />
            <SplitView
                content={content}
                map={<MapPanel />}
                mobileView="content"
            />
        </>
    );
}
