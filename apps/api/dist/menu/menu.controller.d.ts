import { MenuService } from './menu.service.js';
import { type CreateMenuItemInput, type MenuDateQuery, type UpdateMenuItemInput } from './menu.schemas.js';
export declare class MenuController {
    private readonly menuService;
    constructor(menuService: MenuService);
    create(body: CreateMenuItemInput): import("@prisma/client").Prisma.Prisma__WeeklyMenuItemClient<{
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
    update(id: string, body: UpdateMenuItemInput): Promise<{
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
    listPublic(query: MenuDateQuery): import("@prisma/client").Prisma.PrismaPromise<{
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
}
