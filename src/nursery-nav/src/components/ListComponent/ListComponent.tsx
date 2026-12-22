import { Box, Button, MenuItem, Select, SelectChangeEvent, Skeleton, Stack, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { MapOutlined } from '@mui/icons-material';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, generatePath, useSearchParams } from 'react-router-dom';
import InfiniteScroll from 'react-infinite-scroller';

import ComparisonBar from './ComparisonBar';
import { ListComponentItem } from './ListComponentItem';
import { InstitutionContext } from '../Layout/Layout';
import { getInstitutions } from '../../api/InstitutionsFetcher';
import { InstitutionListItem } from '../../shared/nursery.interface';
import PathConstants from '../../shared/pathConstants';
import { pluralize } from '../../shared/format';
import { SCROLL_PANEL_ID } from '../Layout/SplitView';

interface ListComponentProps {
	defaultVoivodeship?: string;
	defaultCity?: string;
}

export default function ListComponent({ defaultVoivodeship, defaultCity }: ListComponentProps) {
	const { setInstitutionIds } = useContext(InstitutionContext);
	const [searchParams, setSearchParams] = useSearchParams();

	const [institutions, setInstitutions] = useState<InstitutionListItem[]>([]);
	const [loading, setLoading] = useState(true);
	const [pageNum, setPageNum] = useState(2);
	const [totalPages, setTotalPages] = useState(1);
	const [totalItems, setTotalItems] = useState(0);
	const isDesktop = useMediaQuery(useTheme().breakpoints.up('md'), { noSsr: true });

	if (defaultVoivodeship) {
		searchParams.set('voivodeship', defaultVoivodeship);
	}

	if (defaultCity) {
		searchParams.set('city', defaultCity);
	}

	const fetchInstitutions = useCallback(async () => {
		if (loading || pageNum > totalPages) return;

		setLoading(true);
		const data = await getInstitutions(searchParams, pageNum);
		setInstitutions((prevInstitutions) => [...prevInstitutions, ...data.items]);
		setPageNum((prevPageNum) => prevPageNum + 1);
		setLoading(false);
	}, [pageNum, loading, totalPages, searchParams]);

	const institutionItems = useMemo(() => (Array.isArray(institutions) ? institutions : []).map((institution) => (
		<Box component="li" key={institution.id}>
			<ListComponentItem institution={institution} />
		</Box>
	)), [institutions]);

	useEffect(() => {
		const getData = async () => {
			setLoading(true);
			try {
				const data = await getInstitutions(searchParams);
				setInstitutions(data.items);
				setPageNum(2);
				setTotalItems(data.totalItems);
				setTotalPages(data.totalPages);
				// Defensive: ensure ids is always an array
				setInstitutionIds(Array.isArray(data.ids) ? data.ids : []);
			} catch (error) {
				console.error(error);
			}
			setLoading(false);
		};

		getData();
	}, [searchParams, setInstitutionIds]);

	const handleChange = useCallback((event: SelectChangeEvent<string>) => {
		searchParams.set('sort', event.target.value);
		setSearchParams(searchParams);
	}, [searchParams, setSearchParams]);

	return (
		<Box sx={{ px: { xs: 2, md: 3 }, pt: 2 }}>
			<Stack direction="row" flexWrap="wrap" justifyContent="space-between" alignItems="center" columnGap={2} minHeight={48} mb={1}>
				<Typography variant="h2" component="h1">
					{totalItems > 0 && `${totalItems.toLocaleString('pl-PL')} ${pluralize(totalItems, 'placówka', 'placówki', 'placówek')}`}
				</Typography>
				<Select
					id="sorting-select"
					variant="standard"
					disableUnderline
					inputProps={{ 'aria-label': 'Sortowanie' }}
					value={searchParams.get('sort') || 'name-asc'}
					onChange={handleChange}
					sx={{ color: 'primary.main', fontWeight: 600, fontSize: '0.875rem' }}
				>
					<MenuItem value="name-asc">Nazwa rosnąco</MenuItem>
					<MenuItem value="name-desc">Nazwa malejąco</MenuItem>
					<MenuItem value="price-asc">Cena rosnąco</MenuItem>
					<MenuItem value="price-desc">Cena malejąco</MenuItem>
				</Select>
			</Stack>
			{/* On desktop the panel around the list scrolls, on phones the whole page does */}
			<InfiniteScroll
				key={isDesktop ? 'desktop' : 'mobile'}
				element="div"
				pageStart={0}
				loadMore={fetchInstitutions}
				hasMore={pageNum <= totalPages}
				useWindow={!isDesktop}
				getScrollParent={isDesktop ? () => document.getElementById(SCROLL_PANEL_ID) : undefined}
			>
				<Stack component="ul" gap={1.75} sx={{ listStyle: 'none', m: 0, p: 0 }}>
					{institutionItems}
				</Stack>
			</InfiniteScroll>
			{loading && (
				<Stack gap={1.75} pt={institutions.length > 0 ? 1.75 : 0} aria-label="Ładowanie">
					{[0, 1, 2, 3].map((index) => <Skeleton key={index} variant="rounded" height={172} sx={{ borderRadius: '16px' }} />)}
				</Stack>
			)}
			{institutions.length === 0 && !loading && (
				<Typography py={2}>Brak wyników. Zmień filtry, aby zobaczyć inne placówki.</Typography>
			)}
			<Stack gap={1.5} sx={{ position: 'sticky', bottom: 0, pt: 1.75, pb: 2, pointerEvents: 'none', '& > *': { pointerEvents: 'auto' } }}>
				<Button
					component={RouterLink}
					to={generatePath(PathConstants.MAP)}
					startIcon={<MapOutlined />}
					sx={{
						display: { md: 'none' },
						alignSelf: 'center',
						minHeight: 50,
						px: 3,
						borderRadius: '25px',
						fontSize: '1rem',
						bgcolor: 'primary.main',
						color: 'common.white',
						boxShadow: '0 6px 20px rgba(20, 26, 46, 0.35)',
						'&:hover': { bgcolor: 'primary.dark' }
					}}
				>
					Mapa
				</Button>
				<ComparisonBar />
			</Stack>
		</Box>
	);
}
