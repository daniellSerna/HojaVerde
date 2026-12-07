import { z } from "zod";

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
const serviceErrorMessage = "error en el servicio";

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request(
  path: string,
  options: RequestOptions = {},
): Promise<unknown> {
  if (!apiBaseUrl) {
    throw new Error("Define EXPO_PUBLIC_API_URL para conectar con la API.");
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(options.body !== undefined
        ? { "Content-Type": "application/json; charset=utf-8" }
        : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    ...(options.body !== undefined
      ? { body: JSON.stringify(options.body) }
      : {}),
  });

  if (!response.ok) {
    throw new ApiError(response.status, serviceErrorMessage);
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function getParsed<T>(
  path: string,
  schema: z.ZodType<T>,
  token?: string,
): Promise<T> {
  return schema.parse(await request(path, { token }));
}

export async function getList<T>(
  path: string,
  itemSchema: z.ZodType<T>,
  token?: string,
): Promise<T[]> {
  const payload = await request(path, { token });
  const records = Array.isArray(payload)
    ? payload
    : typeof payload === "object" &&
        payload !== null &&
        "items" in payload &&
        Array.isArray(payload.items)
      ? payload.items
      : null;

  if (!records) {
    throw new Error("La respuesta de la API no contiene una lista.");
  }

  return z.array(itemSchema).parse(records);
}

export async function postParsed<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  token?: string,
): Promise<T> {
  return schema.parse(await request(path, { method: "POST", body, token }));
}

export async function patchParsed<T>(
  path: string,
  body: unknown,
  schema: z.ZodType<T>,
  token?: string,
): Promise<T> {
  return schema.parse(await request(path, { method: "PATCH", body, token }));
}

export async function deleteParsed<T>(
  path: string,
  schema: z.ZodType<T>,
  token?: string,
): Promise<T | null> {
  const payload = await request(path, { method: "DELETE", token });
  return payload === null ? null : schema.parse(payload);
}
