import { Institution, InstitutionListItem } from "../shared/nursery.interface";
import { fetchFromApi, peekFromApi, seedResponse } from './fetcher';

export interface getInstitutionsResponse {
    items: InstitutionListItem[],
    ids: number[],
    totalItems: number,
    totalPages: number
}

export interface getInstitutionsAutocompleteResponse {
    id: number,
    name: string
}

const API_URL = import.meta.env.VITE_APP_API_URL;

// The first page has no number, so the list and the map share its request
const listRequest = (searchParams: URLSearchParams, pageNum?: number | null) => [
    `${API_URL}/institutions`,
    { ...Object.fromEntries(searchParams), page: pageNum && pageNum > 1 ? pageNum : undefined }
] as const;
const detailsUrl = (id: number) => `${API_URL}/institutions/details/${id}`;
const nearbyUrl = (id: number) => `${detailsUrl(id)}/nearby`;

export const getInstitutions = (searchParams: URLSearchParams, pageNum?: number | null) =>
    fetchFromApi<getInstitutionsResponse>(...listRequest(searchParams, pageNum));
export const peekInstitutions = (searchParams: URLSearchParams, pageNum?: number | null) =>
    peekFromApi<getInstitutionsResponse>(...listRequest(searchParams, pageNum));
export const seedInstitutions = (searchParams: URLSearchParams, pageNum: number, data: getInstitutionsResponse) =>
    seedResponse(...listRequest(searchParams, pageNum), data);

export const getInstitutionDetails = (id: number) => fetchFromApi<Institution>(detailsUrl(id));
export const peekInstitutionDetails = (id: number) => peekFromApi<Institution>(detailsUrl(id));
export const seedInstitutionDetails = (id: number, data: Institution) => seedResponse(detailsUrl(id), undefined, data);

export const getNearbyInstitutions = (id: number) => fetchFromApi<InstitutionListItem[]>(nearbyUrl(id));
export const peekNearbyInstitutions = (id: number) => peekFromApi<InstitutionListItem[]>(nearbyUrl(id));
export const seedNearbyInstitutions = (id: number, data: InstitutionListItem[]) => seedResponse(nearbyUrl(id), undefined, data);

export const getInstitutionsDetails = async (ids: number[]): Promise<Institution[]> => {
    const url = `${API_URL}/institutions/details`;
    const params = { id: ids };

    return fetchFromApi<Institution[]>(url, params);
};

export const getInstitutionAutocomplete = async (search: string): Promise<getInstitutionsAutocompleteResponse[]> => {
    const url = `${API_URL}/institutions/autocomplete`;
    const params = { search };

    return fetchFromApi<getInstitutionsAutocompleteResponse[]>(url, params);
};

export { }
