import { useContext, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import { useParams } from 'react-router-dom';

import MarkerClusterGroup from 'react-leaflet-cluster'

import MapPin from '../MapPin/MapPin';
import { InstitutionContext } from '../Layout/Layout';
import { LocationResponse } from '../../shared/nursery.interface';

import './MapComponent.css';

interface MapComponentProps {
	locations: LocationResponse[];
}

const attributionText = 'Powered by <a href="https://www.geoapify.com/" target="_blank">Geoapify</a> | <a href="https://openmaptiles.org/" target="_blank">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a> contributors';
const mapUrl = `https://maps.geoapify.com/v1/tile/positron/{z}/{x}/{y}.png?apiKey=${import.meta.env.VITE_APP_GEOAPIFY_API_KEY}`;

function useFilteredLocations(locations: LocationResponse[], institutionIds: number[]) {
	return useMemo(() => {
		const locs = Array.isArray(locations) ? locations : [];
		const idsArr = Array.isArray(institutionIds) ? institutionIds : [];

		if (idsArr.length === 0) {
			return locs;
		}

		// Convert to Set for O(1) membership checks when filtering large lists
		const idSet = new Set<number>(idsArr);
		return locs.filter((location) => idSet.has(location.id));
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
	const locationsFiltered = useFilteredLocations(locations, institutionIds);

	const selectedLocation = useMemo(() => {
		const locs = Array.isArray(locations) ? locations : [];
		return id ? locs.find((location) => location.id === parseInt(id)) : undefined;
	}, [id, locations]);

	const visibleLocations = useMemo(() => locationsFiltered.filter(({ latitude, longitude }) =>
		latitude != null && longitude != null && !isNaN(latitude) && !isNaN(longitude)
	), [locationsFiltered]);

	const markers = useMemo(() => visibleLocations.map((location) => (
		<MapPin key={location.id} location={location} isSelected={location.id === selectedLocation?.id} />
	)), [visibleLocations, selectedLocation]);

	const isFiltered = locationsFiltered.length < locations.length;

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
			{!id && isFiltered && <FitFiltered locations={visibleLocations} />}
			<MarkerClusterGroup
				className="marker-cluster-group"
				polygonOptions={{ opacity: 0 }}
				chunkedLoading
				maxClusterRadius={50}
			>
				{markers}
			</MarkerClusterGroup>
		</MapContainer>
	);
}
