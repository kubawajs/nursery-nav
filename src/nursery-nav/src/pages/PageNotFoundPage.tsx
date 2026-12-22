import { Link as RouterLink } from "react-router-dom";
import { Button, Container, Stack, Typography } from "@mui/material";

import PathConstants from "../shared/pathConstants";
import Metadata from "../components/Metadata/Metadata";

export default function PageNotFoundPage() {
    const title = `Strona nie istnieje`;
    const image = `${import.meta.env.VITE_APP_API_URL}/images/favicon.ico`;

    return (
        <>
            <Metadata title={title} image={image} noIndex />
            <Container component="main" maxWidth="sm">
                <Stack justifyContent="center" alignItems="center" textAlign="center" gap={2} minHeight="70vh">
                    <Typography variant="h1">Strona nie istnieje</Typography>
                    <Typography color="text.secondary">
                        Przepraszamy, ale strona, której szukasz, nie istnieje. Sprawdź, czy adres URL jest poprawny.
                    </Typography>
                    <Button variant="contained" component={RouterLink} to={PathConstants.HOME}>Wróć do strony głównej</Button>
                </Stack>
            </Container>
        </>
    );
}
