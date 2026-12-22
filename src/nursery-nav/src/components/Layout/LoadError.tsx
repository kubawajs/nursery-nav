import { Button, Stack, Typography } from "@mui/material";

interface LoadErrorProps {
    onRetry: () => void;
}

export default function LoadError({ onRetry }: LoadErrorProps) {
    return (
        <Stack role="alert" alignItems="center" justifyContent="center" textAlign="center" gap={1.5} sx={{ p: 3, height: '100%' }}>
            <Typography>Nie udało się wczytać danych.</Typography>
            <Button variant="outlined" onClick={onRetry} sx={{ bgcolor: 'background.paper' }}>Spróbuj ponownie</Button>
        </Stack>
    );
}
