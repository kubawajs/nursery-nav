import { useContext, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { useParams } from 'react-router-dom';

import MarkerLayer from './MarkerLayer';
import { InstitutionContext } from '../Layout/Layout';
import { LocationResponse } from '../../shared/nursery.interface';

import './MapComponent.css';

interface MapComponentProps {
	locations: LocationResponse[];
}

const NO_IDS: number[] = [];

const attributionText = 'Powered by <a href="https://www.geoapify.com/" target="_blank">Geoapify</a> | <a href="https://openmaptiles.org/" target="_blank">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a> contributors';
const mapUrl = `https://maps.geoapify.com/v1/tile/positron/{z}/{x}/{y}.png?apiKey=${import.meta.env.VITE_APP_GEOAPIFY_API_KEY}`;

function useVisibleLocations(locations: LocationResponse[], institutionIds: number[] | null | undefined) {
	return useMemo(() => {
		const matchingIds = institutionIds && new Set(institutionIds);
		return locations.filter(({ id, latitude, longitude }) =>
			latitude != null && longitude != null && (!matchingIds || matchingIds.has(id))
		);
	}, [locations, institutionIds]);
}

function FocusSelected({ latitude, longitude }: { latitude: number, longitude: number }) {
	const map = useMap();

	useEffect(() => {
		map.setView([latitude, longitude], 16, { animate: true });
	}, [map, latitude, longitude]);

	return null;
}

function FitFiltered({ locations }: { locations: LocationResponse[] }) {
	const map = useMap();

	useEffect(() => {
		if (locations.length > 0) {
			map.fitBounds(locations.map(({ latitude, longitude }) => [latitude, longitude]), { padding: [48, 48], maxZoom: 15 });
		}
	}, [map, locations]);

	return null;
}

export default function MapComponent({ locations }: MapComponentProps) {
	const { institutionIds } = useContext(InstitutionContext);
	const { id } = useParams();
	const selectedLocation = useMemo(() => id ? locations.find((location) => location.id === parseInt(id)) : undefined, [id, locations]);
	// Until the filters are known, the list pages show no pins. A details page opened directly has no filters.
	const visibleLocations = useVisibleLocations(locations, institutionIds === undefined && !id ? NO_IDS : institutionIds);

	return (
		<MapContainer
			preferCanvas={true}
			center={[52.1, 19.14]}
			zoom={window.innerWidth < 600 ? 6 : 7}
			scrollWheelZoom={true}
			zoomControl={false}
			style={{ position: 'absolute', inset: 0, background: 'transparent' }}
		>
			<TileLayer attribution={attributionText} url={mapUrl} maxZoom={20} />
			{selectedLocation?.latitude != null && selectedLocation?.longitude != null && (
				<FocusSelected latitude={selectedLocation.latitude} longitude={selectedLocation.longitude} />
			)}
			{!id && institutionIds && <FitFiltered locations={visibleLocations} />}
			<MarkerLayer locations={visibleLocations} selectedLocation={selectedLocation} />
		</MapContainer>
	);
}
