import { useEffect, useState } from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import { Button } from "@mui/material";
import { FormatListBulleted } from "@mui/icons-material";

import FiltersBar from "../components/Filters/FiltersBar";
import MapComponent from "../components/MapComponent/MapComponent";
import ListComponent from "../components/ListComponent/ListComponent";
import Loader from "../components/Layout/Loader";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";

import { getLocations } from "../api/LocationsFetcher";

import { LocationResponse } from "../shared/nursery.interface";
import PathConstants from "../shared/pathConstants";

export default function MapPage() {
    const { voivodeship, city } = useParams<{ voivodeship: string | undefined, city: string | undefined }>();
    let title = `Wyszukiwarka Żłobków i Klubów Dziecięcych - widok mapy | ${import.meta.env.VITE_APP_NAME}`;
    if (voivodeship && city) {
        title = `Żłobek ${city.toLocaleUpperCase()}, ${voivodeship.toLocaleUpperCase()} - ` + title;
    }
    else if (voivodeship) {
        title = `Żłobki ${voivodeship.toLocaleUpperCase()} - ` + title;
    }

    const description = "Znajdź idealny żłobek dla dziecka w najlepszej cenie PLN na miesiąc. Sprawdź dostępność miejsc i dowiedz się, gdzie ich brak. Poznaj nazwy żłobków w okolicy.";
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;

    const [locations, setLocations] = useState<LocationResponse[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const locations = await getLocations();
            setLocations(locations);
        };

        fetchData().then(() => setIsLoading(false));
    }, []);

    return (
        <>
            <Metadata title={title} description={description} image={image} url={window.location.href} />
            <SplitView
                top={<FiltersBar defaultVoivodeship={voivodeship} defaultCity={city} />}
                content={<ListComponent defaultVoivodeship={voivodeship} defaultCity={city} />}
                map={
                    <>
                        {isLoading ? <Loader /> : <MapComponent locations={locations} />}
                        <Button
                            component={RouterLink}
                            to={PathConstants.HOME}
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
