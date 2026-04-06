import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CreateConcertDto } from './dto/create-concert.dto';
import { TicketsService } from './tickets.service';

@Controller('admin')
export class AdminController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get('overview')
  getOverview() {
    return this.ticketsService.getAdminOverview();
  }

  @Get('history')
  getHistory() {
    return this.ticketsService.getAdminHistory();
  }

  @Get('reservation-history')
  getReservationHistory() {
    return this.ticketsService.getAdminReservationHistory();
  }

  @Post('concerts')
  @HttpCode(HttpStatus.CREATED)
  createConcert(@Body() payload: CreateConcertDto) {
    return this.ticketsService.createConcert(payload);
  }

  @Delete('concerts/:concertId')
  deleteConcert(@Param('concertId') concertId: string) {
    return this.ticketsService.deleteConcert(concertId);
  }
}
