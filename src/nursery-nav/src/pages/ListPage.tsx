import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import ListComponent from "../components/ListComponent/ListComponent";
import MapComponent from "../components/MapComponent/MapComponent";
import FiltersBar from "../components/Filters/FiltersBar";
import Loader from "../components/Layout/Loader";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";

import { getLocations } from "../api/LocationsFetcher";
import { getCities, getCitiesResponse } from "../api/CitiesFetcher";

import { LocationResponse } from "../shared/nursery.interface";

export default function ListPage() {
    const { voivodeship, city } = useParams<{
        voivodeship: string | undefined;
        city: string | undefined;
    }>();

    const [locations, setLocations] = useState<LocationResponse[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [cities, setCities] = useState<getCitiesResponse[]>();

    useEffect(() => {
        const fetchLocations = async () => {
            const locations = await getLocations();
            setLocations(locations);
        };

        const fetchCities = async () => {
            const cities = await getCities();
            setCities(cities);
        };

        Promise.all([fetchLocations(), fetchCities()]).then(() => setIsLoading(false));
    }, []);

    const title = getTitle(voivodeship, city);
    const description =
        "Znajdź idealny żłobek dla dziecka w najlepszej cenie PLN na miesiąc. Sprawdź dostępność miejsc i dowiedz się, gdzie ich brak. Poznaj nazwy żłobków w okolicy.";
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;

    return (
        <>
            <Metadata title={title} description={description} image={image} url={window.location.href} />
            <SplitView
                top={<FiltersBar defaultVoivodeship={voivodeship} defaultCity={city} citiesResponse={cities} />}
                content={<ListComponent defaultVoivodeship={voivodeship} defaultCity={city} />}
                map={isLoading ? <Loader /> : <MapComponent locations={locations} />}
                mobileView="content"
            />
        </>
    );
}

function getTitle(voivodeship: string | undefined, city: string | undefined) {
    let title = `Darmowa Wyszukiwarka Żłobków i Klubów Dziecięcych | ${import.meta.env.VITE_APP_NAME}`;
    if (voivodeship && city) {
        title = `Żłobek ${city.toLocaleUpperCase()}, ${voivodeship.toLocaleUpperCase()} - ` + title;
    } else if (voivodeship) {
        title = `Żłobki ${voivodeship.toLocaleUpperCase()} - ` + title;
    }
    return title;
}
