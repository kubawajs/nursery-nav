import { useEffect, useMemo, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { generatePath, useNavigate } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet.markercluster';

import { InstitutionType, LocationResponse } from '../../shared/nursery.interface';
import PathConstants from '../../shared/pathConstants';
import { formatInstitutionType, getBasicPrice } from '../../shared/format';

import './MarkerLayer.css';

interface MarkerLayerProps {
	locations: LocationResponse[];
	selectedLocation?: LocationResponse;
}

function createIcon(location: LocationResponse, isSelected: boolean) {
	const price = getBasicPrice(location);
	const classNames = [
		'map-pin',
		location.institutionType === InstitutionType.NURSERY ? 'map-pin-nursery' : 'map-pin-childclub',
		!price && 'map-pin-no-price',
		isSelected && 'map-pin-selected',
	].filter(Boolean).join(' ');

	return L.divIcon({
		html: `<span class="${classNames}">${price?.price ?? ''}</span>`,
		iconSize: [0, 0],
		className: 'map-pin-div-icon',
	});
}

function createMarker(location: LocationResponse) {
	const price = getBasicPrice(location);
	return L.marker([location.latitude, location.longitude], {
		icon: createIcon(location, false),
		title: [formatInstitutionType(location.institutionType), price && `${price.price} ${price.period}`].filter(Boolean).join(', '),
	});
}

/**
 * Draws the pins with Leaflet directly. A React component per pin made each filter change
 * add and remove thousands of pins one by one, which froze the page.
 */
export default function MarkerLayer({ locations, selectedLocation }: MarkerLayerProps) {
	const map = useMap();
	const navigate = useNavigate();
	const navigateRef = useRef(navigate);
	const markersRef = useRef(new Map<number, L.Marker>());
	const group = useMemo(() => L.markerClusterGroup({ polygonOptions: { opacity: 0 }, maxClusterRadius: 50 }), []);

	useEffect(() => {
		navigateRef.current = navigate;
	}, [navigate]);

	useEffect(() => {
		const markers = markersRef.current;
		group.clearLayers();
		group.addLayers(locations.map((location) => {
			let marker = markers.get(location.id);
			if (!marker) {
				marker = createMarker(location);
				marker.on('click', () => navigateRef.current(generatePath(PathConstants.INSTITUTION_DETAILS, { id: String(location.id) })));
				markers.set(location.id, marker);
			}
			return marker;
		}));
	}, [group, locations]);

	useEffect(() => {
		map.addLayer(group);
		return () => { map.removeLayer(group); };
	}, [map, group]);

	useEffect(() => {
		const marker = selectedLocation && markersRef.current.get(selectedLocation.id);
		if (!marker) {
			return;
		}
		marker.setIcon(createIcon(selectedLocation, true)).setZIndexOffset(1000);
		return () => { marker.setIcon(createIcon(selectedLocation, false)).setZIndexOffset(0); };
	}, [selectedLocation, locations]);

	return null;
}
