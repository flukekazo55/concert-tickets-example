import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

function trimStringValue({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value;
}

export class CreateConcertDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(trimStringValue)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  @Transform(trimStringValue)
  description!: string;

  @Transform(({ value }: { value: unknown }) => Number(value))
  @IsInt()
  @Min(1)
  totalSeats!: number;
}
