import { useCallback } from "react";
import { Box, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import { getNearbyInstitutions, peekNearbyInstitutions } from "../../api/InstitutionsFetcher";
import { formatCity, formatStreet, getBasicPrice } from "../../shared/format";
import { getDetailsPath } from "../../shared/seo";
import { useLoaded } from "../../shared/useLoaded";

export default function NearbyInstitutions({ id }: { id: number }) {
    const loadNearby = useCallback(() => getNearbyInstitutions(id), [id]);
    // The page is complete without this section, so an error only leaves it out
    const { data: institutions } = useLoaded(loadNearby, () => peekNearbyInstitutions(id));

    if (!institutions?.length) {
        return null;
    }
    return (
        <Box component="section">
            <Typography variant="h5" component="h2" mb={1}>Placówki w pobliżu</Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {institutions.map((institution) => {
                    const price = getBasicPrice(institution);
                    return (
                        <Stack
                            key={institution.id}
                            component="li"
                            direction="row"
                            justifyContent="space-between"
                            gap={2}
                            sx={{ py: 1.25, borderTop: 1, borderColor: 'divider', fontSize: '0.9375rem' }}
                        >
                            <Box minWidth={0}>
                                <Link component={RouterLink} to={getDetailsPath(institution.id)} underline="hover" fontWeight={600} sx={{ overflowWrap: 'anywhere' }}>
                                    {institution.name}
                                </Link>
                                <Typography variant="body2" color="text.secondary">
                                    {[formatStreet(institution), formatCity(institution.city)].filter(Boolean).join(', ')}
                                </Typography>
                            </Box>
                            {price && <Box flexShrink={0} textAlign="right"><strong>{price.price}</strong><Typography variant="body2" color="text.secondary">{price.period}</Typography></Box>}
                        </Stack>
                    );
                })}
            </Box>
        </Box>
    );
}
