import { Box, Link, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import { getCities, getListPath, voivodeshipNames } from "../../shared/seo";

interface ListHeaderProps {
    heading: string;
    summary?: string | null;
    voivodeship?: string;
    city?: string;
}

/** The heading of a list and links to the smaller areas inside it */
export default function ListHeader({ heading, summary, voivodeship, city }: ListHeaderProps) {
    let areas: { name: string, path: string }[] = [];
    if (!voivodeship) {
        areas = voivodeshipNames.map((name) => ({ name: name.toLocaleLowerCase('pl'), path: getListPath(name) }));
    } else if (!city) {
        areas = getCities(voivodeship).map(({ name, count }) => ({ name: `${name} (${count})`, path: getListPath(voivodeship, name) }));
    }

    return (
        <Stack gap={0.75} mb={1}>
            <Typography variant="h2" component="h1">{heading}</Typography>
            {summary && <Typography color="text.secondary" fontSize="0.9375rem">{summary}</Typography>}
            {areas.length > 0 && (
                <Box component="details" key={voivodeship} sx={{ fontSize: '0.9375rem' }}>
                    <Box component="summary" sx={{ cursor: 'pointer', color: 'primary.main', fontWeight: 600, py: 1 }}>
                        {voivodeship ? 'Miasta w województwie' : 'Województwa'}
                    </Box>
                    <Box component="ul" sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 2, listStyle: 'none', m: 0, p: 0 }}>
                        {areas.map(({ name, path }) => (
                            <li key={path}>
                                <Link component={RouterLink} to={path} underline="hover" sx={{ display: 'inline-block', py: 0.75 }}>{name}</Link>
                            </li>
                        ))}
                    </Box>
                </Box>
            )}
        </Stack>
    );
}
