/** Totals per region and city, computed from the newest data file during the build. See prerender/data.ts. */
declare module 'virtual:places' {
    export interface PlaceTotals {
        count: number;
        freePlaces: number;
        /** Median monthly price */
        price: number | null;
    }

    export const voivodeships: Record<string, PlaceTotals>;
    /** Cities with at least three institutions, the largest first */
    export const cities: ({ name: string, voivodeship: string } & PlaceTotals)[];
    /** Institutions that share their name with another one in the same city */
    export const sharedNameIds: number[];
}
