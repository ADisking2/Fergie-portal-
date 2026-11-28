import "server-only";
import { and, asc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";

const b = schema.businesses;

export const listColumns = {
  id: b.id,
  name: b.name,
  category: b.category,
  subcategory: b.subcategory,
  description: b.description,
  status: b.status,
  street: b.street,
  neighbourhood: b.neighbourhood,
  phone: b.phone,
  website: b.website,
  hours: b.hours,
  hoursExceptions: b.hoursExceptions,
  seasonal: b.seasonal,
  lastUpdated: b.lastUpdated,
  sources: b.sources,
};

export type BusinessListItem = Awaited<ReturnType<typeof listBusinesses>>[number];

// Ordered by name only. Ranking never depends on payment or claim status.
export async function listBusinesses(opts: { q?: string; category?: string } = {}) {
  const where: SQL[] = [];
  const q = opts.q?.trim();
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    where.push(
      or(
        ilike(b.name, like),
        ilike(b.subcategory, like),
        ilike(b.description, like),
        sql`array_to_string(${b.tags}, ' ') ilike ${like}`,
      )!,
    );
  }
  if (opts.category) where.push(eq(b.category, opts.category));
  return db
    .select(listColumns)
    .from(b)
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(b.name));
}

export async function listCategories() {
  return db
    .select({ id: schema.categories.id, name: schema.categories.name, count: sql<number>`count(${b.id})::int` })
    .from(schema.categories)
    .leftJoin(b, eq(b.category, schema.categories.id))
    .groupBy(schema.categories.id, schema.categories.name)
    .orderBy(asc(schema.categories.name));
}
