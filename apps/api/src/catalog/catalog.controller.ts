import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '../auth/public.decorator';
import { CityResponse, ServiceResponse } from './catalog.responses';
import { CatalogService } from './catalog.service';
import { ListServicesQuery } from './dto/list-services.query';

/** Public catalog (US-04, US-05): customers browse before logging in. */
@Public()
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('cities')
  async listCities(): Promise<{ data: CityResponse[] }> {
    return { data: await this.catalog.listCities() };
  }

  @Get('services')
  async listServices(
    @Query() query: ListServicesQuery,
  ): Promise<{ data: ServiceResponse[] }> {
    return { data: await this.catalog.listServices(query) };
  }

  @Get('services/:serviceId')
  getService(@Param('serviceId') id: string): Promise<ServiceResponse> {
    return this.catalog.getService(id);
  }
}
