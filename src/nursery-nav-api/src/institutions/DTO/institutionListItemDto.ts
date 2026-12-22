import { ApiProperty } from "@nestjs/swagger";
import { InstitutionType } from "../../shared/models/institutionType";

export class InstitutionListItemDto {
    @ApiProperty()
    id: number;

    @ApiProperty()
    institutionType: InstitutionType;

    @ApiProperty()
    name: string;

    @ApiProperty()
    website: string;

    @ApiProperty()
    email: string;

    @ApiProperty()
    phone: string;

    @ApiProperty()
    basicPricePerMonth: number;

    @ApiProperty()
    basicPricePerHour: number;

    @ApiProperty()
    isAdaptedToDisabledChildren: boolean;

    @ApiProperty()
    isAvailable: boolean;

    @ApiProperty()
    businessActivitySuspended: boolean;

    @ApiProperty()
    capacity: number;

    @ApiProperty()
    kidsEnrolled: number;

    @ApiProperty()
    openingHours: string;

    @ApiProperty()
    city: string;

    @ApiProperty()
    street: string;

    @ApiProperty()
    houseNumber: string;

    @ApiProperty()
    localNumber: string;

    @ApiProperty()
    rating: number;
}