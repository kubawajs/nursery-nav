import { AppBar, Box, Toolbar } from '@mui/material';
import CityQuickFilters from '../Filters/CityQuickFilter';
import ContactUs from '../ContactUs/ContactUs';
import Brand from './Brand';
import { HEADER_HEIGHT } from '../../shared/theme';

export default function Navigation() {
	return (
		<AppBar position="sticky" elevation={0}>
			<Toolbar
				disableGutters
				sx={{ minHeight: { xs: HEADER_HEIGHT }, px: { xs: 2, md: 3 }, gap: 4, justifyContent: 'space-between' }}
			>
				<Brand />
				<Box component="nav" aria-label="Miasta" sx={{ display: { xs: 'none', md: 'block' }, flexGrow: 1 }}>
					<CityQuickFilters />
				</Box>
				<ContactUs />
			</Toolbar>
		</AppBar>
	);
}
