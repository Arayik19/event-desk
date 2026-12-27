import type {ZodType} from 'zod';
import type {PipeTransform} from '@nestjs/common';

import {z} from 'zod';
import {BadRequestException} from '@nestjs/common';

export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      throw new BadRequestException({
        message: 'The request is not valid',
        errors: z.flattenError(result.error).fieldErrors,
      });
    }

    return result.data;
  }
}
