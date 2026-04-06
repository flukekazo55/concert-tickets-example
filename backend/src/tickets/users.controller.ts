import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { TicketsService } from './tickets.service';

@Controller('users/:userId')
export class UsersController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get('concerts')
  getConcerts(@Param('userId') userId: string) {
    return this.ticketsService.listConcertsForUser(userId);
  }

  @Post('concerts/:concertId/reserve')
  reserveConcert(
    @Param('userId') userId: string,
    @Param('concertId') concertId: string,
  ) {
    return this.ticketsService.reserveSeat(userId, concertId);
  }

  @Delete('concerts/:concertId/reserve')
  cancelReserveConcert(
    @Param('userId') userId: string,
    @Param('concertId') concertId: string,
  ) {
    return this.ticketsService.cancelSeat(userId, concertId);
  }

  @Get('reservation-history')
  getReservationHistory(@Param('userId') userId: string) {
    return this.ticketsService.getUserReservationHistory(userId);
  }
}
