import {
  authSessionSchema,
  loginInputSchema,
  staffSchema,
  type LoginInput,
} from "@hojaverde/contracts";
import { getParsed, postParsed } from "./api";

export function login(input: LoginInput) {
  return postParsed(
    "/auth/login",
    loginInputSchema.parse(input),
    authSessionSchema,
  );
}

export function getCurrentStaff(token: string) {
  return getParsed(
    "/auth/me",
    staffSchema.pick({ id: true, displayName: true, role: true }),
    token,
  );
}
