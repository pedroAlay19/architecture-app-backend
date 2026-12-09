import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { FindOperator } from 'typeorm';

import { FindProgressQueryDto } from '../dto/find-progress-query.dto';
import { buildProgressFilters } from './build-progress-filters';

const projectId = 'f784be86-55b2-4760-b574-a49591c06201';

function recordedAtBounds(from?: string, to?: string) {
  const where = buildProgressFilters(projectId, plainToInstance(FindProgressQueryDto, { from, to }));
  return where.recordedAt as FindOperator<Date>;
}

describe('buildProgressFilters date range', () => {
  it('includes the whole project day for a single date', () => {
    const range = recordedAtBounds('2026-12-08', '2026-12-08');
    const [start, end] = range.value as unknown as FindOperator<Date>[];
    expect(range.type).toBe('and');
    expect(start.type).toBe('moreThanOrEqual');
    expect(start.value.toISOString()).toBe('2026-12-08T05:00:00.000Z');
    expect(end.type).toBe('lessThan');
    expect(end.value.toISOString()).toBe('2026-12-09T05:00:00.000Z');
  });

  it('accepts an open range and rejects an inverted one', () => {
    expect(recordedAtBounds('2026-12-01').value.toISOString()).toBe('2026-12-01T05:00:00.000Z');
    expect(recordedAtBounds(undefined, '2026-12-31').value.toISOString()).toBe('2027-01-01T05:00:00.000Z');
    expect(() => recordedAtBounds('2026-12-09', '2026-12-08')).toThrow(BadRequestException);
  });

  it('accepts only calendar dates', async () => {
    const query = plainToInstance(FindProgressQueryDto, { from: '2026-12-08T10:00:00Z', to: '2026-02-30' });
    expect((await validate(query)).map(({ property }) => property)).toEqual(['from', 'to']);
  });
});
