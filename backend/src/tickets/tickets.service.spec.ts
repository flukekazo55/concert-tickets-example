import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { ActivityAction, ActivityLog } from './entities/activity-log.entity';
import { Concert } from './entities/concert.entity';
import { Reservation, ReservationStatus } from './entities/reservation.entity';
import { User } from './entities/user.entity';
import { TicketsService } from './tickets.service';

interface RepositoryMock {
  find: jest.Mock;
  findOne: jest.Mock;
  count: jest.Mock;
  create: jest.Mock;
  save: jest.Mock;
  delete: jest.Mock;
}

function createRepositoryMock(): RepositoryMock {
  return {
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
  };
}

function createConcertFixture(overrides: Partial<Concert> = {}): Concert {
  const now = new Date('2026-01-01T00:00:00.000Z');

  return {
    id: 'concert-1',
    name: 'Concert Name',
    description: 'Concert Description',
    totalSeats: 500,
    reservedSeats: 0,
    createdAt: now,
    updatedAt: now,
    reservations: [],
    activities: [],
    ...overrides,
  } as Concert;
}

function createUserFixture(overrides: Partial<User> = {}): User {
  return {
    id: 'user-1-id',
    externalId: 'user-1',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    reservations: [],
    activities: [],
    ...overrides,
  } as User;
}

function createReservationFixture(
  overrides: Partial<Reservation> = {},
): Reservation {
  return {
    id: 'reservation-1',
    userId: 'user-1-id',
    concertId: 'concert-1',
    status: ReservationStatus.ACTIVE,
    reservedAt: new Date('2026-01-01T00:00:00.000Z'),
    canceledAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  } as Reservation;
}

describe('TicketsService', () => {
  let service: TicketsService;

  let concertsRepository: RepositoryMock;
  let usersRepository: RepositoryMock;
  let reservationsRepository: RepositoryMock;
  let activityRepository: RepositoryMock;

  let txConcertRepository: RepositoryMock;
  let txUsersRepository: RepositoryMock;
  let txReservationsRepository: RepositoryMock;
  let txActivityRepository: RepositoryMock;

  let manager: { getRepository: jest.Mock };
  let dataSource: DataSource;

  beforeEach(() => {
    concertsRepository = createRepositoryMock();
    usersRepository = createRepositoryMock();
    reservationsRepository = createRepositoryMock();
    activityRepository = createRepositoryMock();

    txConcertRepository = createRepositoryMock();
    txUsersRepository = createRepositoryMock();
    txReservationsRepository = createRepositoryMock();
    txActivityRepository = createRepositoryMock();

    manager = {
      getRepository: jest.fn((entity: unknown) => {
        if (entity === Concert) {
          return txConcertRepository;
        }

        if (entity === User) {
          return txUsersRepository;
        }

        if (entity === Reservation) {
          return txReservationsRepository;
        }

        if (entity === ActivityLog) {
          return txActivityRepository;
        }

        throw new Error('Unexpected repository token');
      }),
    };

    dataSource = {
      manager: manager as unknown as EntityManager,
      transaction: jest
        .fn()
        .mockImplementation(
          async (handler: (entityManager: EntityManager) => Promise<unknown>) =>
            handler(manager as unknown as EntityManager),
        ),
    } as unknown as DataSource;

    service = new TicketsService(
      concertsRepository as never,
      usersRepository as never,
      reservationsRepository as never,
      activityRepository as never,
      dataSource,
    );
  });

  describe('createConcert', () => {
    it('creates a concert and activity record', async () => {
      const savedConcert = createConcertFixture({
        name: 'Jazz Night',
        description: 'Live jazz evening',
        totalSeats: 120,
      });

      concertsRepository.create.mockReturnValue(savedConcert);
      concertsRepository.save.mockResolvedValue(savedConcert);
      txActivityRepository.create.mockReturnValue({
        id: 'activity-1',
      });
      txActivityRepository.save.mockResolvedValue(undefined);

      const result = await service.createConcert({
        name: '  Jazz Night  ',
        description: '  Live jazz evening  ',
        totalSeats: 120,
      });

      expect(concertsRepository.create).toHaveBeenCalledWith({
        name: 'Jazz Night',
        description: 'Live jazz evening',
        totalSeats: 120,
        reservedSeats: 0,
      });
      expect(txActivityRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: ActivityAction.CONCERT_CREATED,
          concertId: savedConcert.id,
          concertName: savedConcert.name,
          totalSeats: savedConcert.totalSeats,
          userId: null,
          userExternalId: null,
        }),
      );
      expect(result).toEqual(
        expect.objectContaining({
          id: savedConcert.id,
          name: savedConcert.name,
          description: savedConcert.description,
          totalSeats: 120,
          availableSeats: 120,
          isSoldOut: false,
        }),
      );
    });

    it('throws bad request when name is blank', async () => {
      await expect(
        service.createConcert({
          name: '   ',
          description: 'Valid description',
          totalSeats: 50,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(concertsRepository.create).not.toHaveBeenCalled();
    });

    it('throws bad request when description is blank', async () => {
      await expect(
        service.createConcert({
          name: 'Valid Name',
          description: '   ',
          totalSeats: 50,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(concertsRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('deleteConcert', () => {
    it('throws not found when concert does not exist', async () => {
      concertsRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteConcert('missing-concert')).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('deletes concert and logs activity when found', async () => {
      const concert = createConcertFixture();
      concertsRepository.findOne.mockResolvedValue(concert);
      txActivityRepository.create.mockReturnValue({ id: 'activity-1' });
      txActivityRepository.save.mockResolvedValue(undefined);
      txConcertRepository.delete.mockResolvedValue({ affected: 1 });

      const result = await service.deleteConcert(concert.id);

      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
      expect(txActivityRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: ActivityAction.CONCERT_DELETED,
          concertId: concert.id,
          concertName: concert.name,
        }),
      );
      expect(txConcertRepository.delete).toHaveBeenCalledWith({
        id: concert.id,
      });
      expect(result).toEqual({
        success: true,
        deletedConcertId: concert.id,
      });
    });
  });

  describe('reserveSeat', () => {
    it('throws bad request when user id is blank', async () => {
      await expect(service.reserveSeat('   ', 'concert-1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('throws not found when concert does not exist', async () => {
      txConcertRepository.findOne.mockResolvedValue(null);

      await expect(service.reserveSeat('user-1', 'concert-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws conflict when concert is sold out', async () => {
      txConcertRepository.findOne.mockResolvedValue(
        createConcertFixture({
          totalSeats: 10,
          reservedSeats: 10,
        }),
      );

      await expect(service.reserveSeat('user-1', 'concert-1')).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('throws conflict when user already has active reservation', async () => {
      const concert = createConcertFixture({
        totalSeats: 10,
        reservedSeats: 2,
      });
      const user = createUserFixture();
      const activeReservation = createReservationFixture({
        status: ReservationStatus.ACTIVE,
        userId: user.id,
        concertId: concert.id,
      });

      txConcertRepository.findOne.mockResolvedValue(concert);
      txUsersRepository.findOne.mockResolvedValue(user);
      txReservationsRepository.findOne.mockResolvedValue(activeReservation);

      await expect(service.reserveSeat('user-1', concert.id)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(txConcertRepository.save).not.toHaveBeenCalled();
    });

    it('creates reservation and increments reserved seats', async () => {
      const concert = createConcertFixture({
        id: 'concert-123',
        totalSeats: 3,
        reservedSeats: 0,
      });
      const user = createUserFixture({
        id: 'user-123',
        externalId: 'user-1',
      });
      const reservation = createReservationFixture({
        userId: user.id,
        concertId: concert.id,
        status: ReservationStatus.ACTIVE,
      });

      txConcertRepository.findOne.mockResolvedValue(concert);
      txUsersRepository.findOne.mockResolvedValue(null);
      txUsersRepository.create.mockReturnValue(user);
      txUsersRepository.save.mockResolvedValue(user);
      txReservationsRepository.findOne.mockResolvedValue(null);
      txReservationsRepository.create.mockReturnValue(reservation);
      txReservationsRepository.save.mockResolvedValue(reservation);
      txConcertRepository.save.mockResolvedValue(concert);
      txActivityRepository.create.mockReturnValue({ id: 'activity-1' });
      txActivityRepository.save.mockResolvedValue(undefined);

      const result = await service.reserveSeat('  user-1  ', concert.id);

      expect(txUsersRepository.findOne).toHaveBeenCalledWith({
        where: { externalId: 'user-1' },
      });
      expect(txReservationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: user.id,
          concertId: concert.id,
          status: ReservationStatus.ACTIVE,
          canceledAt: null,
          reservedAt: expect.any(Date),
        }),
      );
      expect(txConcertRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: concert.id,
          reservedSeats: 1,
        }),
      );
      expect(result).toEqual({
        success: true,
        concertId: concert.id,
        userId: user.externalId,
      });
    });
  });

  describe('cancelSeat', () => {
    it('throws bad request when user id is blank', async () => {
      await expect(service.cancelSeat('   ', 'concert-1')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('throws not found when concert does not exist', async () => {
      txConcertRepository.findOne.mockResolvedValue(null);

      await expect(service.cancelSeat('user-1', 'concert-1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('throws conflict when active reservation does not exist', async () => {
      const concert = createConcertFixture();
      const user = createUserFixture();

      txConcertRepository.findOne.mockResolvedValue(concert);
      txUsersRepository.findOne.mockResolvedValue(user);
      txReservationsRepository.findOne.mockResolvedValue(null);

      await expect(service.cancelSeat('user-1', concert.id)).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(txReservationsRepository.save).not.toHaveBeenCalled();
    });

    it('cancels reservation and decrements reserved seats', async () => {
      const concert = createConcertFixture({
        totalSeats: 10,
        reservedSeats: 3,
      });
      const user = createUserFixture();
      const reservation = createReservationFixture({
        userId: user.id,
        concertId: concert.id,
        status: ReservationStatus.ACTIVE,
      });

      txConcertRepository.findOne.mockResolvedValue(concert);
      txUsersRepository.findOne.mockResolvedValue(user);
      txReservationsRepository.findOne.mockResolvedValue(reservation);
      txReservationsRepository.save.mockResolvedValue(reservation);
      txConcertRepository.save.mockResolvedValue(concert);
      txActivityRepository.create.mockReturnValue({ id: 'activity-1' });
      txActivityRepository.save.mockResolvedValue(undefined);

      const result = await service.cancelSeat(user.externalId, concert.id);

      expect(txReservationsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: reservation.id,
          status: ReservationStatus.CANCELED,
          canceledAt: expect.any(Date),
        }),
      );
      expect(txConcertRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: concert.id,
          reservedSeats: 2,
        }),
      );
      expect(txActivityRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          action: ActivityAction.RESERVATION_CANCELED,
          userId: user.id,
          userExternalId: user.externalId,
          concertId: concert.id,
        }),
      );
      expect(result).toEqual({
        success: true,
        concertId: concert.id,
        userId: user.externalId,
      });
    });
  });
});

