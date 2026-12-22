import { useCallback } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { Button, Stack, Typography } from "@mui/material";

import MapPanel from "../components/MapComponent/MapPanel";
import Loader from "../components/Layout/Loader";
import LoadError from "../components/Layout/LoadError";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";
import InstitutionDetails from "../components/InstitutionDetails/InstitutionDetails";

import { isNotFound } from "../api/fetcher";
import { getInstitutionDetails, peekInstitutionDetails } from "../api/InstitutionsFetcher";
import PathConstants from "../shared/pathConstants";
import { getDetailsPath, getDetailsSeo, getDetailsStructuredData } from "../shared/seo";
import { useLoaded } from "../shared/useLoaded";

const NOT_FOUND_TEXT = 'Nie znaleziono placówki';

function NotFound() {
    return (
        <Stack alignItems="center" textAlign="center" gap={2} sx={{ px: 2, py: 10 }}>
            <Typography variant="h1">{NOT_FOUND_TEXT}</Typography>
            <Typography color="text.secondary">Mogła zostać usunięta z rejestru.</Typography>
            <Button variant="contained" component={RouterLink} to={PathConstants.HOME}>Przejdź do listy</Button>
        </Stack>
    );
}

export default function InstitutionDetailsPage() {
    const { id } = useParams<{ id: string }>();
    const loadInstitution = useCallback(() => getInstitutionDetails(parseInt(id ?? "")), [id]);
    const { data: institution, error, retry } = useLoaded(loadInstitution, () => peekInstitutionDetails(parseInt(id ?? "")));
    const isMissing = isNotFound(error);

    const { title, description } = institution ? getDetailsSeo(institution) : {
        title: isMissing ? `${NOT_FOUND_TEXT} | ${import.meta.env.VITE_APP_NAME}` : import.meta.env.VITE_APP_NAME,
        description: undefined,
    };
    const image = institution?.institutionType === 'NURSERY' ? '/images/nursery-placeholder.jpg' : '/images/child-club-placeholder.jpg';

    let content = <Loader />;
    if (institution) {
        content = <InstitutionDetails {...institution} />;
    } else if (error) {
        content = isMissing ? <NotFound /> : <LoadError onRetry={retry} />;
    }

    return (
        <>
            <Metadata
                title={title}
                description={description}
                image={image}
                noIndex={isMissing}
                canonicalPath={institution && getDetailsPath(institution.id)}
                structuredData={institution && getDetailsStructuredData(institution)}
            />
            <SplitView
                content={content}
                map={<MapPanel />}
                mobileView="content"
            />
        </>
    );
}
