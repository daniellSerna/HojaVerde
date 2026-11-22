import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
export class ZodValidationPipe {
    schema;
    constructor(schema) {
        this.schema = schema;
    }
    transform(value) {
        const result = this.schema.safeParse(value);
        if (!result.success) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: z.flattenError(result.error),
            });
        }
        return result.data;
    }
}
//# sourceMappingURL=zod-validation.pipe.js.map