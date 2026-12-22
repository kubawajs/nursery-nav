import { Box, Button, Card, IconButton, Link, Rating, Stack, Typography } from '@mui/material';
import { Accessible, Add, Check, Language, MailOutline, PhoneOutlined, Schedule } from '@mui/icons-material';
import { Link as RouterLink, generatePath } from 'react-router-dom';

import InstitutionTypeChip from '../InstitutionTypeChip/InstitutionTypeChip';
import { InstitutionListItem } from '../../shared/nursery.interface';
import PathConstants from '../../shared/pathConstants';
import {
    SUSPENDED_TEXT, formatAvailability, formatCity, formatStreet, getBasicPrice, getWebsite, parseOpeningHours, splitPhones
} from '../../shared/format';
import { MAX_COMPARED_ITEMS, useComparison } from '../../shared/useComparison';

function getAvailabilityText({ capacity, kidsEnrolled, isAvailable, businessActivitySuspended }: InstitutionListItem): string {
    if (businessActivitySuspended) {
        return SUSPENDED_TEXT;
    }
    if (capacity == null || kidsEnrolled == null) {
        return isAvailable ? 'Są wolne miejsca' : 'Brak wolnych miejsc';
    }
    return formatAvailability(capacity - kidsEnrolled);
}

function getAvailabilityColor({ isAvailable, businessActivitySuspended }: InstitutionListItem): string {
    if (businessActivitySuspended) {
        return 'error.main';
    }
    return isAvailable ? 'success.main' : 'text.secondary';
}

export function ListComponentItem({ institution }: { institution: InstitutionListItem }) {
    const { comparedIds, toggle } = useComparison();
    const isCompared = comparedIds.includes(institution.id);

    const price = getBasicPrice(institution);
    const address = [formatStreet(institution), formatCity(institution.city)].filter(Boolean).join(', ');
    const openingHours = parseOpeningHours(institution.openingHours);
    const website = getWebsite(institution.website);
    const [phone] = splitPhones(institution.phone);

    return (
        <Card component="article" variant="outlined" sx={{ borderRadius: '16px', p: { xs: 2, sm: 2.5 }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
                <Stack gap={1} minWidth={0}>
                    <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1.25}>
                        <InstitutionTypeChip institutionType={institution.institutionType} />
                        {institution.isAdaptedToDisabledChildren && (
                            <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Accessible sx={{ fontSize: '1rem' }} />Dostosowany
                            </Typography>
                        )}
                        {institution.rating && <Rating size="small" value={institution.rating} precision={0.1} readOnly />}
                    </Stack>
                    <Typography variant="h4" component="h2" sx={{ overflowWrap: 'anywhere' }}>
                        <Link
                            component={RouterLink}
                            to={generatePath(PathConstants.INSTITUTION_DETAILS, { id: String(institution.id) })}
                            color="text.primary"
                            underline="hover"
                        >
                            {institution.name}
                        </Link>
                    </Typography>
                    <Typography color="text.secondary" fontSize="0.9375rem">{address}</Typography>
                </Stack>
                <Box textAlign="right" flexShrink={0}>
                    {price ? (
                        <>
                            <Typography variant="h3" component="p">{price.price}</Typography>
                            <Typography variant="body2" color="text.secondary">{price.period}</Typography>
                        </>
                    ) : (
                        <Typography variant="body2" color="text.secondary">Brak ceny</Typography>
                    )}
                </Box>
            </Stack>
            <Stack direction="row" flexWrap="wrap" justifyContent="space-between" alignItems="center" gap={1}>
                <Stack direction="row" flexWrap="wrap" alignItems="center" columnGap={2} rowGap={0.5}>
                    <Typography variant="body2" fontWeight={600} color={getAvailabilityColor(institution)}>
                        {getAvailabilityText(institution)}
                    </Typography>
                    {openingHours.length === 1 && (
                        <Typography variant="body2" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                            <Schedule sx={{ fontSize: '1rem' }} />{openingHours[0].hours}
                        </Typography>
                    )}
                </Stack>
                <Stack direction="row" alignItems="center" sx={{ ml: { sm: 'auto' } }}>
                    {phone && (
                        <IconButton color="primary" aria-label="Zadzwoń do placówki" href={`tel:${phone}`} sx={{ width: 44, height: 44 }}>
                            <PhoneOutlined fontSize="small" />
                        </IconButton>
                    )}
                    {institution.email && (
                        <IconButton color="primary" aria-label="Napisz wiadomość email" href={`mailto:${institution.email}`} sx={{ width: 44, height: 44 }}>
                            <MailOutline fontSize="small" />
                        </IconButton>
                    )}
                    {website && (
                        <IconButton color="primary" aria-label="Odwiedź stronę internetową" href={website.url} sx={{ width: 44, height: 44 }}>
                            <Language fontSize="small" />
                        </IconButton>
                    )}
                    <Button
                        variant={isCompared ? 'contained' : 'outlined'}
                        startIcon={isCompared ? <Check /> : <Add />}
                        aria-pressed={isCompared}
                        disabled={!isCompared && comparedIds.length >= MAX_COMPARED_ITEMS}
                        onClick={() => toggle(institution.id)}
                        sx={{ ml: 1 }}
                    >
                        {isCompared ? 'W porównaniu' : 'Porównaj'}
                    </Button>
                </Stack>
            </Stack>
        </Card>
    );
}
