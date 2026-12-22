import { ApiProperty } from "@nestjs/swagger";

export default class PaginatedResult<T> {
    @ApiProperty()
    totalItems: number;

    @ApiProperty()
    pageIndex: number;

    @ApiProperty()
    pageSize: number;

    @ApiProperty()
    totalPages: number;

    @ApiProperty({ description: 'Ids of all matching institutions. Only on the first page of a filtered list, otherwise empty.' })
    ids: number[];

    @ApiProperty()
    items: T[];
}