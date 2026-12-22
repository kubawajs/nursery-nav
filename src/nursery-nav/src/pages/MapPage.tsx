import { Link as RouterLink } from "react-router-dom";
import { Button } from "@mui/material";
import { FormatListBulleted } from "@mui/icons-material";

import FiltersBar from "../components/Filters/FiltersBar";
import MapPanel from "../components/MapComponent/MapPanel";
import ListComponent from "../components/ListComponent/ListComponent";
import ListHeader from "../components/ListComponent/ListHeader";
import LoadError from "../components/Layout/LoadError";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";

import { useInstitutionParams } from "../shared/useInstitutionParams";
import { useMapFilter } from "../shared/useMapFilter";
import PathConstants from "../shared/pathConstants";
import { getListPath, getListSeo } from "../shared/seo";

export default function MapPage() {
    const { params } = useInstitutionParams();
    const { error, retry } = useMapFilter();

    const title = `Wyszukiwarka Żłobków i Klubów Dziecięcych - widok mapy | ${import.meta.env.VITE_APP_NAME}`;
    const description = "Znajdź idealny żłobek dla dziecka w najlepszej cenie PLN na miesiąc. Sprawdź dostępność miejsc i dowiedz się, gdzie ich brak. Poznaj nazwy żłobków w okolicy.";
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;

    const voivodeship = params.get('voivodeship') ?? undefined;
    const city = params.get('city') ?? undefined;
    // The map of a region or city shows the same institutions as its list
    const canonicalPath = voivodeship ? getListPath(voivodeship, city) : PathConstants.MAP;

    return (
        <>
            <Metadata title={title} description={description} image={image} canonicalPath={canonicalPath} />
            <SplitView
                top={<FiltersBar />}
                content={<ListComponent header={<ListHeader heading={getListSeo(voivodeship, city).heading} />} />}
                map={
                    <>
                        {error ? <LoadError onRetry={retry} /> : <MapPanel />}
                        <Button
                            component={RouterLink}
                            to={{ pathname: PathConstants.HOME, search: params.toString() }}
                            variant="contained"
                            startIcon={<FormatListBulleted />}
                            sx={{
                                display: { md: 'none' },
                                position: 'absolute',
                                bottom: 32,
                                left: '50%',
                                transform: 'translateX(-50%)',
                                zIndex: 1000,
                                minHeight: 50,
                                px: 3,
                                borderRadius: '25px',
                                fontSize: '1rem',
                                boxShadow: '0 6px 20px rgba(20, 26, 46, 0.35)'
                            }}
                        >
                            Lista
                        </Button>
                    </>
                }
                mobileView="map"
            />
        </>
    );
}
