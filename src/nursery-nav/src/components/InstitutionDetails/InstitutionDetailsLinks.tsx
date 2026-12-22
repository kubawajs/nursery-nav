import { Language, MailOutline, PhoneOutlined } from "@mui/icons-material";
import { Button, Stack } from "@mui/material";
import { Institution } from "../../shared/nursery.interface";
import { getWebsite, splitPhones } from "../../shared/format";

export default function InstitutionDetailsLinks({ phone, email, ...institution }: Institution) {
    const website = getWebsite(institution.website);

    return (
        <Stack direction="row" flexWrap="wrap" alignItems="center" gap={1}>
            {email && (
                <Button variant="contained" color="secondary" size="large" href={`mailto:${email}`} sx={{ minHeight: 50, px: 3, mr: 1 }}>
                    Napisz wiadomość
                </Button>
            )}
            {splitPhones(phone).map(number => (
                <Button key={number} href={`tel:${number}`} startIcon={<PhoneOutlined />} aria-label={`Zadzwoń do placówki: ${number}`}>{number}</Button>
            ))}
            {email && (
                <Button href={`mailto:${email}`} startIcon={<MailOutline />} sx={{ overflowWrap: 'anywhere' }}>{email}</Button>
            )}
            {website && (
                <Button href={website.url} startIcon={<Language />} sx={{ overflowWrap: 'anywhere' }}>{website.label}</Button>
            )}
        </Stack>
    );
}
