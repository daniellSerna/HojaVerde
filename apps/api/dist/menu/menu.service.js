var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
let MenuService = class MenuService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    listAdmin() {
        return this.prisma.weeklyMenuItem.findMany({
            orderBy: [{ date: 'asc' }, { name: 'asc' }],
        });
    }
    async getAdmin(id) {
        const item = await this.prisma.weeklyMenuItem.findUnique({ where: { id } });
        if (!item) {
            throw new NotFoundException('Menu item not found');
        }
        return item;
    }
    create(input) {
        return this.prisma.weeklyMenuItem.create({
            data: {
                ...input,
                date: this.toDatabaseDate(input.date),
                available: input.available ?? false,
            },
        });
    }
    async update(id, input) {
        await this.ensureEditable(id);
        return this.prisma.weeklyMenuItem.update({
            where: { id },
            data: {
                ...input,
                ...(input.date ? { date: this.toDatabaseDate(input.date) } : {}),
            },
        });
    }
    async remove(id) {
        await this.ensureEditable(id);
        return this.prisma.weeklyMenuItem.update({
            where: { id },
            data: { available: false, deletedAt: new Date() },
        });
    }
    listPublic(date) {
        return this.prisma.weeklyMenuItem.findMany({
            where: {
                available: true,
                deletedAt: null,
                ...(date ? { date: this.toDatabaseDate(date) } : {}),
            },
            orderBy: [{ date: 'asc' }, { name: 'asc' }],
        });
    }
    async ensureEditable(id) {
        const item = await this.prisma.weeklyMenuItem.findFirst({
            where: { id, deletedAt: null },
            select: { id: true },
        });
        if (!item) {
            throw new NotFoundException('Menu item not found');
        }
    }
    toDatabaseDate(date) {
        return new Date(`${date}T00:00:00.000Z`);
    }
};
MenuService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], MenuService);
export { MenuService };
//# sourceMappingURL=menu.service.js.map