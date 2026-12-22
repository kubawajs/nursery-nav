import { renderToString } from 'react-dom/server';
import createCache from '@emotion/cache';
import { CacheProvider } from '@emotion/react';
import { HelmetProvider, HelmetServerState } from 'react-helmet-async';
import { StaticRouterProvider, createStaticHandler, createStaticRouter } from 'react-router-dom';

import { exportResponses, importResponses } from './api/fetcher';
import { getInstitutionsResponse, seedInstitutionDetails, seedInstitutions, seedNearbyInstitutions } from './api/InstitutionsFetcher';
import { routes } from './routes';
import { Institution, InstitutionListItem } from './shared/nursery.interface';

export { PAGE_DATA_ID } from './shared/pageData';
export { SITE_URL, getDetailsPath, getListPath } from './shared/seo';

const handler = createStaticHandler(routes);

// All pages share one cache, so their styles end up in one file
const cache = createCache({ key: 'css' });
cache.compat = true;

export const clearData = () => importResponses({});

export function addList(voivodeship: string | undefined, city: string | undefined, page: number, data: getInstitutionsResponse) {
    // In the same order as useInstitutionParams, because the order is part of the address
    const params = new URLSearchParams();
    if (city) params.set('city', city.toLocaleUpperCase('pl'));
    if (voivodeship) params.set('voivodeship', voivodeship);
    seedInstitutions(params, page, data);
}

export function addDetails(institution: Institution, nearby: InstitutionListItem[]) {
    seedInstitutionDetails(institution.id, institution);
    seedNearbyInstitutions(institution.id, nearby);
}

/** Draws a page from the data added before it */
export async function render(url: string) {
    const context = await handler.query(new Request(url));
    if (context instanceof Response) {
        throw new Error(`${url} redirects`);
    }
    const helmetContext: { helmet?: HelmetServerState } = {};
    const html = renderToString(
        <CacheProvider value={cache}>
            <HelmetProvider context={helmetContext}>
                <StaticRouterProvider router={createStaticRouter(handler.dataRoutes, context)} context={context} hydrate={false} />
            </HelmetProvider>
        </CacheProvider>
    );
    const { title, meta, link, script } = helmetContext.helmet!;
    return { html, head: [title, meta, link, script].map(String).join(''), data: exportResponses() };
}

export const getStyles = () => Object.values(cache.inserted).filter((style) => typeof style === 'string').join('');
