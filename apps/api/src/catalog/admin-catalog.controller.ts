import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { AdminServiceResponse } from './admin-catalog.responses';
import { AdminCatalogService } from './admin-catalog.service';
import { ServiceOptionResponse } from './catalog.responses';
import {
  CreateOptionDto,
  CreateServiceDto,
  UpdateOptionDto,
  UpdateServiceDto,
} from './dto/admin-catalog.dto';

/** Dashboard catalog management (US-17, US-18, E7). Admins only. */
@Roles('ADMIN')
@Controller('admin/services')
export class AdminCatalogController {
  constructor(private readonly catalog: AdminCatalogService) {}

  @Get()
  list(): Promise<{ data: AdminServiceResponse[] }> {
    return this.catalog.list();
  }

  @Post()
  create(@Body() dto: CreateServiceDto): Promise<AdminServiceResponse> {
    return this.catalog.create(dto);
  }

  @Patch(':serviceId')
  update(
    @Param('serviceId') serviceId: string,
    @Body() dto: UpdateServiceDto,
  ): Promise<AdminServiceResponse> {
    return this.catalog.update(serviceId, dto);
  }

  @Delete(':serviceId')
  @HttpCode(204)
  remove(@Param('serviceId') serviceId: string): Promise<void> {
    return this.catalog.remove(serviceId);
  }

  @Post(':serviceId/options')
  addOption(
    @Param('serviceId') serviceId: string,
    @Body() dto: CreateOptionDto,
  ): Promise<ServiceOptionResponse> {
    return this.catalog.addOption(serviceId, dto);
  }

  @Patch(':serviceId/options/:optionId')
  updateOption(
    @Param('serviceId') serviceId: string,
    @Param('optionId') optionId: string,
    @Body() dto: UpdateOptionDto,
  ): Promise<ServiceOptionResponse> {
    return this.catalog.updateOption(serviceId, optionId, dto);
  }

  @Delete(':serviceId/options/:optionId')
  @HttpCode(204)
  removeOption(
    @Param('serviceId') serviceId: string,
    @Param('optionId') optionId: string,
  ): Promise<void> {
    return this.catalog.removeOption(serviceId, optionId);
  }
}
