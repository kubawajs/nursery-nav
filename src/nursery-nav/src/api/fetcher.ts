import axios from "axios";

// The data changes a few times a year, so each address is downloaded once per visit
const requests = new Map<string, Promise<unknown>>();
const responses = new Map<string, unknown>();

const getKey = (url: string, params?: object) => axios.getUri({ url, params });

export const fetchFromApi = <T>(url: string, params?: object): Promise<T> => {
    const key = getKey(url, params);
    if (responses.has(key)) {
        return Promise.resolve(responses.get(key) as T);
    }
    const pending = requests.get(key);
    if (pending) {
        return pending as Promise<T>;
    }

    const request = axios.get<T>(url, { params }).then(({ data }) => {
        responses.set(key, data);
        return data;
    });
    requests.set(key, request);
    // Failed requests can be tried again, and finished ones are kept as responses
    const forget = () => requests.delete(key);
    request.then(forget, forget);
    return request;
};

/** Data that is already here, so a component can show it in its first render */
export const peekFromApi = <T>(url: string, params?: object) => responses.get(getKey(url, params)) as T | undefined;

/** The prerendered pages carry the answers they were built from */
export const seedResponse = (url: string, params: object | undefined, data: unknown) => {
    responses.set(getKey(url, params), data);
};

export const exportResponses = () => Object.fromEntries(responses);

export const importResponses = (data: Record<string, unknown>) => {
    responses.clear();
    Object.entries(data).forEach(([key, value]) => responses.set(key, value));
};

/** The API answers 404 to an unknown id and 400 to one that is not a number */
export const isNotFound = (error: unknown) => axios.isAxiosError(error) && [400, 404].includes(error.response?.status ?? 0);
