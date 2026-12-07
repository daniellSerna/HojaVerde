import type { MenuItem } from '@hojaverde/contracts';

const timestamp = new Date().toISOString();
const date = timestamp.slice(0, 10);

export const mockMenuItems: MenuItem[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'Arroz con pollo',
    categoryId: null,
    categoryName: null,
    imageUrl: null,
    cost: null,
    price: '28000.00',
    description:
      'Arroz con pollo y verduras, servido con ensalada fresca de la casa.',
    available: true,
    date,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    name: 'Bandeja paisa',
    categoryId: null,
    categoryName: null,
    imageUrl: null,
    cost: null,
    price: '42000.00',
    description:
      'Frijoles, arroz, carne, chicharrón, huevo, plátano maduro y arepa.',
    available: true,
    date,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    name: 'Ajiaco santafereño',
    categoryId: null,
    categoryName: null,
    imageUrl: null,
    cost: null,
    price: '35000.00',
    description:
      'Sopa de pollo y papas, acompañada de mazorca, crema y alcaparras.',
    available: true,
    date,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    name: 'Arepa de choclo con queso',
    categoryId: null,
    categoryName: null,
    imageUrl: null,
    cost: null,
    price: '18000.00',
    description:
      'Arepa dulce de maíz tierno, dorada a la plancha y servida con queso.',
    available: true,
    date,
    createdAt: timestamp,
    updatedAt: timestamp,
    deletedAt: null,
  },
];
