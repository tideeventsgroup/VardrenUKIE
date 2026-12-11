import { mockServices } from "./mock";
import { apiServices } from "./api";
import type { OperoServices } from "./contracts";

export const dataSource = process.env.NEXT_PUBLIC_OPERO_DATA_SOURCE === "mock" ? "mock" : "api";
export const services: OperoServices = dataSource === "api" ? apiServices : mockServices;
export type { OperoServices } from "./contracts";
