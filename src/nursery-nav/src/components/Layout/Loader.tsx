import { Box, CircularProgress } from "@mui/material";

export default function Loader() {
    return (
        <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', minHeight: 200 }}>
            <CircularProgress aria-label="Ładowanie" />
        </Box>
    );
}
