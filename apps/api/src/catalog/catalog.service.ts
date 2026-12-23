import { HttpStatus, Injectable } from '@nestjs/common';
import { AppError, ErrorCode } from '../common/errors/app-error';
import { isUuid } from '../common/uuid';
import { CatalogRepository } from './catalog.repository';
import {
  ListedCityResponse,
  ServiceResponse,
  toListedCityResponse,
  toServiceResponse,
} from './catalog.responses';
import { ListServicesQuery } from './dto/list-services.query';

export class ServiceNotFoundError extends AppError {
  constructor() {
    super(ErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, 'Service not found');
  }
}

@Injectable()
export class CatalogService {
  constructor(private readonly repo: CatalogRepository) {}

  async listCities(): Promise<ListedCityResponse[]> {
    return (await this.repo.listActiveCities()).map(toListedCityResponse);
  }

  async listServices(query: ListServicesQuery): Promise<ServiceResponse[]> {
    return (await this.repo.listVisibleServices(query)).map(toServiceResponse);
  }

  /** Hidden, deleted, unknown and malformed ids all look the same: 404. */
  async getService(id: string): Promise<ServiceResponse> {
    const service = isUuid(id) ? await this.repo.findVisibleService(id) : null;
    if (!service) throw new ServiceNotFoundError();
    return toServiceResponse(service);
  }
}
