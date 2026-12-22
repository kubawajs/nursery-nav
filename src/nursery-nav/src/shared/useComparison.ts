import { useMemo, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'itemsToCompare';
export const MAX_COMPARED_ITEMS = 5;

const subscribe = (onChange: () => void) => {
    window.addEventListener('storage', onChange);
    return () => window.removeEventListener('storage', onChange);
};

const getSnapshot = () => localStorage.getItem(STORAGE_KEY) || '[]';

const save = (ids: number[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    // The browser only sends this event to other tabs, so tell this one too
    window.dispatchEvent(new Event('storage'));
};

export function useComparison() {
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => '[]');
    const comparedIds = useMemo(() => JSON.parse(snapshot) as number[], [snapshot]);

    const toggle = (id: number) => {
        const ids = JSON.parse(getSnapshot()) as number[];
        if (ids.includes(id)) {
            save(ids.filter(comparedId => comparedId !== id));
        } else if (ids.length < MAX_COMPARED_ITEMS) {
            save([...ids, id]);
        }
    };

    return { comparedIds, toggle, clear: () => save([]) };
}
