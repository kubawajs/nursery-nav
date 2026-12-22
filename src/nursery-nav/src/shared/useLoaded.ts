import { useCallback, useEffect, useState } from 'react';

/** Loads data when the component appears and when `load` changes, so pass a stable function */
export function useLoaded<T>(load: () => Promise<T>) {
    const [state, setState] = useState<{ data?: T, error?: unknown }>({});
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let isCurrent = true;
        setState({});
        load().then(
            (data) => isCurrent && setState({ data }),
            (error) => isCurrent && setState({ error })
        );
        return () => { isCurrent = false; };
    }, [load, attempt]);

    const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

    return { ...state, retry };
}
