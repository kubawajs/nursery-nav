import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { Button, Container, Stack, Typography } from "@mui/material";
import { ArrowBackIosNew } from "@mui/icons-material";

import Comparison from "../components/Comparison/Comparison";
import Metadata from "../components/Metadata/Metadata";
import PathConstants from "../shared/pathConstants";

export default function ComparisonPage() {
    const title = `Porównanie Żłobków i Klubów Dziecięcych | ${import.meta.env.VITE_APP_NAME}`;
    const description = "Porównaj wybrane żłobki i kluby dziecięce. Sprawdź dostępność miejsc, ceny oraz opinie o placówkach.";
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;

    const ids = useSearchParams()[0].get("ids");
    const idsArr: string[] = ids ? ids.split(",") : [];
    const institutionIds: number[] = idsArr.map(id => parseInt(id));

    const displayError = !institutionIds || institutionIds.length <= 0 || institutionIds.length > 5;
    const heading = !institutionIds || institutionIds.length <= 0 ? "Brak wybranych placówek do porównania" : institutionIds.length > 5 ? "Możesz porównać maksymalnie 5 placówek" : "";

    return (
        <>
            <Metadata title={title} description={description} image={image} noIndex />
            <Container component="main" maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>
                {displayError ? (
                    <Stack alignItems="center" textAlign="center" gap={2} py={10}>
                        <Typography variant="h1">{heading}</Typography>
                        <Typography color="text.secondary">Dodaj placówki przyciskiem „Porównaj” na liście.</Typography>
                        <Button variant="contained" component={RouterLink} to={PathConstants.HOME}>Przejdź do listy</Button>
                    </Stack>
                ) : (
                    <>
                        <Button component={RouterLink} to={PathConstants.HOME} startIcon={<ArrowBackIosNew sx={{ fontSize: '0.875rem !important' }} />} sx={{ ml: -1.5 }}>
                            Wróć do listy
                        </Button>
                        <Typography variant="h1" mt={1} mb={3}>Porównanie placówek</Typography>
                        <Comparison ids={institutionIds} />
                    </>
                )}
            </Container>
        </>
    );
}
