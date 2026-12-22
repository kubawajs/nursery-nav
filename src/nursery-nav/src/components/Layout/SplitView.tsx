import { ReactNode } from "react";
import { Box, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { HEADER_HEIGHT } from "../../shared/theme";

export const SCROLL_PANEL_ID = 'content-panel';

interface SplitViewProps {
    top?: ReactNode;
    content: ReactNode;
    map: ReactNode;
    /** What a phone shows, because it has no room for both */
    mobileView: 'content' | 'map';
}

export default function SplitView({ top, content, map, mobileView }: SplitViewProps) {
    const isDesktop = useMediaQuery(useTheme().breakpoints.up('md'), { noSsr: true });
    const isFullHeight = isDesktop || mobileView === 'map';

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: isFullHeight ? `calc(100dvh - ${HEADER_HEIGHT}px)` : 'auto' }}>
            {top}
            <Box component="main" sx={{ display: 'flex', flex: 1, minHeight: 0 }}>
                {(isDesktop || mobileView === 'content') && (
                    <Box id={SCROLL_PANEL_ID} sx={{ width: { xs: '100%', md: '50%' }, overflowY: { md: 'auto' }, position: 'relative' }}>
                        {content}
                    </Box>
                )}
                {(isDesktop || mobileView === 'map') && (
                    // The stacking context keeps the map's own layers below menus and the filters
                    <Box sx={{ flex: 1, position: 'relative', isolation: 'isolate', bgcolor: '#edf1f7' }}>
                        {map}
                    </Box>
                )}
            </Box>
        </Box>
    );
}
