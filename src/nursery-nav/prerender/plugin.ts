import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Plugin, ResolvedConfig, build } from 'vite';

import { getWholeCity } from '../src/shared/format';
import type { Institution } from '../src/shared/nursery.interface';
import { Data, createNearbySearch, getPlaces, loadData, toListItem } from './data';

const PLACES_MODULE = 'virtual:places';
const PAGE_SIZE = 10;

/** Gives the app the totals per region and city */
export function places(dataFolder: string): Plugin {
    return {
        name: 'places',
        resolveId: (id) => id === PLACES_MODULE ? `\0${PLACES_MODULE}` : undefined,
        load(id) {
            if (id !== `\0${PLACES_MODULE}`) return;
            return Object.entries(getPlaces(loadData(dataFolder)))
                .map(([name, value]) => `export const ${name} = JSON.parse(${JSON.stringify(JSON.stringify(value))});`)
                .join('\n');
        }
    };
}

/**
 * Writes an HTML file for each page after the build, so search engines get its text and links without running the app.
 * Vercel answers addresses without a file with 404.html and the status 404.
 */
export function prerender(dataFolder: string): Plugin {
    let config: ResolvedConfig;
    return {
        name: 'prerender',
        apply: (userConfig, { command }) => command === 'build' && !userConfig.build?.ssr,
        configResolved(resolvedConfig) {
            config = resolvedConfig;
        },
        async closeBundle() {
            const serverDir = resolve(config.root, 'node_modules/.prerender');
            await build({
                root: config.root,
                mode: config.mode,
                logLevel: 'warn',
                ssr: { noExternal: true },
                build: { ssr: 'src/entry-server.tsx', outDir: serverDir, emptyOutDir: true, copyPublicDir: false },
            });
            const server = await import(pathToFileURL(join(serverDir, 'entry-server.js')).href);
            const count = await writePages(server, loadData(dataFolder), resolve(config.root, config.build.outDir));
            rmSync(serverDir, { recursive: true });
            config.logger.info(`prerendered ${count} pages`);
        }
    };
}

async function writePages(server: typeof import('../src/entry-server'), data: Data, outDir: string) {
    const { SITE_URL, getDetailsPath, getListPath } = server;
    const shell = readFileSync(join(outDir, 'index.html'), 'utf-8');
    // The styles are complete only after the last page, so the name comes from the code and data that produce them
    const stylesPath = `/assets/pages-${createHash('sha256').update(shell + data.date).digest('hex').slice(0, 8)}.css`;
    const sitemap: string[] = [];
    let count = 0;

    const write = (path: string, content: string) => {
        const file = join(outDir, path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, content);
    };

    const writePage = async (path: string, { withBody = true, withCanonical = true } = {}) => {
        const { html, head, data: responses } = await server.render(SITE_URL + path);
        const pageHead = withCanonical ? head : head.replace(/<link[^>]*rel="canonical"[^>]*>/, '');
        const responseJson = JSON.stringify(responses).replace(/</g, '\\u003c');
        // Functions, because "$" has a special meaning in replacement strings
        let page = shell.replace('</head>', () => `${pageHead}${withBody ? `<link rel="stylesheet" href="${stylesPath}">` : ''}</head>`);
        if (withBody) {
            page = page.replace('<div id="root"></div>', () =>
                `<div id="root">${html}</div><script id="${server.PAGE_DATA_ID}" type="application/json">${responseJson}</script>`);
        }
        write(join(decodeURI(path), 'index.html'), page);
        count++;
    };

    const writeList = async (institutions: Institution[], voivodeship?: string, city?: string) => {
        const totalPages = voivodeship ? Math.ceil(institutions.length / PAGE_SIZE) : 1;
        const getResponse = (page: number) => ({
            items: institutions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(toListItem),
            ids: page === 1 && voivodeship ? institutions.map(({ id }) => id) : [],
            totalItems: institutions.length,
            totalPages: Math.ceil(institutions.length / PAGE_SIZE),
        });
        for (let page = 1; page <= totalPages; page++) {
            server.clearData();
            // The map takes the ids from the first page
            server.addList(voivodeship, city, 1, getResponse(1));
            server.addList(voivodeship, city, page, getResponse(page));
            // The filters on the home page can turn it into the list of a city, so the app sets its canonical address
            await writePage(getListPath(voivodeship, city, page), { withCanonical: !!voivodeship });
        }
    };

    // Addresses that have no file, but may be known to the API
    write('404.html', shell);
    write('app.html', shell);

    await writeList(data.institutions);
    sitemap.push('/');
    for (const { voivodeships, cities } of [getPlaces(data)]) {
        for (const voivodeship of Object.keys(voivodeships)) {
            await writeList(data.byVoivodeship.get(voivodeship)!, voivodeship);
            sitemap.push(getListPath(voivodeship));
        }
        sitemap.push(...cities.map(({ name, voivodeship }) => getListPath(voivodeship, name)));
    }
    for (const group of data.byCity.values()) {
        const { voivodeship, city } = group[0].address;
        await writeList(group, voivodeship, getWholeCity(city));
    }

    const findNearby = createNearbySearch(data.institutions);
    for (const institution of data.institutions) {
        server.clearData();
        server.addDetails(institution, findNearby(institution).map(toListItem));
        await writePage(getDetailsPath(institution.id));
        sitemap.push(getDetailsPath(institution.id));
    }

    server.clearData();
    await writePage('/about');
    // Their content depends on the visitor, so only the title and description are ready
    await writePage('/map', { withBody: false, withCanonical: false });
    await writePage('/institutions/compare', { withBody: false });

    write(stylesPath, server.getStyles());
    write('sitemap.xml', [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...sitemap.map((path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n    <lastmod>${data.date}</lastmod>\n  </url>`),
        '</urlset>',
    ].join('\n'));
    return count;
}
