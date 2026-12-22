import { useMemo } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

const FILTERS = ['city', 'voivodeship', 'insType', 'priceMin', 'priceMax'];

/** The filters and sorting from the address: /institutions/:voivodeship/:city or ?voivodeship=…&city=… */
export function useInstitutionParams() {
    const { voivodeship, city } = useParams();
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
        return { params, isFiltered: FILTERS.some((name) => params.has(name)) };
    }, [voivodeship, city, searchParams]);
}
