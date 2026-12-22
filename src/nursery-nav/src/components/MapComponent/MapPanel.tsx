import { Suspense, lazy, useEffect } from 'react';

import Loader from '../Layout/Loader';
import LoadError from '../Layout/LoadError';
import { getLocations } from '../../api/LocationsFetcher';
import { useLoaded } from '../../shared/useLoaded';

// The map library is large, and phones do not need it for the list
const loadMap = () => import('./MapComponent');
const MapComponent = lazy(loadMap);

export default function MapPanel() {
	useEffect(() => {
		// Download the map together with the locations, not after them
		loadMap();
	}, []);
	const { data: locations, error, retry } = useLoaded(getLocations);

	if (error) {
		return <LoadError onRetry={retry} />;
	}
	return (
		<Suspense fallback={<Loader />}>
			{locations ? <MapComponent locations={locations} /> : <Loader />}
		</Suspense>
	);
}
