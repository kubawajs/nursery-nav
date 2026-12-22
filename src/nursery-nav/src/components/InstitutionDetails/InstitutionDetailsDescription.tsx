import { Box, LinearProgress, Paper, Stack, Typography } from "@mui/material";
import { Schedule } from "@mui/icons-material";

import { Institution } from "../../shared/nursery.interface";
import { formatAvailability, parseDiscounts, parseOpeningHours } from "../../shared/format";

function Availability({ capacity, kidsEnrolled }: Institution) {
    const hasData = capacity != null && kidsEnrolled != null;
    const freePlaces = hasData ? capacity - kidsEnrolled : 0;
    const updateDate = import.meta.env.VITE_APP_DATA_SOURCE_UPDATE_DATE;

    return (
        <Paper variant="outlined" sx={{ borderRadius: '16px', px: 2.75, py: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Stack direction="row" flexWrap="wrap" justifyContent="space-between" alignItems="baseline" gap={1}>
                <Typography variant="h3" component="h2" color={freePlaces > 0 ? 'success.main' : 'text.primary'}>
                    {hasData ? formatAvailability(freePlaces) : 'Brak danych o wolnych miejscach'}
                </Typography>
                {hasData && <Typography color="text.secondary" fontSize="0.9375rem">Zajęte: {kidsEnrolled} z {capacity}</Typography>}
            </Stack>
            {hasData && capacity > 0 && (
                <LinearProgress
                    variant="determinate"
                    value={Math.min(100, 100 * kidsEnrolled / capacity)}
                    aria-label="Zajęte miejsca"
                    sx={{ height: 10, borderRadius: '5px', bgcolor: 'success.light' }}
                />
            )}
            <Typography variant="body2" color="text.secondary">
                {updateDate && `Ostatnia aktualizacja danych: ${updateDate}. `}Aktualną liczbę miejsc potwierdź w placówce.
            </Typography>
        </Paper>
    );
}

export default function InstitutionDetailsDescription(institution: Institution) {
    const openingHours = parseOpeningHours(institution.openingHours);
    const discounts = parseDiscounts(institution.discounts);

    return (
        <>
            {!institution.businessActivitySuspended && <Availability {...institution} />}
            <Paper variant="outlined" sx={{ borderRadius: '16px', px: 2.75, py: 2.5, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                <Stack direction="row" gap={1.75}>
                    <Schedule color="primary" />
                    <Box>
                        <Typography component="h2" variant="body2" color="text.secondary">Godziny otwarcia</Typography>
                        {openingHours.map(({ days, hours }) => (
                            <Typography key={hours} fontWeight={600}>{days}, {hours}</Typography>
                        ))}
                        {openingHours.length === 0 && <Typography>Brak informacji</Typography>}
                    </Box>
                </Stack>
                <Box>
                    <Typography variant="h5" component="h2" mb={1}>Zniżki</Typography>
                    {discounts.length > 0 ? (
                        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                            {discounts.map(({ label, value }, index) => (
                                <Stack
                                    key={index}
                                    component="li"
                                    direction="row"
                                    justifyContent="space-between"
                                    gap={2}
                                    sx={{ py: 1.25, borderTop: 1, borderColor: 'divider', fontSize: '0.9375rem' }}
                                >
                                    <span>{label}</span>
                                    <strong>{value}</strong>
                                </Stack>
                            ))}
                        </Box>
                    ) : (
                        <Typography color="text.secondary">Brak zniżek</Typography>
                    )}
                </Box>
            </Paper>
        </>
    );
}
