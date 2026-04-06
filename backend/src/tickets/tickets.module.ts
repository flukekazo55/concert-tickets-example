import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminController } from './admin.controller';
import { UsersController } from './users.controller';
import { ActivityLog } from './entities/activity-log.entity';
import { Concert } from './entities/concert.entity';
import { Reservation } from './entities/reservation.entity';
import { User } from './entities/user.entity';
import { TicketsService } from './tickets.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Concert, User, Reservation, ActivityLog]),
  ],
  providers: [TicketsService],
  controllers: [AdminController, UsersController],
})
export class TicketsModule {}
