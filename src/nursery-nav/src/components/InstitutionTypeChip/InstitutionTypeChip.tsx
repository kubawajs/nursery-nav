import { Chip } from '@mui/material';
import { InstitutionType } from '../../shared/nursery.interface';
import { formatInstitutionType } from '../../shared/format';

export default function InstitutionTypeChip({ institutionType }: { institutionType: string }) {
    const color = institutionType === InstitutionType.NURSERY ? 'primary' : 'secondary';

    return (
        <Chip
            size="small"
            label={formatInstitutionType(institutionType)}
            sx={{ bgcolor: `${color}.light`, color: `${color}.dark` }}
        />
    );
}
