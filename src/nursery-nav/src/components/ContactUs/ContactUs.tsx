import { MailOutline } from "@mui/icons-material";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from "@mui/material";
import { useState } from "react";

export default function ContactUs() {
    const [open, setOpen] = useState(false);
    const contactMail = import.meta.env.VITE_APP_CONTACT_MAIL;

    if (!contactMail) {
        return null;
    }

    const handleClose = () => setOpen(false);

    return (
        <>
            <Button color="inherit" startIcon={<MailOutline />} onClick={() => setOpen(true)} sx={{ flexShrink: 0 }}>
                Kontakt
            </Button>
            <Dialog open={open} onClose={handleClose} aria-labelledby="contact-title">
                <DialogTitle id="contact-title" variant="h2">
                    Skontaktuj się z nami
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Jeśli masz pytania, uwagi lub sugestie, skontaktuj się z nami.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose}>Anuluj</Button>
                    <Button variant="contained" href={`mailto:${contactMail}`} onClick={handleClose}>Wyślij e-mail</Button>
                </DialogActions>
            </Dialog>
        </>
    );
}
