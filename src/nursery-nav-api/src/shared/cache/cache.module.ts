import { Global, Module } from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import KeyvRedis from '@keyv/redis';

@Global()
@Module({
    imports: [
        CacheModule.registerAsync({
            imports: [ConfigModule],
            useFactory: async (configService: ConfigService) => {
                const redisUrl = configService.get<string>('REDIS_URL');
                // A new deployment starts with an empty cache, so it never serves the results of older code or data
                const namespace = `nursery-nav:${configService.get<string>('VERCEL_DEPLOYMENT_ID') || 'local'}`;
                const ttl = Number(configService.get<string>('CACHE_TTL')) || undefined;

                if (redisUrl) {
                    // Use Redis store when REDIS_URL is present. The timeout lets requests continue if Redis is unreachable
                    return {
                        stores: [new KeyvRedis(redisUrl, { connectionTimeout: 2000, throwOnConnectError: false })],
                        namespace,
                        ttl,
                    };
                }

                // Fallback to in-memory cache for development or when REDIS_URL not provided
                return {
                    namespace,
                    ttl,
                };
            },
            inject: [ConfigService],
        }),
    ],
    exports: [CacheModule],
})
export class SharedCacheModule { }