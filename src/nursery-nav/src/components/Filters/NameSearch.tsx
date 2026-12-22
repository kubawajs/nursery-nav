import { useMemo, useRef, useState } from "react";
import { generatePath, useNavigate } from "react-router-dom";
import { Autocomplete, InputAdornment, TextField, debounce } from "@mui/material";
import { Search } from "@mui/icons-material";

import { getInstitutionAutocomplete } from "../../api/InstitutionsFetcher";
import PathConstants from "../../shared/pathConstants";
import { InstitutionAutocomplete } from "../../shared/nursery.interface";

export default function NameSearch() {
    const navigate = useNavigate();
    const [options, setOptions] = useState<InstitutionAutocomplete[]>([]);

    const [inputValue, setInputValue] = useState('');
    const latestSearch = useRef('');

    const loadOptions = useMemo(() => debounce(async (value: string) => {
        const search = value.trim();
        latestSearch.current = search;
        const results = search ? await getInstitutionAutocomplete(search).catch(() => []) : [];
        // A slow answer to an earlier search must not replace the current one
        if (search === latestSearch.current) {
            setOptions(results);
        }
    }, 250), []);

    return (
        <Autocomplete
            id="nameSearch"
            onChange={(_event, value) => {
                if (value) {
                    navigate(generatePath(PathConstants.INSTITUTION_DETAILS, { id: String(value.id) }));
                }
            }}
            onInputChange={(_event, value) => {
                setInputValue(value);
                loadOptions(value);
            }}
            options={options}
            getOptionKey={(option) => option.id}
            getOptionLabel={(option) => option.name}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            noOptionsText={inputValue.trim() ? "Brak wyników" : "Wpisz nazwę żłobka lub klubu dziecięcego"}
            forcePopupIcon={false}
            size="small"
            renderInput={(params) => (
                <TextField
                    {...params}
                    placeholder="Szukaj po nazwie"
                    slotProps={{
                        htmlInput: { ...params.inputProps, 'aria-label': 'Nazwa placówki' },
                        input: {
                            ...params.InputProps,
                            startAdornment: <InputAdornment position="start"><Search /></InputAdornment>
                        }
                    }}
                />
            )}
        />
    );
}
