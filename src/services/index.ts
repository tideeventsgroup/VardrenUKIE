import { apiServices } from "./api";
import type { OperoServices } from "./contracts";

/** Opero always runs against the real service. There is no demonstration mode. */
export const dataSource: "api" | "mock" = "api" as "api" | "mock";
export const services: OperoServices = apiServices;
export type { OperoServices } from "./contracts";
