// The five jobs, in the order they're played.
import { buyJob } from "./buy/index.ts";
import { deliveriesJob } from "./deliveries/index.ts";
import type { Job } from "./job.ts";
import { orderJob } from "./order/index.ts";
import { resetJob } from "./reset/index.ts";
import { searchJob } from "./search/index.ts";

export const JOBS: Job[] = [resetJob, orderJob, buyJob, searchJob, deliveriesJob];
