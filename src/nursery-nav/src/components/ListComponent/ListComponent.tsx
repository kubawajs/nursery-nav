import { Box, Button, MenuItem, Select, SelectChangeEvent, Skeleton, Stack, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { MapOutlined } from '@mui/icons-material';
import { ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useNavigationType, useParams, useSearchParams } from 'react-router-dom';
import InfiniteScroll from 'react-infinite-scroller';

import ComparisonBar from './ComparisonBar';
import { ListComponentItem } from './ListComponentItem';
import PageLinks from './PageLinks';
import LoadError from '../Layout/LoadError';
import { getInstitutions, getInstitutionsResponse, peekInstitutions } from '../../api/InstitutionsFetcher';
import { InstitutionListItem } from '../../shared/nursery.interface';
import PathConstants from '../../shared/pathConstants';
import { pluralize } from '../../shared/format';
import { useInstitutionParams } from '../../shared/useInstitutionParams';
import { SCROLL_PANEL_ID } from '../Layout/SplitView';

interface LoadedList {
	items: InstitutionListItem[];
	/** The number of the last loaded page */
	pages: number;
	totalPages: number;
	totalItems: number;
}

// How far each list was scrolled, so going back from a details page returns to the same place
const positions = new Map<string, { pages: number, scrollTop: number }>();

function toLoadedList(results: getInstitutionsResponse[], pages: number): LoadedList {
	return {
		items: results.flatMap(({ items }) => items),
		pages,
		totalPages: results[0].totalPages,
		totalItems: results[0].totalItems,
	};
}

export default function ListComponent({ header }: { header: ReactNode }) {
	const { params, page: firstPage, hasSearch } = useInstitutionParams();
	const { voivodeship } = useParams();
	const paramsKey = params.toString();
	const listKey = `${paramsKey}|${firstPage}`;
	const [, setSearchParams] = useSearchParams();
	const isGoingBack = useNavigationType() === 'POP';
	const isDesktop = useMediaQuery(useTheme().breakpoints.up('md'), { noSsr: true });

	const [list, setList] = useState<LoadedList | null>(() => {
		const result = peekInstitutions(params, firstPage);
		return result ? toLoadedList([result], firstPage) : null;
	});
	const [isLoading, setIsLoading] = useState(!list);
	const [hasError, setHasError] = useState(false);
	const [attempt, setAttempt] = useState(0);
	const loadedPages = useRef(firstPage);
	const scrollTopToRestore = useRef<number | null>(null);
	// Grows with each new list, so that answers to earlier requests can be ignored
	const listVersion = useRef(0);

	const getScroller = useCallback(
		() => isDesktop ? document.getElementById(SCROLL_PANEL_ID) : document.scrollingElement,
		[isDesktop]
	);

	useEffect(() => {
		const version = ++listVersion.current;
		const position = isGoingBack ? positions.get(listKey) : undefined;
		const pages = position?.pages ?? firstPage;
		const pageNumbers = Array.from({ length: pages - firstPage + 1 }, (_, index) => firstPage + index);
		const showResults = (results: getInstitutionsResponse[]) => {
			scrollTopToRestore.current = position?.scrollTop ?? 0;
			setList(toLoadedList(results, pages));
			setIsLoading(false);
			setHasError(false);
		};

		const loaded = pageNumbers.map((number) => peekInstitutions(params, number));
		if (loaded.every((result) => result !== undefined)) {
			showResults(loaded);
			return;
		}

		const loadList = async () => {
			setIsLoading(true);
			setHasError(false);
			try {
				const results = await Promise.all(pageNumbers.map((number) => getInstitutions(params, number)));
				if (version !== listVersion.current) return;
				showResults(results);
			} catch (error) {
				if (version !== listVersion.current) return;
				console.error(error);
				setList(null);
				setHasError(true);
				setIsLoading(false);
			}
		};

		loadList();
		return () => { listVersion.current++; };
		// The navigation type matters only at the moment the list changes
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [listKey, attempt]);

	const loadNextPage = async () => {
		if (!list || isLoading) return;

		const version = listVersion.current;
		const nextPage = list.pages + 1;
		setIsLoading(true);
		setHasError(false);
		try {
			const { items } = await getInstitutions(params, nextPage);
			if (version !== listVersion.current) return;
			setList({ ...list, items: [...list.items, ...items], pages: nextPage });
		} catch (error) {
			if (version !== listVersion.current) return;
			console.error(error);
			setHasError(true);
		}
		setIsLoading(false);
	};

	useLayoutEffect(() => {
		loadedPages.current = list?.pages ?? firstPage;
		if (scrollTopToRestore.current !== null) {
			getScroller()?.scrollTo({ top: scrollTopToRestore.current });
			scrollTopToRestore.current = null;
		}
	}, [list, firstPage, getScroller]);

	useLayoutEffect(() => () => {
		positions.set(listKey, { pages: loadedPages.current, scrollTop: getScroller()?.scrollTop ?? 0 });
	}, [listKey, getScroller]);

	const institutionItems = useMemo(() => list?.items.map((institution) => (
		<Box component="li" key={institution.id}>
			<ListComponentItem institution={institution} />
		</Box>
	)), [list]);

	const handleSortChange = (event: SelectChangeEvent<string>) => {
		setSearchParams((searchParams) => {
			searchParams.set('sort', event.target.value);
			return searchParams;
		});
	};

	const totalItems = list?.totalItems ?? 0;

	return (
		<Box sx={{ px: { xs: 2, md: 3 }, pt: 2 }}>
			{header}
			<Stack direction="row" flexWrap="wrap" justifyContent="space-between" alignItems="center" columnGap={2} minHeight={48} mb={1}>
				<Typography fontWeight={600}>
					{totalItems > 0 && `${totalItems.toLocaleString('pl-PL')} ${pluralize(totalItems, 'placówka', 'placówki', 'placówek')}`}
				</Typography>
				<Select
					id="sorting-select"
					variant="standard"
					disableUnderline
					inputProps={{ 'aria-label': 'Sortowanie' }}
					value={params.get('sort') || 'name-asc'}
					onChange={handleSortChange}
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
				loadMore={loadNextPage}
				hasMore={!!list && !isLoading && !hasError && list.pages < list.totalPages}
				useWindow={!isDesktop}
				getScrollParent={isDesktop ? () => document.getElementById(SCROLL_PANEL_ID) : undefined}
			>
				<Stack component="ul" gap={1.75} sx={{ listStyle: 'none', m: 0, p: 0 }}>
					{institutionItems}
				</Stack>
			</InfiniteScroll>
			{isLoading && (
				<Stack gap={1.75} pt={list ? 1.75 : 0} aria-label="Ładowanie">
					{[0, 1, 2, 3].map((index) => <Skeleton key={index} variant="rounded" height={172} sx={{ borderRadius: '16px' }} />)}
				</Stack>
			)}
			{voivodeship && !hasSearch && list && list.totalPages > 1 && <PageLinks page={firstPage} totalPages={list.totalPages} />}
			{hasError && <LoadError onRetry={list ? loadNextPage : () => setAttempt(attempt + 1)} />}
			{list?.items.length === 0 && !isLoading && (
				<Typography py={2}>Brak wyników. Zmień filtry, aby zobaczyć inne placówki.</Typography>
			)}
			<Stack gap={1.5} sx={{ position: 'sticky', bottom: 0, pt: 1.75, pb: 2, pointerEvents: 'none', '& > *': { pointerEvents: 'auto' } }}>
				<Button
					component={RouterLink}
					to={{ pathname: PathConstants.MAP, search: paramsKey }}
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
