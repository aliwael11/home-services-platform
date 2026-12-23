import { Controller, Get, Header, Param, Query } from '@nestjs/common';
import { Public } from '../auth/public.decorator';
import { ListedCityResponse, ServiceResponse } from './catalog.responses';
import { CatalogService } from './catalog.service';
import { ListServicesQuery } from './dto/list-services.query';

/**
 * A client may keep a copy, but must ask before each use whether it still holds. Express adds
 * an `ETag` and answers `304` without a body when nothing changed, so a price edited in the
 * dashboard shows at once and an unchanged catalog costs almost no data (NFR-PERF-04).
 */
const CATALOG_CACHE = 'public, no-cache';

/** Public catalog (US-04, US-05): customers browse before logging in. */
@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('cities')
  @Header('Cache-Control', CATALOG_CACHE)
  async listCities(): Promise<{ data: ListedCityResponse[] }> {
    return { data: await this.catalog.listCities() };
  }

  @Get('services')
  @Header('Cache-Control', CATALOG_CACHE)
  async listServices(
    @Query() query: ListServicesQuery,
  ): Promise<{ data: ServiceResponse[] }> {
    return { data: await this.catalog.listServices(query) };
  }

  @Get('services/:serviceId')
  @Header('Cache-Control', CATALOG_CACHE)
  getService(@Param('serviceId') id: string): Promise<ServiceResponse> {
    return this.catalog.getService(id);
  }
}
