import { useParams } from "react-router-dom";

import ListComponent from "../components/ListComponent/ListComponent";
import MapPanel from "../components/MapComponent/MapPanel";
import FiltersBar from "../components/Filters/FiltersBar";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";

import { useMapFilter } from "../shared/useMapFilter";

export default function ListPage() {
    const { voivodeship, city } = useParams<{
        voivodeship: string | undefined;
        city: string | undefined;
    }>();
    useMapFilter();

    const title = getTitle(voivodeship, city);
    const description =
        "Znajdź idealny żłobek dla dziecka w najlepszej cenie PLN na miesiąc. Sprawdź dostępność miejsc i dowiedz się, gdzie ich brak. Poznaj nazwy żłobków w okolicy.";
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;

    return (
        <>
            <Metadata title={title} description={description} image={image} url={window.location.href} />
            <SplitView
                top={<FiltersBar defaultVoivodeship={voivodeship} defaultCity={city} />}
                content={<ListComponent />}
                map={<MapPanel />}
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
