import { PipeTransform } from '@nestjs/common';
import { z } from 'zod';
export declare class ZodValidationPipe implements PipeTransform {
    private readonly schema;
    constructor(schema: z.ZodType);
    transform(value: unknown): unknown;
}
