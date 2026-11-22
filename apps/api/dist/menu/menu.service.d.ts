import { PrismaService } from '../database/prisma.service.js';
import type { CreateMenuItemInput, UpdateMenuItemInput } from './menu.schemas.js';
export declare class MenuService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    listAdmin(): import("@prisma/client").Prisma.PrismaPromise<{
        price: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        name: string;
        cost: import("@prisma/client/runtime/library").Decimal | null;
        description: string;
        available: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
    }[]>;
    getAdmin(id: string): Promise<{
        price: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        name: string;
        cost: import("@prisma/client/runtime/library").Decimal | null;
        description: string;
        available: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
    }>;
    create(input: CreateMenuItemInput): import("@prisma/client").Prisma.Prisma__WeeklyMenuItemClient<{
        price: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        name: string;
        cost: import("@prisma/client/runtime/library").Decimal | null;
        description: string;
        available: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    update(id: string, input: UpdateMenuItemInput): Promise<{
        price: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        name: string;
        cost: import("@prisma/client/runtime/library").Decimal | null;
        description: string;
        available: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
    }>;
    remove(id: string): Promise<{
        price: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        name: string;
        cost: import("@prisma/client/runtime/library").Decimal | null;
        description: string;
        available: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
    }>;
    listPublic(date?: string): import("@prisma/client").Prisma.PrismaPromise<{
        price: import("@prisma/client/runtime/library").Decimal;
        date: Date;
        name: string;
        cost: import("@prisma/client/runtime/library").Decimal | null;
        description: string;
        available: boolean;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        deletedAt: Date | null;
    }[]>;
    private ensureEditable;
    private toDatabaseDate;
}
