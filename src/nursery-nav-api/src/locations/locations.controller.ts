import { Controller, Get, HttpCode, Inject, UseInterceptors } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { LocationDto } from './DTO/locationDto';
import { CacheControlInterceptor } from '../shared/cache/cache-control.interceptor';
import { LocationsMongoDbService } from './locations.mongodb.service';

@Controller('locations')
@UseInterceptors(CacheControlInterceptor)
export class LocationsController {
    constructor(@Inject(LocationsMongoDbService) private readonly locationsService: LocationsMongoDbService) { }

    @Get()
    @HttpCode(200)
    @ApiResponse({ status: 200, description: 'Returns a list of locations' })
    @ApiTags('nursery-nav')
    async findAll(): Promise<LocationDto[]> {
        return await this.locationsService.findAll();
    }
}
