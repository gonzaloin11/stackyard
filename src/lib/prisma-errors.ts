import { Prisma } from "@/generated/prisma/client";

interface UniqueViolationMeta {
  // Prisma without a driver adapter lists the fields
  target?: unknown;
  // With @prisma/adapter-pg (checked on 7.10.1): the index name and table, no field list
  driverAdapterError?: {
    cause?: {
      constraint?: { index?: unknown; fields?: unknown };
      table?: unknown;
    };
  };
}

// The fields a P2002 names, from whichever shape it has. An index Prisma named by default is
// `<table>_<field>_key`, so a field is reported in that form too.
function violatesField(meta: UniqueViolationMeta, field: string): boolean {
  if (Array.isArray(meta.target) && meta.target.includes(field)) return true;

  const cause = meta.driverAdapterError?.cause;
  const fields = cause?.constraint?.fields;
  if (Array.isArray(fields) && fields.some((name) => name === field || name === `"${field}"`)) return true;

  const index = cause?.constraint?.index;
  return typeof index === "string" && typeof cause?.table === "string" && index === `${cause.table}_${field}_key`;
}

// A unique constraint refused the write (Prisma's P2002). With `field`, only a violation of that
// field's own unique index counts.
export function isUniqueViolation(error: unknown, field?: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") return false;
  if (field === undefined) return true;
  return violatesField((error.meta ?? {}) as UniqueViolationMeta, field);
}
