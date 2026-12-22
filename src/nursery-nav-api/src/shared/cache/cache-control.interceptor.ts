import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';

/**
 * Lets browsers keep a response for 5 minutes and Vercel's CDN for an hour.
 * Vercel starts with an empty CDN cache on each deployment. Errors are not cached.
 */
export const CACHE_CONTROL = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400';

@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
        const response = context.switchToHttp().getResponse();
        return next.handle().pipe(tap(() => response.setHeader('Cache-Control', CACHE_CONTROL)));
    }
}
