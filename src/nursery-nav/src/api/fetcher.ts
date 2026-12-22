import axios from "axios";

// The data changes a few times a year, so each address is downloaded once per visit
const responses = new Map<string, Promise<unknown>>();

export const fetchFromApi = <T>(url: string, params?: object): Promise<T> => {
    const key = axios.getUri({ url, params });
    const cached = responses.get(key);
    if (cached) {
        return cached as Promise<T>;
    }

    const response = axios.get<T>(url, { params }).then(({ data }) => data);
    responses.set(key, response);
    // Forget failed requests, so they can be tried again
    response.catch(() => responses.delete(key));
    return response;
};

/** The API answers 404 to an unknown id and 400 to one that is not a number */
export const isNotFound = (error: unknown) => axios.isAxiosError(error) && [400, 404].includes(error.response?.status ?? 0);
