import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { CacheModule } from '@nestjs/cache-manager';
import { InstitutionsController } from './institutions.controller';
import { InstitutionsMongoDbService } from './institutions.mongodb.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongooseModule, getModelToken } from '@nestjs/mongoose';
import mongoose, { Model } from 'mongoose';
import { Institution, InstitutionSchema } from '../shared/schemas/institution.schema';
import { InstitutionType } from '../shared/models/institutionType';
import { CACHE_CONTROL } from '../shared/cache/cache-control.interceptor';
import { SortParams } from './params/sortParams';

describe('InstitutionsController (e2e)', () => {
  let app: INestApplication;
  let moduleRef: TestingModule;
  let mongod: MongoMemoryServer;
  let cacheManager: Cache;
  let institutionModel: Model<Institution>;

  const mockInstitutions = [
    {
      id: 1,
      institutionType: InstitutionType.NURSERY,
      name: "Happy Kids",
      website: "www.happykids.com",
      email: "contact@happykids.com",
      phone: "123456789",
      basicPricePerMonth: 1000,
      basicPricePerHour: 15,
      isAdaptedToDisabledChildren: true,
      capacity: 50,
      kidsEnrolled: 40,
      openingHours: "Godziny pracy: Poniedziałek 07:00-17:00 ",
      rating: 4.5,
      address: {
        city: "Warsaw",
        voivodeship: "Mazowieckie",
        street: "Main St",
        houseNumber: "1",
        pin: {
          longitude: 20.4543,
          latitude: 52.2297
        }
      }
    },
    {
      id: 2,
      institutionType: InstitutionType.CHILDCLUB,
      name: "Sunshine Club",
      website: "www.sunshineclub.com",
      email: "contact@sunshineclub.com",
      phone: "987654321",
      basicPricePerMonth: 1200,
      basicPricePerHour: 20,
      isAdaptedToDisabledChildren: false,
      capacity: 30,
      kidsEnrolled: 30,
      rating: 4.0,
      address: {
        city: "Krakow",
        voivodeship: "Malopolskie",
        street: "Side St",
        buildingNumber: "2",
        pin: {
          longitude: 19.9449,
          latitude: 50.0647
        }
      }
    }
  ];

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();

    moduleRef = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(uri),
        MongooseModule.forFeature([{ name: Institution.name, schema: InstitutionSchema }]),
        CacheModule.register({
          ttl: 30,
          max: 100,
        })
      ],
      controllers: [InstitutionsController],
      providers: [InstitutionsMongoDbService],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    cacheManager = moduleRef.get<Cache>(CACHE_MANAGER);
    institutionModel = moduleRef.get<Model<Institution>>(getModelToken(Institution.name));

    // Silence console.log during tests
    jest.spyOn(console, 'log').mockImplementation(() => { });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
    await app.close();
  });

  beforeEach(async () => {
    jest.clearAllMocks();
    await institutionModel.create(mockInstitutions);
  });

  afterEach(async () => {
    await cacheManager.clear();
    await institutionModel.deleteMany({});
  });

  const createWith = (changes: object[]) =>
    institutionModel.create(changes.map(change => ({ ...mockInstitutions[0], ...change })));

  const getInstitutions = (query: object) =>
    request(app.getHttpServer()).get('/institutions').query(query).expect(200);

  const getIds = (response: request.Response): number[] => response.body.items.map(item => item.id);

  describe('GET /institutions', () => {
    it('should return paginated results with default parameters', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .expect(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          items: expect.any(Array),
          totalItems: 2,
          pageIndex: 1,
          pageSize: 10,
          totalPages: 1
        })
      );
    });

    it('should return the address, places and opening hours of list items', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .expect(200);

      expect(response.body.items[0]).toEqual(
        expect.objectContaining({
          id: 1,
          city: 'Warsaw',
          street: 'Main St',
          houseNumber: '1',
          capacity: 50,
          kidsEnrolled: 40,
          openingHours: 'Godziny pracy: Poniedziałek 07:00-17:00 '
        })
      );
    });

    it('should filter by city', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .query({ city: 'Warsaw' })
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].city).toBe('Warsaw');
    });

    it('should filter by institution type', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .query({ insType: [InstitutionType.NURSERY] })
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].institutionType).toBe(InstitutionType.NURSERY);
    });

    it('should filter by price range', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .query({ priceMin: 1100, priceMax: 1300 })
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].basicPricePerMonth).toBe(1200);
    });

    it('should sort by price ascending', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .query({ sort: SortParams.PRICE_ASC })
        .expect(200);

      const prices = response.body.items.map(item => item.basicPricePerMonth);
      expect(prices).toEqual([1000, 1200]);
    });

    it('should return the requested page', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions')
        .query({ page: 2, size: 1 })
        .expect(200);

      expect(response.body.pageIndex).toBe(2);
      expect(response.body.totalPages).toBe(2);
      expect(response.body.items.map(item => item.id)).toEqual([2]);
    });

    it('should return every institution once across pages when prices are equal', async () => {
      const extraInstitutions = [7, 5, 6, 3, 4].map(id => ({ ...mockInstitutions[0], id }));
      await institutionModel.create(extraInstitutions);

      const ids: number[] = [];
      for (let page = 1; page <= 4; page++) {
        const response = await request(app.getHttpServer())
          .get('/institutions')
          .query({ page, size: 2, sort: SortParams.PRICE_ASC })
          .expect(200);
        ids.push(...response.body.items.map(item => item.id));
      }

      expect(ids).toEqual([1, 3, 4, 5, 6, 7, 2]);
    });

    it('should match the whole voivodeship name', async () => {
      await createWith([
        { id: 11, address: { voivodeship: 'OPOLSKIE' } },
        { id: 12, address: { voivodeship: 'MAŁOPOLSKIE' } },
        { id: 13, address: { voivodeship: 'WIELKOPOLSKIE' } },
      ]);

      const response = await getInstitutions({ voivodeship: 'opolskie' });

      expect(getIds(response)).toEqual([11]);
      expect(response.body.totalItems).toBe(1);
    });

    it.each([
      ['Miechów', [21, 22]],
      ['Miechów, miasto', [21, 22]],
      ['KRAKÓW', [24, 25]],
      ['Kraków-Krowodrza', [24]],
      ['(', []],
    ])('should match the whole city name: %s', async (city, expectedIds) => {
      await createWith([
        { id: 21, address: { city: 'Miechów, miasto' } },
        { id: 22, address: { city: 'Miechów' } },
        { id: 23, address: { city: 'Miechów-Charsznica' } },
        { id: 24, address: { city: 'Kraków-Krowodrza, delegatura' } },
        { id: 25, address: { city: 'Kraków-Podgórze' } },
        { id: 26, address: { city: 'Krakówek, wieś' } },
      ]);

      expect(getIds(await getInstitutions({ city })).sort()).toEqual(expectedIds);
    });

    it('should put institutions without a price last in both directions', async () => {
      await institutionModel.deleteMany({});
      await createWith([
        { id: 31, basicPricePerMonth: null, basicPricePerHour: null },
        { id: 32, basicPricePerMonth: null, basicPricePerHour: 20 },
        { id: 33, basicPricePerMonth: 900 },
        { id: 34, basicPricePerMonth: 0, basicPricePerHour: null },
        { id: 35, basicPricePerMonth: 1500 },
      ]);

      expect(getIds(await getInstitutions({ sort: SortParams.PRICE_ASC }))).toEqual([33, 35, 32, 31, 34]);
      expect(getIds(await getInstitutions({ sort: SortParams.PRICE_DESC }))).toEqual([35, 33, 32, 34, 31]);
    });

    it('should ignore leading punctuation and case when sorting by name', async () => {
      await institutionModel.deleteMany({});
      await createWith([
        { id: 41, name: '"Żabka"' },
        { id: 42, name: '  ŻŁOBEK 10' },
        { id: 43, name: 'łatek' },
        { id: 44, name: 'Zebra' },
        { id: 45, name: 'Żłobek 2' },
        { id: 46, name: 'Lisek' },
      ]);

      expect(getIds(await getInstitutions({}))).toEqual([46, 43, 44, 41, 45, 42]);
    });

    it('should return the ids of all matches only on the first page of a filtered list', async () => {
      await createWith([{ id: 3 }]);
      const filter = { insType: InstitutionType.NURSERY, size: 1 };

      expect((await getInstitutions(filter)).body.ids.sort()).toEqual([1, 3]);
      expect((await getInstitutions({ ...filter, page: 2 })).body.ids).toEqual([]);
      expect((await getInstitutions({})).body.ids).toEqual([]);
    });

    it('should mark suspended institutions and not show them as available', async () => {
      await institutionModel.deleteMany({});
      await createWith([{ id: 51, businessActivitySuspended: true }]);

      const [item] = (await getInstitutions({})).body.items;
      expect(item).toEqual(expect.objectContaining({ businessActivitySuspended: true, isAvailable: false }));
    });

    it('should let browsers and the CDN cache only successful responses', async () => {
      expect((await getInstitutions({})).headers['cache-control']).toBe(CACHE_CONTROL);

      const missing = await request(app.getHttpServer()).get('/institutions/details/999');
      expect(missing.headers['cache-control']).toBeUndefined();
    });

    it('should use cache on subsequent requests', async () => {
      const aggregateSpy = jest.spyOn(institutionModel, 'aggregate');

      await request(app.getHttpServer())
        .get('/institutions')
        .expect(200);

      await request(app.getHttpServer())
        .get('/institutions')
        .expect(200);

      expect(aggregateSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('GET /institutions/details/:id', () => {
    it('should return institution by id', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details/1')
        .expect(200);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: 1,
          name: 'Happy Kids'
        })
      );
    });

    it('should return 404 for non-existent institution', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details/999')
        .expect(404);

      expect(response.body.message).toBe('Institution with id 999 not found');
    });

    it('should return 400 for invalid id format', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details/invalid')
        .expect(400);

      expect(response.body.message).toBe('Id parameter must be a correct number');
    });
  });

  describe('GET /institutions/details/:id/nearby', () => {
    const at = (id: number, latitude: number, longitude: number) => ({
      id, address: { ...mockInstitutions[0].address, pin: { latitude, longitude } }
    });
    const getNearbyIds = async (id: number) => {
      const response = await request(app.getHttpServer()).get(`/institutions/details/${id}/nearby`).expect(200);
      return response.body.map(item => item.id);
    };

    it('should return the nearest institutions first, without the given one', async () => {
      await createWith([at(10, 54.001, 18), at(11, 54.05, 18), at(12, 54, 18), at(13, 54.3, 18)]);

      // 1 is in Warsaw and 2 in Krakow, so the search has to reach far
      expect(await getNearbyIds(12)).toEqual([10, 11, 13, 1, 2]);
    });

    it('should return at most 6 institutions', async () => {
      await createWith([10, 11, 12, 13, 14, 15, 16, 17].map(id => at(id, 54 + id / 1000, 18)));

      expect(await getNearbyIds(10)).toEqual([11, 12, 13, 14, 15, 16]);
    });

    it('should count a degree of longitude as shorter than a degree of latitude', async () => {
      await createWith([at(10, 54, 18), at(11, 54.05, 18), at(12, 54, 18.07)]);

      expect((await getNearbyIds(10)).slice(0, 2)).toEqual([12, 11]);
    });

    it('should return nothing for an institution without coordinates', async () => {
      await createWith([{ id: 10, address: { city: 'Gdańsk', voivodeship: 'POMORSKIE' } }]);

      expect(await getNearbyIds(10)).toEqual([]);
    });

    it('should answer 404 to an unknown id and 400 to an invalid one', async () => {
      await request(app.getHttpServer()).get('/institutions/details/999/nearby').expect(404);
      await request(app.getHttpServer()).get('/institutions/details/invalid/nearby').expect(400);
    });
  });

  describe('GET /institutions/details', () => {
    it('should return multiple institutions by ids', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details')
        .query({ id: [1, 2] })
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body.map(inst => inst.id)).toEqual([1, 2]);
    });

    it('should return 400 when more than 5 ids are requested', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details')
        .query({ id: [1, 2, 3, 4, 5, 6] })
        .expect(400);

      expect(response.body.message).toBe('Maximum 5 ids can be passed');
    });
  });

  describe('GET /institutions/details', () => {
    it('should return multiple institutions by ids', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details')
        .query({ id: [1, 2] })
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body.map(inst => inst.id)).toEqual([1, 2]);
    });

    it('should return rejection message when more than 5 ids are requested', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/details')
        .query({ id: [1, 2, 3, 4, 5, 6] })
        .expect(400);

      expect(response.body.message).toBe('Maximum 5 ids can be passed');
    });
  });

  describe('GET /institutions/details with unusual ids', () => {
    it.each([
      ['?id=1', 200],
      ['?id=999', 404],
      ['?id=abc', 400],
      ['', 400],
    ])('should answer details%s with %i', async (query, status) => {
      await request(app.getHttpServer()).get(`/institutions/details${query}`).expect(status);
    });
  });

  describe('GET /institutions/autocomplete', () => {
    it('should return matching institutions', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/autocomplete')
        .query({ search: 'Happy' })
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toEqual({
        id: 1,
        name: 'Happy Kids'
      });
    });

    it('should perform case-insensitive search', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/autocomplete')
        .query({ search: 'happy' })
        .expect(200);

      expect(response.body).toHaveLength(1);
    });

    it('should search for special characters literally', async () => {
      await createWith([{ id: 3, name: 'Miś (filia)' }]);

      const response = await request(app.getHttpServer())
        .get('/institutions/autocomplete')
        .query({ search: '(f' })
        .expect(200);

      expect(response.body).toEqual([{ id: 3, name: 'Miś (filia)' }]);
    });

    it('should return empty array for no matches', async () => {
      const response = await request(app.getHttpServer())
        .get('/institutions/autocomplete')
        .query({ search: 'NonExistent' })
        .expect(200);

      expect(response.body).toEqual([]);
    });
  });
});