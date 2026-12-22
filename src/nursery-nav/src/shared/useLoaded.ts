import { useCallback, useEffect, useState } from 'react';

/**
 * Loads data when the component appears and when `load` changes, so pass a stable function.
 * `peek` returns the data if it is already here, and then the first render shows it.
 */
export function useLoaded<T>(load: () => Promise<T>, peek?: () => T | undefined) {
    const [state, setState] = useState<{ data?: T, error?: unknown }>(() => ({ data: peek?.() }));
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        const data = peek?.();
        if (data !== undefined) {
            setState((previous) => previous.data === data ? previous : { data });
            return;
        }

        let isCurrent = true;
        setState({});
        load().then(
            (data) => isCurrent && setState({ data }),
            (error) => isCurrent && setState({ error })
        );
        return () => { isCurrent = false; };
        // `peek` reads the same data as `load`, so it changes together with it
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, attempt]);

    const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

    return { ...state, retry };
}
