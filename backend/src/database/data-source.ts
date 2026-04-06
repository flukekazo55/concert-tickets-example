import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ActivityLog } from '../tickets/entities/activity-log.entity';
import { Concert } from '../tickets/entities/concert.entity';
import { Reservation } from '../tickets/entities/reservation.entity';
import { User } from '../tickets/entities/user.entity';

const migrationsPath = __filename.endsWith('.ts')
  ? 'src/database/migrations/*.ts'
  : 'dist/database/migrations/*.js';

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST ?? 'localhost',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: process.env.DB_NAME ?? 'concert_tickets',
  entities: [ActivityLog, Concert, Reservation, User],
  migrations: [migrationsPath],
  synchronize: false,
  logging: false,
});

export default dataSource;
