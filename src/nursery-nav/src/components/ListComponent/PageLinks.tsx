import { Pagination, PaginationItem } from "@mui/material";
import { Link as RouterLink, useParams } from "react-router-dom";

import { getListPath } from "../../shared/seo";

/** Links to the pages of a region or city list. Visitors can scroll instead, but search engines need addresses. */
export default function PageLinks({ page, totalPages }: { page: number, totalPages: number }) {
    const { voivodeship, city } = useParams();

    return (
        <Pagination
            page={page}
            count={totalPages}
            aria-label="Strony listy"
            getItemAriaLabel={(type, number) => {
                const labels: Record<string, string> = { previous: 'Poprzednia strona', next: 'Następna strona' };
                return labels[type] ?? `Strona ${number}`;
            }}
            renderItem={(item) => item.disabled
                // The first page has no previous one and the last page no next one, so there is nothing to link to
                ? <PaginationItem {...item} />
                : <PaginationItem component={RouterLink} to={getListPath(voivodeship, city, item.page ?? 1)} {...item} />
            }
            sx={{ display: 'flex', justifyContent: 'center', py: 2 }}
        />
    );
}
