import { Navigate, useLocation, useParams } from "react-router-dom";

import ListComponent from "../components/ListComponent/ListComponent";
import ListHeader from "../components/ListComponent/ListHeader";
import MapPanel from "../components/MapComponent/MapPanel";
import FiltersBar from "../components/Filters/FiltersBar";
import SplitView from "../components/Layout/SplitView";
import Metadata from "../components/Metadata/Metadata";

import { getListPath, getListSeo, getListStructuredData } from "../shared/seo";
import { PAGE_SIZE, useInstitutionParams } from "../shared/useInstitutionParams";
import { useMapFilter } from "../shared/useMapFilter";

export default function ListPage() {
    const { voivodeship, city } = useParams<{
        voivodeship: string | undefined;
        city: string | undefined;
    }>();
    const { search } = useLocation();
    const { params, page } = useInstitutionParams();
    const { ids } = useMapFilter();

    // Regions and cities have one address, in capitals
    if ([voivodeship, city].some((name) => name && name !== name.toLocaleUpperCase('pl'))) {
        return <Navigate to={{ pathname: getListPath(voivodeship, city, page), search }} replace />;
    }

    const { title, description, heading, summary } = getListSeo(voivodeship, city, page);
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;
    // Filters on the home page can show the same list as a region or a city
    const canonicalPath = voivodeship
        ? getListPath(voivodeship, city, page)
        : getListPath(params.get('voivodeship'), params.get('city'));
    // Made-up places and page numbers past the end have nothing to show
    const isEmpty = !!voivodeship && !!ids && ids.length <= (page - 1) * PAGE_SIZE;

    return (
        <>
            <Metadata
                title={title}
                description={description}
                image={image}
                canonicalPath={canonicalPath}
                noIndex={isEmpty}
                structuredData={getListStructuredData(voivodeship, city)}
            />
            <SplitView
                top={<FiltersBar defaultVoivodeship={voivodeship} defaultCity={city} />}
                content={<ListComponent header={<ListHeader heading={heading} summary={summary} voivodeship={voivodeship} city={city} />} />}
                map={<MapPanel />}
                mobileView="content"
            />
        </>
    );
}
