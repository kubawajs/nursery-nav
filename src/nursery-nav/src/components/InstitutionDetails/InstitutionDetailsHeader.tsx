import { Alert, Box, Paper, Rating, Stack, Typography } from "@mui/material";
import { Accessible } from "@mui/icons-material";

import InstitutionTypeChip from "../InstitutionTypeChip/InstitutionTypeChip";
import { Institution } from "../../shared/nursery.interface";
import { formatCity, formatPrice, formatStreet } from "../../shared/format";

function getPrices(institution: Institution) {
    return [
        { label: 'miesięcznie', price: institution.basicPricePerMonth },
        { label: 'za godzinę', price: institution.basicPricePerHour },
        { label: 'pobyt powyżej 10 godzin', price: institution.extendedStayOver10H },
        { label: 'wyżywienie za miesiąc', price: institution.foodPricePerMonth },
        { label: 'wyżywienie za dzień', price: institution.foodPricePerDay },
    ].filter((item): item is { label: string, price: number } => Boolean(item.price && item.price > 0));
}

export default function InstitutionDetailsHeader(institution: Institution) {
    const prices = getPrices(institution);
    const address = [formatStreet(institution.address), formatCity(institution.address.city)].filter(Boolean).join(', ');

    return (
        <>
            <Stack gap={1.25}>
                <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.5}>
                    <InstitutionTypeChip institutionType={institution.institutionType} />
                    {institution.isAdaptedToDisabledChildren && (
                        <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Accessible sx={{ fontSize: '1rem' }} />Dostosowany do dzieci z niepełnosprawnościami
                        </Typography>
                    )}
                    {institution.rating && <Rating size="small" value={institution.rating} precision={0.1} readOnly />}
                </Stack>
                <Typography variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.125rem' }, overflowWrap: 'anywhere', textWrap: 'balance' }}>
                    {institution.name}
                </Typography>
                <Typography color="text.secondary">{address}</Typography>
            </Stack>
            {institution.businessActivitySuspended && (
                <Alert severity="error" sx={{ borderRadius: '16px' }}>Według rejestru ta placówka zawiesiła działalność.</Alert>
            )}
            {prices.length > 0 ? (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 2 }}>
                    {prices.map(({ label, price }, index) => (
                        <Paper
                            key={label}
                            variant={index === 0 ? 'elevation' : 'outlined'}
                            elevation={0}
                            sx={{
                                borderRadius: '16px',
                                px: 2.5,
                                py: 2.25,
                                ...(index === 0 && { bgcolor: 'primary.main', color: 'primary.contrastText' })
                            }}
                        >
                            <Typography component="p" sx={{ fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.2 }}>{formatPrice(price)}</Typography>
                            <Typography fontSize="0.9375rem" color={index === 0 ? 'inherit' : 'text.secondary'}>{label}</Typography>
                        </Paper>
                    ))}
                </Box>
            ) : (
                <Typography color="text.secondary">Brak informacji o cenie.</Typography>
            )}
        </>
    );
}
