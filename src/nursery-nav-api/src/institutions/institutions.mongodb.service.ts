import { InjectModel } from "@nestjs/mongoose";
import { InstitutionType } from "../shared/models/institutionType";
import PaginatedResult from "../shared/models/paginatedresult";
import { InstitutionAutocompleteDto } from "./DTO/institutionAutocompleteDto";
import { InstitutionDto } from "./DTO/institutionDto";
import { InstitutionListItemDto } from "./DTO/institutionListItemDto";
import { SortParams } from "./params/sortParams";
import { Inject, Injectable, Logger, Optional } from "@nestjs/common";
import { Institution } from "../shared/schemas/institution.schema";
import { Model, PipelineStage } from "mongoose";
import { Cache } from 'cache-manager';
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { ConfigService } from '@nestjs/config';

export interface findAllParams {
    page: number;
    size: number;
    sort: SortParams;
    city?: string;
    voivodeship?: string;
    insType?: InstitutionType[];
    priceMin?: number;
    priceMax?: number;
}

type FilterQuery = Record<string, unknown>;

// Orders names the Polish way and ignores letter case, spaces and punctuation, because many names start with a quote or a space
const POLISH_ORDER = { locale: 'pl', strength: 2, alternate: 'shifted', numericOrdering: true } as const;

const CITIES_WITH_DISTRICTS = ['warszawa', 'kraków', 'łódź', 'poznań', 'wrocław'];

const LIST_ITEM_PROJECTION = {
    _id: 0,
    id: 1,
    institutionType: 1,
    name: 1,
    website: 1,
    email: 1,
    phone: 1,
    basicPricePerMonth: 1,
    basicPricePerHour: 1,
    isAdaptedToDisabledChildren: 1,
    businessActivitySuspended: 1,
    address: 1,
    rating: 1,
    capacity: 1,
    kidsEnrolled: 1,
    openingHours: 1,
} as const;

const NEARBY_COUNT = 6;
// Half of the searched square's side, in degrees of latitude. The last one covers all of Poland.
const NEARBY_RANGES = [0.1, 0.5, 15];

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class InstitutionsMongoDbService {
    private readonly cacheTTL: number;
    private readonly logger = new Logger(InstitutionsMongoDbService.name);

    constructor(
        @InjectModel(Institution.name) private institutionModel: Model<Institution>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
        // make ConfigService optional so tests that don't import ConfigModule won't fail
        @Optional() private configService?: ConfigService
    ) {
        this.cacheTTL = Number(this.configService?.get<string>('CACHE_TTL')) || 3600; // Default 1 hour if not set
        if (this.configService) {
            this.verifyRedisConnection();
        }
    }

    async findAll(params: findAllParams): Promise<PaginatedResult<InstitutionListItemDto>> {
        this.logger.debug("findAll called");
        const filter = this.buildFilter(params);
        const sort = Object.values(SortParams).includes(params.sort) ? params.sort : SortParams.NAME_ASC;
        const page = Math.max(1, Math.floor(Number(params.page)) || 1);
        const size = this.setPageSize(params.size);

        // Change the version when the list item shape changes, so old cached entries are not served
        const cacheKey = `institutions:list:v3:${JSON.stringify([this.getFilterKey(params), sort, page, size])}`;
        const cachedResult = await this.cacheManager.get<PaginatedResult<InstitutionListItemDto>>(cacheKey);
        if (cachedResult) {
            this.logger.debug("returning cached result");
            return cachedResult;
        }

        // The map needs the ids of all matches, but only once and only when something is filtered out
        const needsIds = page === 1 && Object.keys(filter).length > 0;

        const [institutions, totalItems, matches] = await Promise.all([
            this.institutionModel
                .aggregate<InstitutionDto>([
                    { $match: filter },
                    ...this.getSortStages(sort),
                    { $skip: (page - 1) * size },
                    { $limit: size },
                    { $project: LIST_ITEM_PROJECTION },
                ])
                .collation(POLISH_ORDER)
                .exec(),
            this.institutionModel.countDocuments(filter).collation(POLISH_ORDER),
            needsIds
                ? this.institutionModel.find(filter).collation(POLISH_ORDER).select('id -_id').lean().exec()
                : [],
        ]);

        const totalPages = Math.max(1, Math.ceil(totalItems / size));
        const paginatedResult: PaginatedResult<InstitutionListItemDto> = {
            items: institutions.map(institution => this.mapToInstutionListItem(institution)),
            totalItems,
            pageIndex: Math.min(page, totalPages),
            pageSize: size,
            ids: matches.map(({ id }) => id),
            totalPages,
        };

        this.logger.debug("saving to cache with cache key", cacheKey);
        await this.cacheManager.set(cacheKey, paginatedResult, this.cacheTTL);

        return paginatedResult;
    }

    async getById(id: number): Promise<InstitutionDto | null> {
        const CACHE_KEY = `institution:${id}`;

        const cachedInstitution = await this.cacheManager.get<InstitutionDto>(CACHE_KEY);
        if (cachedInstitution) {
            return cachedInstitution;
        }

        const institution = await this.institutionModel.findOne({ id }).lean().exec();
        if (!institution) {
            return null;
        }

        await this.cacheManager.set(CACHE_KEY, institution as InstitutionDto, this.cacheTTL);
        return institution as unknown as InstitutionDto;
    }

    async getByIds(ids: number[]): Promise<InstitutionDto[]> {
        const CACHE_KEY = `institutions:multiple`;
        const cacheKey = `${CACHE_KEY}:${[...ids].sort((a, b) => a - b).join(',')}`;

        const cachedInstitutions = await this.cacheManager.get<InstitutionDto[]>(cacheKey);
        if (cachedInstitutions) {
            return cachedInstitutions;
        }

        const institutions = await this.institutionModel.find({ id: { $in: ids } }).lean().exec();
        if (institutions.length === 0) {
            return [];
        }

        await this.cacheManager.set(cacheKey, institutions as InstitutionDto[], this.cacheTTL);
        return institutions as unknown as InstitutionDto[];
    }

    /** The frontend's build finds the same institutions for its ready-made pages, see src/nursery-nav/prerender/data.ts */
    async getNearby(id: number): Promise<InstitutionListItemDto[] | null> {
        const cacheKey = `institutions:nearby:${id}`;
        const cachedInstitutions = await this.cacheManager.get<InstitutionListItemDto[]>(cacheKey);
        if (cachedInstitutions) {
            return cachedInstitutions;
        }

        const institution = await this.getById(id);
        if (!institution) {
            return null;
        }

        const nearest = await this.findNearest(institution);
        const result = nearest.map(item => this.mapToInstutionListItem(item));
        await this.cacheManager.set(cacheKey, result, this.cacheTTL);
        return result;
    }

    private async findNearest({ id, address }: InstitutionDto): Promise<InstitutionDto[]> {
        const { latitude, longitude } = address?.pin ?? {};
        if (!latitude || !longitude) {
            return [];
        }
        // A degree of longitude is shorter than a degree of latitude
        const longitudeScale = Math.cos(latitude * Math.PI / 180);

        let nearest: { institution: InstitutionDto, distance: number }[] = [];
        for (const range of NEARBY_RANGES) {
            const longitudeRange = range / longitudeScale;
            const candidates = await this.institutionModel.find({
                id: { $ne: id },
                'address.pin.latitude': { $gte: latitude - range, $lte: latitude + range },
                'address.pin.longitude': { $gte: longitude - longitudeRange, $lte: longitude + longitudeRange },
            }).select(LIST_ITEM_PROJECTION).lean().exec() as unknown as InstitutionDto[];

            nearest = candidates
                .map(institution => ({
                    institution,
                    distance: Math.hypot(
                        institution.address.pin.latitude - latitude,
                        (institution.address.pin.longitude - longitude) * longitudeScale
                    ),
                }))
                .sort((a, b) => a.distance - b.distance || a.institution.id - b.institution.id)
                .slice(0, NEARBY_COUNT);
            // Something outside the square can be closer than its corners
            if (nearest.length === NEARBY_COUNT && nearest[NEARBY_COUNT - 1].distance <= range) {
                break;
            }
        }
        return nearest.map(({ institution }) => institution);
    }

    async getInstitutionsAutocomplete(searchQuery: string, size?: number): Promise<InstitutionAutocompleteDto[]> {
        const CACHE_KEY = 'institutions:autocomplete';
        const search = searchQuery?.trim();
        if (!search) {
            return [];
        }

        const adjustedSize = this.setPageSize(size);
        const cacheKey = `${CACHE_KEY}:${search.toLowerCase()}:${adjustedSize}`;

        const cachedResults = await this.cacheManager.get<InstitutionAutocompleteDto[]>(cacheKey);
        if (cachedResults) {
            return cachedResults;
        }

        const institutions = await this.institutionModel
            .find({ name: { $regex: escapeRegex(search), $options: 'i' } })
            .limit(adjustedSize)
            .select('id name')
            .exec();

        const institutionList = institutions.map(institution => ({
            name: institution.name,
            id: institution.id,
        }));

        await this.cacheManager.set(cacheKey, institutionList, this.cacheTTL);
        return institutionList;
    }

    private setPageSize(size: number): number {
        if (size === undefined || isNaN(size)) {
            return 10;
        }
        return Math.max(1, Math.min(size, 100));
    }

    private mapToInstutionListItem(institution: InstitutionDto): InstitutionListItemDto {
        return {
            id: institution.id,
            institutionType: institution.institutionType as InstitutionType,
            name: institution.name,
            website: institution.website,
            email: institution.email,
            phone: institution.phone,
            basicPricePerMonth: institution.basicPricePerMonth,
            basicPricePerHour: institution.basicPricePerHour,
            isAdaptedToDisabledChildren: institution.isAdaptedToDisabledChildren,
            isAvailable: !institution.businessActivitySuspended && institution.capacity > institution.kidsEnrolled,
            businessActivitySuspended: institution.businessActivitySuspended,
            capacity: institution.capacity,
            kidsEnrolled: institution.kidsEnrolled,
            openingHours: institution.openingHours,
            city: institution.address?.city,
            street: institution.address?.street,
            houseNumber: institution.address?.houseNumber,
            localNumber: institution.address?.localNumber,
            rating: institution.rating,
        };
    }

    private getFilterKey({ city, voivodeship, insType, priceMin, priceMax }: findAllParams) {
        return [city?.toLowerCase(), voivodeship?.toLowerCase(), insType, priceMin, priceMax].map(value => value || null);
    }

    private buildFilter(params: findAllParams): FilterQuery {
        const filter: FilterQuery = {};

        if (params.city) {
            filter['address.city'] = { $regex: this.getCityPattern(params.city), $options: 'i' };
        }
        if (params.voivodeship) {
            filter['address.voivodeship'] = params.voivodeship;
        }
        if (params.insType?.length > 0) {
            filter['institutionType'] = { $in: [params.insType].flat() };
        }

        const priceMin = Number(params.priceMin);
        const priceMax = Number(params.priceMax);
        if (priceMin || priceMax) {
            filter['basicPricePerMonth'] = { ...(priceMin && { $gte: priceMin }), ...(priceMax && { $lte: priceMax }) };
        }

        return filter;
    }

    /**
     * Matches the whole city name and ignores the kind of place that the register often adds after a comma,
     * so "Miechów" and "Miechów, miasto" find both spellings, but not "Miechów-Charsznica".
     * The largest cities are registered only by district ("Kraków-Krowodrza, delegatura", "Warszawa - Wola"), so they match those too.
     */
    private getCityPattern(city: string): string {
        const name = city.split(',')[0].trim();
        const districts = CITIES_WITH_DISTRICTS.includes(name.toLowerCase()) ? '( ?- ?.+)?' : '';
        return `^${escapeRegex(name)}${districts}(,.*)?$`;
    }

    // The id tie-breaker keeps the order stable, so pages don't repeat or skip institutions
    private getSortStages(sort: SortParams): PipelineStage.FacetPipelineStage[] {
        if (sort === SortParams.NAME_ASC || sort === SortParams.NAME_DESC) {
            return [{ $sort: { name: sort === SortParams.NAME_ASC ? 1 : -1, id: 1 } }];
        }

        // Monthly prices come first, then hourly ones, then institutions without a price, in both directions
        const direction = sort === SortParams.PRICE_ASC ? 1 : -1;
        const priceGroup = {
            $switch: {
                branches: [
                    { case: { $gt: ['$basicPricePerMonth', 0] }, then: 0 },
                    { case: { $gt: ['$basicPricePerHour', 0] }, then: 1 },
                ],
                default: 2,
            }
        };
        return [
            { $set: { priceGroup } },
            { $sort: { priceGroup: 1, basicPricePerMonth: direction, basicPricePerHour: direction, id: 1 } },
        ];
    }

    private async verifyRedisConnection() {
        try {
            await this.cacheManager.set('test', 'test', 1000);
            const testResult = await this.cacheManager.get('test');
            this.logger.log('Redis connection test:', testResult === 'test' ? 'successful' : 'failed');
        } catch (error) {
            this.logger.error('Redis connection failed:', error);
        }
    }
}