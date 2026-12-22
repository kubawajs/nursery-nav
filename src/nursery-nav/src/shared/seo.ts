import { generatePath } from 'react-router-dom';
import { PlaceTotals, cities, sharedNameIds, voivodeships } from 'virtual:places';

import { formatAvailability, formatInstitutionType, formatPrice, formatStreet, getBasicPrice, getWebsite, getWholeCity, parseOpeningHours, pluralize, splitPhones } from './format';
import { Institution } from './nursery.interface';
import PathConstants from './pathConstants';

export const SITE_URL = 'https://znajdzzlobek.pl';

const MAX_TITLE_LENGTH = 65;

const citiesByKey = new Map(cities.map((city) => [`${city.voivodeship}|${city.name.toLocaleUpperCase('pl')}`, city]));
const sharedNames = new Set(sharedNameIds);

export const voivodeshipNames = Object.keys(voivodeships);
export const getCities = (voivodeship: string) => cities.filter((city) => city.voivodeship === voivodeship);

/** The address of a list. Regions and cities are in capitals. */
export function getListPath(voivodeship?: string | null, city?: string | null, page = 1): string {
    if (!voivodeship) {
        return PathConstants.HOME;
    }
    const params = { voivodeship: voivodeship.toLocaleUpperCase('pl'), city: city?.toLocaleUpperCase('pl') ?? '', page: String(page) };
    if (city) {
        return generatePath(page > 1 ? PathConstants.INSTITUTION_BY_CITY_PAGE : PathConstants.INSTITUTION_BY_CITY, params);
    }
    return generatePath(page > 1 ? PathConstants.INSTITUTION_BY_VOIVODESHIP_PAGE : PathConstants.INSTITUTION_BY_VOIVODESHIP, params);
}

export const getDetailsPath = (id: number) => generatePath(PathConstants.INSTITUTION_DETAILS, { id: String(id) });

const formatNumber = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, '\u00a0');

function toTitleCase(name: string): string {
    return name.toLocaleLowerCase('pl').replace(/(^|[\s-])(\p{L})/gu, (_match, before, letter) => before + letter.toLocaleUpperCase('pl'));
}

function getPlace(voivodeship?: string, city?: string): { name: string, totals?: PlaceTotals } | null {
    if (voivodeship && city) {
        const known = citiesByKey.get(`${voivodeship}|${city.toLocaleUpperCase('pl')}`);
        return { name: known?.name ?? toTitleCase(city), totals: known };
    }
    if (voivodeship) {
        return { name: `województwo ${voivodeship.toLocaleLowerCase('pl')}`, totals: voivodeships[voivodeship] };
    }
    return null;
}

function describeTotals({ freePlaces, price }: PlaceTotals): string {
    const places = `${formatNumber(freePlaces)} ${pluralize(freePlaces, 'wolne miejsce', 'wolne miejsca', 'wolnych miejsc')}`;
    return price ? `${places}, typowa cena ${formatPrice(price)} miesięcznie` : places;
}

/** Texts of a list page. A page without a region or city lists the whole country. */
export function getListSeo(voivodeship?: string, city?: string, page = 1) {
    const place = getPlace(voivodeship, city);
    if (!place) {
        return {
            heading: 'Żłobki i kluby dziecięce w Polsce',
            title: `Darmowa Wyszukiwarka Żłobków i Klubów Dziecięcych | ${import.meta.env.VITE_APP_NAME}`,
            description: 'Znajdź żłobek lub klub dziecięcy w swojej okolicy. Porównaj ceny, wolne miejsca i godziny otwarcia placówek w całej Polsce.',
            summary: null,
        };
    }

    const { name, totals } = place;
    const heading = `Żłobki i kluby dziecięce – ${name}`;
    const count = totals && `${formatNumber(totals.count)} ${pluralize(totals.count, 'placówka', 'placówki', 'placówek')}`;
    // Many small towns share their name with a town in another region
    const titleName = city && !totals ? `${name} (${voivodeship!.toLocaleLowerCase('pl')})` : name;
    const pageSuffix = page > 1 ? ` – strona ${page}` : '';
    return {
        heading: heading + pageSuffix,
        title: `Żłobki ${titleName} – ceny i wolne miejsca${count ? ` (${count})` : ''}${pageSuffix}`,
        description: totals
            ? `${heading}: ${count}, ${describeTotals(totals)}. Porównaj ceny, godziny otwarcia i kontakt.${page > 1 ? ` Strona ${page}.` : ''}`
            : `${heading}. Sprawdź ceny, wolne miejsca, godziny otwarcia i kontakt do placówek.`,
        summary: totals ? `Według rejestru: ${describeTotals(totals)}.` : null,
    };
}

export function getDetailsSeo(institution: Institution) {
    const { id, address, businessActivitySuspended, capacity, kidsEnrolled } = institution;
    const name = institution.name.trim();
    const city = getWholeCity(address.city);
    const street = formatStreet(address);

    const baseTitle = [name, sharedNames.has(id) && street, city].filter(Boolean).join(', ');
    const titleSuffix = ' – cena, wolne miejsca, kontakt';

    const price = getBasicPrice(institution);
    const [hours] = parseOpeningHours(institution.openingHours);
    const hasPlaces = !businessActivitySuspended && capacity != null && kidsEnrolled != null;
    const description = [
        // Villages often have house numbers, but no street names
        `${name} – ${formatInstitutionType(institution.institutionType).toLowerCase()}, ${address.street ? `${street}, ${city}` : `${city} ${street}`.trim()}`,
        businessActivitySuspended && 'Działalność zawieszona',
        price && `Cena: ${price.price} ${price.period}`,
        hasPlaces && formatAvailability(capacity - kidsEnrolled),
        hours && `Godziny otwarcia: ${hours.days.toLowerCase()}, ${hours.hours}`,
    ].filter(Boolean).map((sentence) => `${sentence}.`).join(' ');

    return {
        title: baseTitle.length + titleSuffix.length <= MAX_TITLE_LENGTH ? baseTitle + titleSuffix : baseTitle,
        description,
    };
}

function getBreadcrumbs(items: { name: string, path: string }[]) {
    return {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map(({ name, path }, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name,
            item: SITE_URL + path,
        })),
    };
}

function getPlaceCrumbs(voivodeship: string, city?: string) {
    const crumbs = [
        { name: 'Polska', path: PathConstants.HOME as string },
        { name: getPlace(voivodeship)!.name, path: getListPath(voivodeship) },
    ];
    return city ? [...crumbs, { name: getPlace(voivodeship, city)!.name, path: getListPath(voivodeship, city) }] : crumbs;
}

export const getListStructuredData = (voivodeship?: string, city?: string) =>
    voivodeship ? [getBreadcrumbs(getPlaceCrumbs(voivodeship, city))] : [];

const SCHEMA_DAYS: [string, string][] = [
    ['Poniedziałek', 'Monday'], ['Wtorek', 'Tuesday'], ['Środa', 'Wednesday'], ['Czwartek', 'Thursday'],
    ['Piątek', 'Friday'], ['Sobota', 'Saturday'], ['Niedziela', 'Sunday'],
];

function getOpeningHoursSpecification(openingHours?: string | null) {
    return [...(openingHours ?? '').matchAll(/([^\d]+?)\s*(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/g)]
        .map(([, days, opens, closes]) => ({
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: SCHEMA_DAYS.filter(([day]) => days.includes(day)).map(([, day]) => day),
            opens: opens.padStart(5, '0'),
            closes: closes.padStart(5, '0'),
        }))
        .filter(({ dayOfWeek }) => dayOfWeek.length > 0);
}

export function getDetailsStructuredData(institution: Institution) {
    const { id, address, businessActivitySuspended, email, phone, postalCode, website } = institution;
    const name = institution.name.trim();
    const city = getWholeCity(address.city);
    const path = getDetailsPath(id);
    const price = getBasicPrice(institution);
    const hours = getOpeningHoursSpecification(institution.openingHours);
    const breadcrumbs = getBreadcrumbs([...getPlaceCrumbs(address.voivodeship, city), { name, path }]);

    // A suspended institution is not open for business
    if (businessActivitySuspended) {
        return [breadcrumbs];
    }
    return [
        {
            '@context': 'https://schema.org',
            '@type': 'ChildCare',
            '@id': SITE_URL + path,
            name,
            url: SITE_URL + path,
            address: {
                '@type': 'PostalAddress',
                streetAddress: formatStreet(address) || undefined,
                postalCode: postalCode || undefined,
                addressLocality: city,
                addressRegion: address.voivodeship.toLocaleLowerCase('pl'),
                addressCountry: 'PL',
            },
            geo: address.pin?.latitude
                ? { '@type': 'GeoCoordinates', latitude: address.pin.latitude, longitude: address.pin.longitude }
                : undefined,
            telephone: splitPhones(phone)[0],
            email: email || undefined,
            sameAs: getWebsite(website)?.url,
            priceRange: price ? `${price.price} ${price.period}` : undefined,
            openingHoursSpecification: hours.length > 0 ? hours : undefined,
        },
        breadcrumbs,
    ];
}
