import React from "react";
import { Outlet } from "react-router-dom";
import { CssBaseline } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import { HelmetProvider } from "react-helmet-async";
import { SpeedInsights } from '@vercel/speed-insights/react';

import Navigation from "../Navigation/Navigation";
import { theme } from "../../shared/theme";

export const InstitutionContext = React.createContext({
    institutionIds: [] as number[],
    setInstitutionIds: (_ids: number[]) => { },
});

export default function Layout() {
    const [institutionIds, setInstitutionIds] = React.useState<number[]>([]);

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
