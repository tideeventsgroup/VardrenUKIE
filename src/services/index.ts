import { apiServices } from "./api";
import type { VardrenServices } from "./contracts";

/** Vardren always runs against the real service. There is no demonstration mode. */
export const dataSource: "api" | "mock" = "api" as "api" | "mock";
export const services: VardrenServices = apiServices;
export type { VardrenServices } from "./contracts";
