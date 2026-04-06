import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';
import { CreateConcertDto } from './dto/create-concert.dto';
import { ActivityAction, ActivityLog } from './entities/activity-log.entity';
import { Concert } from './entities/concert.entity';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { User } from './entities/user.entity';
import {
  ActivityHistoryResponse,
  DashboardStatsResponse,
  mapConcert,
} from './tickets.types';

interface CreateActivityInput {
  action: ActivityAction;
  concert: Pick<Concert, 'id' | 'name' | 'totalSeats'>;
  user?: Pick<User, 'id' | 'externalId'> | null;
}

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Concert)
    private readonly concertsRepository: Repository<Concert>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Reservation)
    private readonly reservationsRepository: Repository<Reservation>,
    @InjectRepository(ActivityLog)
    private readonly activityRepository: Repository<ActivityLog>,
    private readonly dataSource: DataSource,
  ) {}

  async getAdminOverview() {
    const concerts = await this.concertsRepository.find({
      order: { createdAt: 'DESC' },
    });

    const canceled = await this.activityRepository.count({
      where: { action: ActivityAction.RESERVATION_CANCELED },
    });

    const stats: DashboardStatsResponse = {
      totalSeats: concerts.reduce(
        (sum, concert) => sum + concert.totalSeats,
        0,
      ),
      reserved: concerts.reduce(
        (sum, concert) => sum + concert.reservedSeats,
        0,
      ),
      canceled,
    };

    return {
      stats,
      concerts: concerts.map((concert) => mapConcert(concert)),
    };
  }

  async getAdminHistory(): Promise<ActivityHistoryResponse[]> {
    const history = await this.activityRepository.find({
      order: { createdAt: 'DESC' },
      take: 300,
    });

    return history.map((item) => this.mapHistory(item));
  }

  async getAdminReservationHistory(): Promise<ActivityHistoryResponse[]> {
    const history = await this.activityRepository.find({
      where: {
        action: In([
          ActivityAction.SEAT_RESERVED,
          ActivityAction.RESERVATION_CANCELED,
        ]),
      },
      order: { createdAt: 'DESC' },
      take: 300,
    });

    return history.map((item) => this.mapHistory(item));
  }

  async createConcert(payload: CreateConcertDto) {
    if (!payload.name.trim() || !payload.description.trim()) {
      throw new BadRequestException(
        'Concert name and description are required',
      );
    }

    const concert = this.concertsRepository.create({
      name: payload.name.trim(),
      description: payload.description.trim(),
      totalSeats: payload.totalSeats,
      reservedSeats: 0,
    });

    const created = await this.concertsRepository.save(concert);
    await this.createActivity(this.dataSource.manager, {
      action: ActivityAction.CONCERT_CREATED,
      concert: created,
    });

    return mapConcert(created);
  }

  async deleteConcert(concertId: string) {
    const concert = await this.concertsRepository.findOne({
      where: { id: concertId },
    });

    if (!concert) {
      throw new NotFoundException('Concert not found');
    }

    await this.dataSource.transaction(async (manager) => {
      await this.createActivity(manager, {
        action: ActivityAction.CONCERT_DELETED,
        concert,
      });

      await manager.getRepository(Concert).delete({ id: concert.id });
    });

    return {
      success: true,
      deletedConcertId: concert.id,
    };
  }

  async listConcertsForUser(userExternalId: string) {
    const user = await this.usersRepository.findOne({
      where: { externalId: userExternalId },
    });

    const concerts = await this.concertsRepository.find({
      order: { createdAt: 'DESC' },
    });

    let reservedSet = new Set<string>();

    if (user) {
      const activeReservations = await this.reservationsRepository.find({
        where: {
          userId: user.id,
          status: ReservationStatus.ACTIVE,
        },
      });

      reservedSet = new Set(activeReservations.map((item) => item.concertId));
    }

    return concerts.map((concert) => ({
      ...mapConcert(concert),
      hasReservation: reservedSet.has(concert.id),
    }));
  }

  async reserveSeat(userExternalId: string, concertId: string) {
    if (!userExternalId.trim()) {
      throw new BadRequestException('User id is required');
    }

    return this.dataSource.transaction(async (manager) => {
      const concertRepository = manager.getRepository(Concert);
      const reservationRepository = manager.getRepository(Reservation);

      const concert = await concertRepository.findOne({
        where: { id: concertId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!concert) {
        throw new NotFoundException('Concert not found');
      }

      if (concert.reservedSeats >= concert.totalSeats) {
        throw new ConflictException('No seats available for this concert');
      }

      const user = await this.ensureUser(manager, userExternalId.trim());
      const currentReservation = await reservationRepository.findOne({
        where: {
          userId: user.id,
          concertId: concert.id,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (currentReservation?.status === ReservationStatus.ACTIVE) {
        throw new ConflictException(
          'User already reserved a seat for this concert',
        );
      }

      const now = new Date();

      if (currentReservation) {
        currentReservation.status = ReservationStatus.ACTIVE;
        currentReservation.reservedAt = now;
        currentReservation.canceledAt = null;
        await reservationRepository.save(currentReservation);
      } else {
        const reservation = reservationRepository.create({
          userId: user.id,
          concertId: concert.id,
          status: ReservationStatus.ACTIVE,
          reservedAt: now,
          canceledAt: null,
        });

        await reservationRepository.save(reservation);
      }

      concert.reservedSeats += 1;
      await concertRepository.save(concert);

      await this.createActivity(manager, {
        action: ActivityAction.SEAT_RESERVED,
        concert,
        user,
      });

      return {
        success: true,
        concertId: concert.id,
        userId: user.externalId,
      };
    });
  }

  async cancelSeat(userExternalId: string, concertId: string) {
    if (!userExternalId.trim()) {
      throw new BadRequestException('User id is required');
    }

    return this.dataSource.transaction(async (manager) => {
      const concertRepository = manager.getRepository(Concert);
      const reservationRepository = manager.getRepository(Reservation);

      const concert = await concertRepository.findOne({
        where: { id: concertId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!concert) {
        throw new NotFoundException('Concert not found');
      }

      const user = await this.ensureUser(manager, userExternalId.trim());
      const reservation = await reservationRepository.findOne({
        where: {
          userId: user.id,
          concertId: concert.id,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!reservation || reservation.status !== ReservationStatus.ACTIVE) {
        throw new ConflictException(
          'No active reservation found for this user',
        );
      }

      reservation.status = ReservationStatus.CANCELED;
      reservation.canceledAt = new Date();
      await reservationRepository.save(reservation);

      concert.reservedSeats = Math.max(0, concert.reservedSeats - 1);
      await concertRepository.save(concert);

      await this.createActivity(manager, {
        action: ActivityAction.RESERVATION_CANCELED,
        concert,
        user,
      });

      return {
        success: true,
        concertId: concert.id,
        userId: user.externalId,
      };
    });
  }

  async getUserReservationHistory(
    userExternalId: string,
  ): Promise<ActivityHistoryResponse[]> {
    const history = await this.activityRepository.find({
      where: {
        userExternalId,
        action: In([
          ActivityAction.SEAT_RESERVED,
          ActivityAction.RESERVATION_CANCELED,
        ]),
      },
      order: { createdAt: 'DESC' },
      take: 300,
    });

    return history.map((item) => this.mapHistory(item));
  }

  private async ensureUser(manager: EntityManager, externalId: string) {
    const repository = manager.getRepository(User);

    const existing = await repository.findOne({ where: { externalId } });
    if (existing) {
      return existing;
    }

    const created = repository.create({ externalId });
    return repository.save(created);
  }

  private async createActivity(
    manager: EntityManager,
    input: CreateActivityInput,
  ) {
    const repository = manager.getRepository(ActivityLog);

    const record = repository.create({
      action: input.action,
      userId: input.user?.id ?? null,
      userExternalId: input.user?.externalId ?? null,
      concertId: input.concert.id,
      concertName: input.concert.name,
      totalSeats: input.concert.totalSeats,
    });

    await repository.save(record);
  }

  private mapHistory(item: ActivityLog): ActivityHistoryResponse {
    return {
      id: item.id,
      action: item.action,
      status: this.mapStatus(item.action),
      concertName: item.concertName,
      totalSeats: item.totalSeats,
      userId: item.userExternalId,
      datetime: item.createdAt.toISOString(),
    };
  }

  private mapStatus(action: ActivityAction): ActivityHistoryResponse['status'] {
    switch (action) {
      case ActivityAction.CONCERT_CREATED:
        return 'Create';
      case ActivityAction.CONCERT_DELETED:
        return 'Delete';
      case ActivityAction.SEAT_RESERVED:
        return 'Reserve';
      case ActivityAction.RESERVATION_CANCELED:
        return 'Cancel';
      default:
        return 'Reserve';
    }
  }
}
