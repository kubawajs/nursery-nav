import { Stack } from '@mui/material';
import InstitutionDetailsHeader from './InstitutionDetailsHeader';
import InstitutionDetailsDescription from './InstitutionDetailsDescription';
import InstitutionDetailsLinks from './InstitutionDetailsLinks';
import InstitutionDetailsTop from './InstitutionDetailsTop';
import NearbyInstitutions from './NearbyInstitutions';
import { Institution } from '../../shared/nursery.interface';

export default function InstitutionDetails(institution: Institution) {
	return (
		<Stack gap={2.25} sx={{ px: { xs: 2, md: 4 }, pt: 1.5, pb: 4 }}>
			<InstitutionDetailsTop {...institution} />
			<InstitutionDetailsHeader {...institution} />
			<InstitutionDetailsDescription {...institution} />
			<InstitutionDetailsLinks {...institution} />
			<NearbyInstitutions id={institution.id} />
		</Stack>
	);
}
