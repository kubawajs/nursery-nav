import { useCallback, useContext, useEffect } from 'react';

import { getInstitutions, peekInstitutions } from '../api/InstitutionsFetcher';
import { InstitutionContext } from '../components/Layout/Layout';
import { useInstitutionParams } from './useInstitutionParams';
import { useLoaded } from './useLoaded';

/** Tells the map which institutions match the filters. The list uses the same request, so it is sent once. */
export function useMapFilter() {
    const { setInstitutionIds } = useContext(InstitutionContext);
    const { params, isFiltered } = useInstitutionParams();

    const loadIds = useCallback(
        async () => isFiltered ? (await getInstitutions(params)).ids : null,
        [params, isFiltered]
    );
    const { data: ids, error, retry } = useLoaded(loadIds, () => isFiltered ? peekInstitutions(params)?.ids : null);

    useEffect(() => {
        if (ids !== undefined) {
            setInstitutionIds(ids);
        }
    }, [ids, setInstitutionIds]);

    return { ids, error, retry };
}
