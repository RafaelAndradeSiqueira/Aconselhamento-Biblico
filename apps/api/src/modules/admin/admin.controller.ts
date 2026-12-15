import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { CurrentUser, Roles, type AuthUser } from '../auth/auth.decorators.js';
import { AdminService } from './admin.service.js';
import { ListUsersQueryDto, UpdateUserDto, type AdminOverviewDto, type AdminUsersPageDto } from './dto/admin.dto.js';

@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('overview')
  overview(): Promise<AdminOverviewDto> {
    return this.admin.overview();
  }

  @Get('users')
  users(@Query() query: ListUsersQueryDto): Promise<AdminUsersPageDto> {
    return this.admin.listUsers(query.query, query.page);
  }

  @Patch('users/:id')
  @HttpCode(204)
  async update(@CurrentUser() actor: AuthUser, @Param('id', new ParseUUIDPipe()) id: string, @Body() dto: UpdateUserDto): Promise<void> {
    await this.admin.updateUser(actor.id, id, dto);
  }
}
