import { Box, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from "@mui/material";
import { ReactNode, useEffect, useState } from "react";
import { generatePath } from "react-router-dom";

import InstitutionTypeChip from "../InstitutionTypeChip/InstitutionTypeChip";
import { getInstitutionsDetails } from "../../api/InstitutionsFetcher";
import { Institution } from "../../shared/nursery.interface";
import PathConstants from "../../shared/pathConstants";
import {
    formatAvailability, formatCity, formatPrice, formatStreet, getBasicPrice, parseDiscounts, parseOpeningHours
} from "../../shared/format";

export interface ComparisonProps {
    ids: number[];
}

const NO_DATA = 'Brak informacji';

function getFoodPrice({ foodPricePerMonth, foodPricePerDay }: Institution): string {
    if (foodPricePerMonth) {
        return `${formatPrice(foodPricePerMonth)} miesięcznie`;
    }
    return foodPricePerDay ? `${formatPrice(foodPricePerDay)} za dzień` : NO_DATA;
}

function getAvailability({ capacity, kidsEnrolled }: Institution): ReactNode {
    if (capacity == null || kidsEnrolled == null) {
        return NO_DATA;
    }
    const freePlaces = capacity - kidsEnrolled;
    return (
        <Box component="span" sx={{ fontWeight: 600, color: freePlaces > 0 ? 'success.main' : 'text.secondary' }}>
            {formatAvailability(freePlaces)}
        </Box>
    );
}

const rows: { label: string, render: (institution: Institution) => ReactNode }[] = [
    { label: 'Typ', render: ({ institutionType }) => <InstitutionTypeChip institutionType={institutionType} /> },
    {
        label: 'Cena',
        render: (institution) => {
            const price = getBasicPrice(institution);
            return price ? <><Typography variant="h3" component="span">{price.price}</Typography> {price.period}</> : NO_DATA;
        }
    },
    { label: 'Wyżywienie', render: getFoodPrice },
    { label: 'Pobyt powyżej 10 godzin', render: ({ extendedStayOver10H }) => extendedStayOver10H ? formatPrice(extendedStayOver10H) : NO_DATA },
    { label: 'Wolne miejsca', render: getAvailability },
    {
        label: 'Godziny otwarcia',
        render: ({ openingHours }) => {
            const hours = parseOpeningHours(openingHours);
            return hours.length > 0 ? hours.map(({ days, hours }) => <div key={hours}>{days}, {hours}</div>) : NO_DATA;
        }
    },
    {
        label: 'Zniżki',
        render: ({ discounts }) => {
            const parsedDiscounts = parseDiscounts(discounts);
            return parsedDiscounts.length > 0
                ? parsedDiscounts.map(({ label, value }, index) => <div key={index}>{label} <strong>{value}</strong></div>)
                : 'Brak zniżek';
        }
    },
    { label: 'Dostosowanie do dzieci z niepełnosprawnościami', render: ({ isAdaptedToDisabledChildren }) => isAdaptedToDisabledChildren ? 'Tak' : 'Nie' },
];

export default function Comparison({ ids }: ComparisonProps) {
    const [institutions, setInstitutions] = useState<Institution[]>([]);
    // The page builds a new array on every render, so compare the ids by value
    const idsKey = ids.join(',');

    useEffect(() => {
        const fetchInstitutions = async () => {
            setInstitutions(await getInstitutionsDetails(idsKey.split(',').map(Number)));
        };

        fetchInstitutions();
    }, [idsKey]);

    const labelCellStyles = {
        position: { md: 'sticky' },
        left: 0,
        zIndex: 1,
        bgcolor: 'background.paper',
        width: { xs: 120, md: 220 },
        overflowWrap: 'anywhere',
        hyphens: 'auto',
        color: 'text.secondary',
        fontWeight: 500,
    };

    return (
        <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: '16px' }}>
            <Table
                sx={{
                    tableLayout: 'fixed',
                    minWidth: { xs: 120 + institutions.length * 180, md: 220 + institutions.length * 200 },
                    '& td, & th': { verticalAlign: 'top', borderColor: 'divider', px: { xs: 1.5, md: 2.5 }, py: 2, fontSize: '0.9375rem' },
                    '& tbody tr:last-child > *': { borderBottom: 0 }
                }}
            >
                <TableHead>
                    <TableRow>
                        <TableCell sx={labelCellStyles} />
                        {institutions.map((institution) => (
                            <TableCell key={institution.id} component="th" scope="col">
                                <Typography variant="h4" component="h2" sx={{ overflowWrap: 'anywhere' }}>{institution.name}</Typography>
                                <Typography fontSize="0.9375rem" color="text.secondary" mt={0.5}>
                                    {[formatStreet(institution.address), formatCity(institution.address.city)].filter(Boolean).join(', ')}
                                </Typography>
                            </TableCell>
                        ))}
                    </TableRow>
                </TableHead>
                <TableBody>
                    {rows.map(({ label, render }) => (
                        <TableRow key={label}>
                            <TableCell component="th" scope="row" sx={labelCellStyles}>{label}</TableCell>
                            {institutions.map((institution) => (
                                <TableCell key={institution.id}>{render(institution)}</TableCell>
                            ))}
                        </TableRow>
                    ))}
                    <TableRow>
                        <TableCell sx={labelCellStyles} />
                        {institutions.map((institution) => (
                            <TableCell key={institution.id}>
                                <Button variant="contained" href={generatePath(PathConstants.INSTITUTION_DETAILS, { id: String(institution.id) })}>Zobacz więcej</Button>
                            </TableCell>
                        ))}
                    </TableRow>
                </TableBody>
            </Table>
        </TableContainer>
    );
}
