import MapComponent from './MapComponent';
import Loader from '../Layout/Loader';
import LoadError from '../Layout/LoadError';
import { getLocations } from '../../api/LocationsFetcher';
import { useLoaded } from '../../shared/useLoaded';

export default function MapPanel() {
	const { data: locations, error, retry } = useLoaded(getLocations);

	if (error) {
		return <LoadError onRetry={retry} />;
	}
	return locations ? <MapComponent locations={locations} /> : <Loader />;
}
