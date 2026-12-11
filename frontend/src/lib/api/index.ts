import { httpApi } from "./http";
import { mockApi } from "./mock";
import type { ApiFacade } from "./interfaces";

export const DATA_SOURCE: "mock" | "api" =
  process.env.NEXT_PUBLIC_DATA_SOURCE === "api" ? "api" : "mock";

export const api: ApiFacade = DATA_SOURCE === "api" ? httpApi : mockApi;

export * from "./interfaces";
export { ApiError } from "./client";
