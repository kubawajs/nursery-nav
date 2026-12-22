import { Box, Container, Link, List, ListItem, ListItemText, Paper, Stack, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";

import PathConstants from "../shared/pathConstants";
import Metadata from "../components/Metadata/Metadata";

export default function AboutPage() {
    const title = `O aplikacji - ${import.meta.env.VITE_APP_NAME}`;
    const description = "Informacje o aplikacji";
    const image = `${import.meta.env.VITE_APP_API_URL}/favicon.ico`;

    return (
        <>
            <Metadata title={title} description={description} image={image} canonicalPath={PathConstants.ABOUT} />
            <Container component="main" maxWidth="md" sx={{ py: { xs: 2, md: 5 } }}>
                <Paper variant="outlined" sx={{ borderRadius: '16px', px: { xs: 2.5, md: 6 }, py: { xs: 3, md: 5 } }}>
                    <Stack direction="column" spacing={2}>
                        <Typography variant="h1">O projekcie</Typography>
                        <Typography variant="body1">
                            Celem projektu <Link component={RouterLink} to={PathConstants.HOME}>{import.meta.env.VITE_APP_NAME}</Link> jest ułatwienie rodzicom wyszukiwania pobliskich żłobków i przedszkoli.
                            Dzięki intuicyjnemu interfejsowi, użytkownicy mogą szybko znaleźć idealne miejsce dla swojego dziecka, spełniające ich wymagania i oczekiwania.
                        </Typography>
                        <Typography variant="h2" pt={2}>Funkcje</Typography>
                        <Typography variant="body1" component="div">
                            <List disablePadding>
                                <ListItem disableGutters>
                                    <ListItemText><strong>Mapa z pinezkami:</strong> Widok mapy pokazujący lokalizacje żłobków i przedszkoli.</ListItemText>
                                </ListItem>
                                <ListItem disableGutters>
                                    <ListItemText><strong>Szczegóły instytucji:</strong> Informacje o wybranej placówce.</ListItemText>
                                </ListItem>
                                <ListItem disableGutters>
                                    <ListItemText><strong>Porównanie instytucji:</strong> Porównanie cech wybranych placówek.</ListItemText>
                                </ListItem>
                                <ListItem disableGutters>
                                    <ListItemText><strong>Integracja z API:</strong> API z bieżąco aktualizowaną bazą danych</ListItemText>
                                </ListItem>
                            </List>
                        </Typography>
                        <Typography variant="h2" pt={2}>Technologie</Typography>
                        <Typography variant="body1">
                            Projekt wykorzystuje technologie takie jak React, Typescript, NestJS, oraz biblioteki MUI i React Leaflet.
                            Kod źródłowy aplikacji dostępny jest pod adresem URL: <Link href="https://github.com/kubawajs/nursery-nav">github.com/kubawajs/nursery-nav</Link>.
                        </Typography>
                        <Typography variant="h2" pt={2}>Dane</Typography>
                        <Typography variant="body1">
                            Projekt wykorzystuje dane z serwisu Otwarte Dane.
                        </Typography>
                        <Typography variant="body1">
                            Źródło: <Link href="https://dane.gov.pl/pl/dataset/2106,rejestr-zobkow-lista-instytucji">Rejestr Żłobków - lista instytucji</Link>.
                        </Typography>
                        <Typography variant="h2" pt={2}>Autor</Typography>
                        <Box>
                            <Link href="https://www.wajs-dev.net"><img src="/author.png" alt="Author's logo" width="96px" height="96px" /></Link>
                        </Box>
                    </Stack>
                </Paper>
            </Container>
        </>
    );
}
