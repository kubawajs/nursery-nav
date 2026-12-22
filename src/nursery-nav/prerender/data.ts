import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { getWholeCity } from '../src/shared/format';
import type { Institution, InstitutionListItem } from '../src/shared/nursery.interface';

const FILE_NAME = /^(\d{2})(\d{2})(\d{4})-RZ-instytucje-enriched\.json$/;
/** The register has a few monthly prices such as 0.01 zł */
const MIN_REAL_PRICE = 50;
/** Smaller places have a page, but it says little more than the pages of the institutions */
const MIN_CITY_SIZE = 3;

export const toKey = (voivodeship: string, city: string) => `${voivodeship}|${city.toLocaleUpperCase('pl')}`;

function groupBy<T>(items: T[], getKey: (item: T) => string): Map<string, T[]> {
    const groups = new Map<string, T[]>();
    items.forEach((item) => {
        const key = getKey(item);
        const group = groups.get(key);
        group ? group.push(item) : groups.set(key, [item]);
    });
    return groups;
}

/** Reads the newest file from the repository's data folder. The same file is imported into the database. */
export function loadData(dataFolder: string) {
    const files = readdirSync(dataFolder, { recursive: true, encoding: 'utf-8' })
        .map((path) => ({ path, match: path.split(/[\\/]/).pop()!.match(FILE_NAME) }))
        .filter(({ match }) => match)
        .map(({ path, match }) => ({ path, date: `${match![3]}-${match![2]}-${match![1]}` }))
        .sort((a, b) => b.date.localeCompare(a.date));
    if (files.length === 0) {
        throw new Error(`No nursery data in ${dataFolder}`);
    }

    const institutions: Institution[] = JSON.parse(readFileSync(join(dataFolder, files[0].path), 'utf-8'));
    // The same order as in the API, see POLISH_ORDER there
    const { compare } = new Intl.Collator('pl', { sensitivity: 'accent', numeric: true, ignorePunctuation: true });
    institutions.sort((a, b) => compare(a.name, b.name) || a.id - b.id);

    return {
        date: files[0].date,
        institutions,
        byVoivodeship: groupBy(institutions, ({ address }) => address.voivodeship),
        byCity: groupBy(institutions, ({ address }) => toKey(address.voivodeship, getWholeCity(address.city))),
    };
}

export type Data = ReturnType<typeof loadData>;

function getTotals(institutions: Institution[]) {
    const prices = institutions
        .map(({ basicPricePerMonth }) => basicPricePerMonth)
        .filter((price) => price >= MIN_REAL_PRICE)
        .sort((a, b) => a - b);
    const middle = prices.length / 2;
    const median = (prices[Math.ceil(middle) - 1] + prices[Math.floor(middle)]) / 2;
    return {
        count: institutions.length,
        freePlaces: institutions
            .filter(({ businessActivitySuspended }) => !businessActivitySuspended)
            .reduce((sum, { capacity, kidsEnrolled }) => sum + Math.max(0, (capacity ?? 0) - (kidsEnrolled ?? 0)), 0),
        price: prices.length > 0 ? Math.round(median) : null,
    };
}

/** The content of the module "virtual:places" */
export function getPlaces({ institutions, byVoivodeship, byCity }: Data) {
    const sharedNames = groupBy(institutions, ({ name, address }) => `${name.trim()}|${getWholeCity(address.city)}`);
    const names = [...byVoivodeship.keys()].sort(new Intl.Collator('pl').compare);
    return {
        voivodeships: Object.fromEntries(names.map((name) => [name, getTotals(byVoivodeship.get(name)!)])),
        cities: [...byCity.values()]
            .filter((group) => group.length >= MIN_CITY_SIZE)
            .map((group) => ({
                name: getWholeCity(group[0].address.city),
                voivodeship: group[0].address.voivodeship,
                ...getTotals(group),
            }))
            .sort((a, b) => b.count - a.count),
        sharedNameIds: [...sharedNames.values()].filter((group) => group.length > 1).flat().map(({ id }) => id),
    };
}

/** The same fields as in the API's list, see mapToInstutionListItem there */
export function toListItem(institution: Institution): InstitutionListItem {
    const {
        id, institutionType, name, website, email, phone, basicPricePerMonth, basicPricePerHour, isAdaptedToDisabledChildren,
        businessActivitySuspended, capacity, kidsEnrolled, openingHours, rating, address: { city, street, houseNumber, localNumber }
    } = institution;
    return {
        id, institutionType, name, website, email, phone, basicPricePerMonth: basicPricePerMonth, basicPricePerHour: basicPricePerHour!,
        isAdaptedToDisabledChildren, isAvailable: !businessActivitySuspended && capacity > kidsEnrolled, businessActivitySuspended,
        capacity, kidsEnrolled, openingHours, city, street, houseNumber, localNumber, rating,
    };
}

const NEARBY_COUNT = 6;
const CELL = 0.1;

/** Finds the nearest institutions, like the API's /institutions/details/:id/nearby */
export function createNearbySearch(institutions: Institution[]) {
    const located = institutions.filter(({ address }) => address.pin?.latitude && address.pin?.longitude);
    const cell = (degrees: number) => Math.floor(degrees / CELL);
    const cells = groupBy(located, ({ address: { pin } }) => `${cell(pin.latitude)}|${cell(pin.longitude)}`);

    return (institution: Institution): Institution[] => {
        const { pin } = institution.address;
        if (!pin?.latitude || !pin?.longitude) {
            return [];
        }
        const longitudeScale = Math.cos(pin.latitude * Math.PI / 180);
        const distance = ({ address }: Institution) =>
            Math.hypot(address.pin.latitude - pin.latitude, (address.pin.longitude - pin.longitude) * longitudeScale);

        for (let radius = 1; ; radius *= 2) {
            const candidates: Institution[] = [];
            for (let row = -radius; row <= radius; row++) {
                for (let column = -radius; column <= radius; column++) {
                    candidates.push(...cells.get(`${cell(pin.latitude) + row}|${cell(pin.longitude) + column}`) ?? []);
                }
            }
            const nearest = candidates
                .filter(({ id }) => id !== institution.id)
                .map((candidate) => ({ candidate, distance: distance(candidate) }))
                .sort((a, b) => a.distance - b.distance || a.candidate.id - b.candidate.id)
                .slice(0, NEARBY_COUNT);
            // Anything closer than this lies inside the searched cells
            const isComplete = nearest.length === NEARBY_COUNT && nearest[NEARBY_COUNT - 1].distance <= radius * CELL * longitudeScale;
            if (isComplete || radius > 64) {
                return nearest.map(({ candidate }) => candidate);
            }
        }
    };
}
