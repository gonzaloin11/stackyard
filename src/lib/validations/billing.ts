import { z } from "zod";

export const billingPeriodSchema = z.enum(["monthly", "yearly"], { error: "Choose monthly or yearly" });
