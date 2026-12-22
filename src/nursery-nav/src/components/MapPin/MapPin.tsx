import { useMemo } from 'react';
import { useNavigate, generatePath } from 'react-router-dom';
import { Marker } from 'react-leaflet';
import { divIcon } from 'leaflet';

import { LocationResponse, InstitutionType } from '../../shared/nursery.interface';
import PathConstants from '../../shared/pathConstants';
import { formatInstitutionType, getBasicPrice } from '../../shared/format';

import './MapPin.css';

export interface MapPinProps {
	location: LocationResponse;
	isSelected: boolean;
}

export default function MapPin({ location, isSelected }: MapPinProps) {
	const navigate = useNavigate();
	const price = getBasicPrice(location);

	const icon = useMemo(() => {
		const classNames = [
			'map-pin',
			location.institutionType === InstitutionType.NURSERY ? 'map-pin-nursery' : 'map-pin-childclub',
			!price && 'map-pin-no-price',
			isSelected && 'map-pin-selected',
		].filter(Boolean).join(' ');

		return divIcon({
			html: `<span class="${classNames}">${price?.price ?? ''}</span>`,
			iconSize: [0, 0],
			className: 'map-pin-div-icon',
		});
	}, [location.institutionType, price?.price, isSelected]);

	return (
		<Marker
			eventHandlers={{
				click: () => navigate(generatePath(PathConstants.INSTITUTION_DETAILS, { id: String(location.id) }))
			}}
			position={[location.latitude, location.longitude]}
			icon={icon}
			title={[formatInstitutionType(location.institutionType), price && `${price.price} ${price.period}`].filter(Boolean).join(', ')}
			zIndexOffset={isSelected ? 1000 : 0}
		/>
	);
}
