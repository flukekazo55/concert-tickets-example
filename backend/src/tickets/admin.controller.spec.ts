import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdminController } from './admin.controller';
import { TicketsService } from './tickets.service';

describe('AdminController', () => {
  let app: INestApplication<App>;

  const ticketsService = {
    getAdminOverview: jest.fn(),
    getAdminHistory: jest.fn(),
    getAdminReservationHistory: jest.fn(),
    createConcert: jest.fn(),
    deleteConcert: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AdminController],
      providers: [
        {
          provide: TicketsService,
          useValue: ticketsService,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('POST /admin/concerts', () => {
    it('returns 400 when name is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin/concerts')
        .send({
          description: 'A show with no title',
          totalSeats: 200,
        })
        .expect(400);

      expect(response.body.statusCode).toBe(400);
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(
        (response.body.message as string[]).some((message) =>
          message.includes('name'),
        ),
      ).toBe(true);
      expect(ticketsService.createConcert).not.toHaveBeenCalled();
    });

    it('returns 400 when description is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin/concerts')
        .send({
          name: 'No Description Concert',
          totalSeats: 200,
        })
        .expect(400);

      expect(response.body.statusCode).toBe(400);
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(
        (response.body.message as string[]).some((message) =>
          message.includes('description'),
        ),
      ).toBe(true);
      expect(ticketsService.createConcert).not.toHaveBeenCalled();
    });

    it('returns 400 when totalSeats is invalid', async () => {
      const response = await request(app.getHttpServer())
        .post('/admin/concerts')
        .send({
          name: 'Invalid Seat Concert',
          description: 'Has an invalid seat count',
          totalSeats: 0,
        })
        .expect(400);

      expect(response.body.statusCode).toBe(400);
      expect(Array.isArray(response.body.message)).toBe(true);
      expect(
        (response.body.message as string[]).some((message) =>
          message.includes('totalSeats'),
        ),
      ).toBe(true);
      expect(ticketsService.createConcert).not.toHaveBeenCalled();
    });

    it('passes valid payloads to service and returns 201', async () => {
      ticketsService.createConcert.mockResolvedValue({
        id: 'concert-1',
        name: 'Jazz Night',
        description: 'Live jazz evening',
        totalSeats: 120,
        reservedSeats: 0,
        availableSeats: 120,
        isSoldOut: false,
        createdAt: '2026-01-01T00:00:00.000Z',
      });

      await request(app.getHttpServer())
        .post('/admin/concerts')
        .send({
          name: '  Jazz Night  ',
          description: '  Live jazz evening  ',
          totalSeats: '120',
        })
        .expect(201)
        .expect(({ body }) => {
          expect(body.id).toBe('concert-1');
          expect(body.name).toBe('Jazz Night');
          expect(body.totalSeats).toBe(120);
        });

      expect(ticketsService.createConcert).toHaveBeenCalledWith({
        name: 'Jazz Night',
        description: 'Live jazz evening',
        totalSeats: 120,
      });
    });
  });
});

