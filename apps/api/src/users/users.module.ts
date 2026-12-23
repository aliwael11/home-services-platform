import { Module } from '@nestjs/common';
import { AccountDeletionRepository } from './account-deletion.repository';
import { MeController } from './me.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

@Module({
  controllers: [MeController],
  providers: [UsersRepository, AccountDeletionRepository, UsersService],
  exports: [UsersRepository],
})
export class UsersModule {}
