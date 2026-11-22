export type AvailableDish = {
  id: string;
  name: string;
  cost: string;
  description: string;
};

type ApiDish = {
  id?: unknown;
  name?: unknown;
  cost?: unknown;
  price?: unknown;
  current_price?: unknown;
  description?: unknown;
  available?: unknown;
  active?: unknown;
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function normalizeDish(value: unknown): AvailableDish | null {
  if (!isRecord(value)) return null;

  const dish = value as ApiDish;
  const availability = dish.available ?? dish.active;
  const name = typeof dish.name === 'string' ? dish.name.trim() : '';
  const description =
    typeof dish.description === 'string' ? dish.description.trim() : '';
  const rawCost = dish.cost ?? dish.price ?? dish.current_price;
  const cost =
    typeof rawCost === 'number' && Number.isFinite(rawCost)
      ? new Intl.NumberFormat('es', { maximumFractionDigits: 2 }).format(rawCost)
      : typeof rawCost === 'string' && rawCost.trim()
        ? rawCost.trim()
        : '';

  if (availability !== true || !name || !description || !cost) return null;

  return {
    id: typeof dish.id === 'string' && dish.id ? dish.id : name,
    name,
    cost,
    description,
  };
}

export async function getAvailableDishes(): Promise<AvailableDish[]> {
  if (!apiBaseUrl) {
    throw new Error('Define EXPO_PUBLIC_API_URL para conectar con la API.');
  }

  const response = await fetch(`${apiBaseUrl}/menu/public`);
  if (!response.ok) {
    throw new Error(`La API respondió con el estado ${response.status}.`);
  }

  const payload: unknown = await response.json();
  const records = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.items)
      ? payload.items
      : null;

  if (!records) {
    throw new Error('La respuesta de la API no contiene una lista de platos.');
  }

  return records
    .map(normalizeDish)
    .filter((dish): dish is AvailableDish => dish !== null);
}
