import { InstitutionType } from './nursery.interface';

const DAYS = ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'];
const NO_BREAK_SPACE = '\u00a0';

export interface OpeningHours {
    days: string;
    hours: string;
}

export interface Discount {
    label: string;
    value: string;
}

export function formatPrice(price: number): string {
    const [whole, fraction] = price.toFixed(2).split('.');
    const grouped = whole.replace(/\B(?=(\d{3})+$)/g, NO_BREAK_SPACE);
    return `${grouped}${fraction === '00' ? '' : `,${fraction}`}${NO_BREAK_SPACE}zł`;
}

export function getBasicPrice(
    { basicPricePerMonth, basicPricePerHour }: { basicPricePerMonth?: number | null, basicPricePerHour?: number | null }
): { price: string, period: string } | null {
    if (basicPricePerMonth) {
        return { price: formatPrice(basicPricePerMonth), period: 'miesięcznie' };
    }
    if (basicPricePerHour) {
        return { price: formatPrice(basicPricePerHour), period: 'za godzinę' };
    }
    return null;
}

export function formatInstitutionType(institutionType: string): string {
    return institutionType === InstitutionType.NURSERY ? 'Żłobek' : 'Klub dziecięcy';
}

// The register adds the kind of place after a comma, e.g. "Piła, miasto" or "Poznań-Jeżyce, delegatura"
export function formatCity(city?: string | null): string {
    return city?.split(',')[0].trim() ?? '';
}

const DISTRICT = /^(warszawa|kraków|łódź|poznań|wrocław) ?- ?.+$/i;

// The largest cities are registered by district, e.g. "Kraków-Krowodrza", but have one page for the whole city
export function getWholeCity(city?: string | null): string {
    return formatCity(city).replace(DISTRICT, '$1');
}

export function formatStreet(
    { street, houseNumber, localNumber }: { street?: string | null, houseNumber?: string | null, localNumber?: string | null }
): string {
    const number = [houseNumber, localNumber].filter(Boolean).join('/');
    return [street, number].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

export function pluralize(count: number, one: string, few: string, many: string): string {
    const lastDigit = count % 10;
    const lastTwoDigits = count % 100;
    if (count === 1) {
        return one;
    }
    if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
        return few;
    }
    return many;
}

export const SUSPENDED_TEXT = 'Działalność zawieszona';

export function formatAvailability(freePlaces: number): string {
    if (freePlaces <= 0) {
        return 'Brak wolnych miejsc';
    }
    return `${freePlaces} ${pluralize(freePlaces, 'wolne miejsce', 'wolne miejsca', 'wolnych miejsc')}`;
}

function formatDays(days: string[]): string {
    const indexes = days.map(day => DAYS.indexOf(day)).filter(index => index >= 0).sort((a, b) => a - b);
    const ranges: number[][] = [];
    indexes.forEach(index => {
        const range = ranges[ranges.length - 1];
        if (range && index - range[range.length - 1] <= 1) {
            range.push(index);
        } else {
            ranges.push([index]);
        }
    });
    const text = ranges
        .map(range => {
            const first = DAYS[range[0]].toLowerCase();
            const last = DAYS[range[range.length - 1]].toLowerCase();
            return first === last ? first : `${first}–${last}`;
        })
        .join(', ');
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// Turns "Godziny pracy: Poniedziałek, Wtorek 07:00-17:00 Sobota 8:00-12:00" into one entry per set of hours
export function parseOpeningHours(openingHours?: string | null): OpeningHours[] {
    const daysByHours = new Map<string, Set<string>>();
    for (const [, days, from, to] of (openingHours ?? '').matchAll(/([^\d]+?)\s*(\d{1,2}:\d{2})-(\d{1,2}:\d{2})/g)) {
        const hours = `${from.replace(/^0/, '')}–${to.replace(/^0/, '')}`;
        const names = daysByHours.get(hours) ?? new Set<string>();
        DAYS.filter(day => days.includes(day)).forEach(day => names.add(day));
        daysByHours.set(hours, names);
    }
    return [...daysByHours].map(([hours, days]) => ({ days: formatDays([...days]), hours }));
}

// Turns "Rodzeństwo uczęszczające do instytucji: 10.0% " into a label and a value, and skips 0% entries
export function parseDiscounts(discounts?: string[] | null): Discount[] {
    return (discounts ?? [])
        .map(discount => {
            const match = discount.trim().match(/^(.*):\s*(\d+(?:\.\d+)?)%$/);
            return match
                ? { label: match[1], value: `${Number(match[2]).toLocaleString('pl-PL')}%` }
                : { label: discount.trim(), value: '' };
        })
        .filter(({ value }) => value !== '0%');
}

export function splitPhones(phone?: string | null): string[] {
    return (phone ?? '').split(/[,;]/).map(number => number.trim()).filter(Boolean);
}

const WEBSITE = /^(https?:\/\/)?(www\.)?([^\s/@:.,]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i;

// The register also has "brak", e-mail and street addresses in this field, and sometimes several websites
export function getWebsite(website?: string | null): { url: string, label: string } | null {
    const label = website?.trim().split(/[\s,;]+/)[0] ?? '';
    // "www.name" alone has no domain ending
    if (!WEBSITE.test(label) || /^(https?:\/\/)?www\.[^./]+$/i.test(label)) {
        return null;
    }
    return { url: /^https?:/i.test(label) ? label : `http://${label}`, label };
}
