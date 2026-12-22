import { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

/** How many institutions the API returns at a time */
export const PAGE_SIZE = 10;

const FILTERS = ['city', 'voivodeship', 'insType', 'priceMin', 'priceMax'];

/** The filters and sorting from the address: /institutions/:voivodeship/:city or ?voivodeship=…&city=… */
export function useInstitutionParams() {
    const { voivodeship, city, page } = useParams();
    const [searchParams] = useSearchParams();

    return useMemo(() => {
        const params = new URLSearchParams();
        const routeParams: Record<string, string | undefined> = { voivodeship, city };
        [...FILTERS, 'sort'].forEach((name) => {
            const value = routeParams[name] ?? searchParams.get(name);
            if (value) {
                params.set(name, value);
            }
        });
        const hasSearch = [...FILTERS, 'sort'].some((name) => searchParams.has(name));
        return {
            params,
            isFiltered: FILTERS.some((name) => params.has(name)),
            // Page numbers belong to the plain list of a region or city
            page: hasSearch ? 1 : Math.max(1, Math.floor(Number(page)) || 1),
            hasSearch,
        };
    }, [voivodeship, city, page, searchParams]);
}
