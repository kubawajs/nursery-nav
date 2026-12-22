import React from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import { CssBaseline } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { HelmetProvider } from "react-helmet-async";
import { SpeedInsights } from '@vercel/speed-insights/react';

import Navigation from "../Navigation/Navigation";
import { theme } from "../../shared/theme";

interface InstitutionContextValue {
    /** Institutions that match the filters, null when nothing is filtered out, undefined until that is known */
    institutionIds: number[] | null | undefined;
    setInstitutionIds: (ids: number[] | null) => void;
}

export const InstitutionContext = React.createContext<InstitutionContextValue>({
    institutionIds: undefined,
    setInstitutionIds: () => { },
});

export default function Layout() {
    const [institutionIds, setInstitutionIds] = React.useState<number[] | null>();

    const { pathname } = useLocation();
    const navigationType = useNavigationType();

    // On phones the whole page scrolls, so a new page must not start where the last one was.
    // Going back keeps the position.
    React.useEffect(() => {
        if (navigationType !== 'POP') {
            window.scrollTo(0, 0);
        }
    }, [pathname, navigationType]);

    return (
        <InstitutionContext.Provider value={{ institutionIds, setInstitutionIds }}>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <HelmetProvider>
                    <SpeedInsights />
                    <Navigation />
                    <Outlet />
                </HelmetProvider>
            </ThemeProvider>
        </InstitutionContext.Provider>
    );
}
