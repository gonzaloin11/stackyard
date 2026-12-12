import { z } from "zod";

// Item ids are cuids. The cap and charset turn junk ids away before they reach the database.
export const itemIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);
