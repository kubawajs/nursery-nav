import { Button, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

import PathConstants from '../../shared/pathConstants';
import { MAX_COMPARED_ITEMS, useComparison } from '../../shared/useComparison';

export default function ComparisonBar() {
    const { comparedIds, clear } = useComparison();

    if (comparedIds.length === 0) {
        return null;
    }

    return (
        <Paper
            elevation={0}
            sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                bgcolor: 'text.primary',
                color: 'common.white',
                borderRadius: '14px',
                py: 1.25,
                pl: 2.5,
                pr: 1.25,
            }}
        >
            <Typography fontSize="0.9375rem" noWrap>Wybrane: {comparedIds.length} z {MAX_COMPARED_ITEMS}</Typography>
            <Stack direction="row" gap={0.5}>
                <Button color="inherit" onClick={clear} aria-label="Wyczyść porównanie">Wyczyść</Button>
                <Button
                    component={RouterLink}
                    to={{ pathname: PathConstants.COMPARISON, search: `ids=${comparedIds.join(',')}` }}
                    sx={{ bgcolor: 'common.white', color: 'text.primary', '&:hover': { bgcolor: 'primary.light' } }}
                >
                    Porównaj
                </Button>
            </Stack>
        </Paper>
    );
}
