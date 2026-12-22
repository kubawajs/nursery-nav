import { FamilyRestroom } from '@mui/icons-material';
import { Link, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import PathConstants from '../../shared/pathConstants';

export default function Brand() {
	return (
		<Link
			component={RouterLink}
			to={PathConstants.HOME}
			underline="none"
			color="inherit"
			sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, minHeight: 44 }}
		>
			<FamilyRestroom />
			<Typography component="span" noWrap sx={{ fontFamily: 'Mynerve, cursive', fontSize: '1.4375rem' }}>
				{import.meta.env.VITE_APP_NAME}
			</Typography>
		</Link>
	);
}
