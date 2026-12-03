import { randomUUID } from 'node:crypto';

/**
 * Repositorio TypeORM falso en memoria, solo con lo que usa la API.
 * Permite probar controladores, guards, validación y servicios sin PostgreSQL.
 */
type Row = Record<string, any>;
type Relations = Record<string, { repo: () => InMemoryRepository; fk: string }>;

export class InMemoryRepository {
  rows: Row[] = [];

  constructor(
    private readonly defaults: Row = {},
    private readonly hidden: string[] = [],
    private readonly relationMap: Relations = {},
  ) {}

  create(data: Row): Row {
    return { ...data };
  }

  async save(entity: Row): Promise<Row> {
    const now = new Date();
    const existing = this.rows.find((r) => r.id && r.id === entity.id);
    if (existing) {
      Object.assign(existing, this.strip(entity), { updatedAt: now });
      return Object.assign(entity, existing);
    }
    const row = { ...this.defaults, ...this.strip(entity), id: entity.id ?? randomUUID(), createdAt: now, updatedAt: now };
    this.rows.push(row);
    return Object.assign(entity, row);
  }

  async remove(entity: Row) {
    this.rows = this.rows.filter((r) => r.id !== entity.id);
  }

  async find(opts: { where?: any; relations?: Row; order?: Row; select?: Row } = {}) {
    let out = this.rows.filter((r) => this.matches(r, opts.where));
    if (opts.order) {
      const [key, dir] = Object.entries(opts.order)[0];
      out = [...out].sort((a, b) => (a[key] > b[key] ? 1 : -1) * (dir === 'DESC' ? -1 : 1));
    }
    return out.map((r) => this.project(r, opts));
  }

  async findOne(opts: { where?: any; relations?: Row; select?: Row }) {
    return (await this.find(opts))[0] ?? null;
  }

  async exists(opts: { where?: any }) {
    return this.rows.some((r) => this.matches(r, opts.where));
  }

  async count(opts: { where?: any } = {}) {
    return this.rows.filter((r) => this.matches(r, opts.where)).length;
  }

  /** Solo cubre la agregación por userId de ReportsService.stats() */
  createQueryBuilder() {
    const rows = this.rows;
    const qb: any = {
      select: () => qb,
      addSelect: () => qb,
      groupBy: () => qb,
      getRawMany: async () => {
        const counts = new Map<string, number>();
        rows.forEach((r) => counts.set(r.userId, (counts.get(r.userId) ?? 0) + 1));
        return [...counts].map(([userId, count]) => ({ userId, count }));
      },
    };
    return qb;
  }

  private strip(entity: Row) {
    const copy = { ...entity };
    Object.keys(this.relationMap).forEach((k) => delete copy[k]);
    return copy;
  }

  private related(row: Row, key: string) {
    const rel = this.relationMap[key];
    return rel ? rel.repo().rows.find((x) => x.id === row[rel.fk]) : undefined;
  }

  private matches(row: Row, where: any): boolean {
    if (!where) return true;
    if (Array.isArray(where)) return where.some((w) => this.matches(row, w));
    return Object.entries(where).every(([key, expected]: [string, any]) => {
      if (expected && typeof expected === 'object' && expected['@instanceof'] === Symbol.for('FindOperator')) {
        const [a, b] = expected.value;
        return row[key] >= a && row[key] <= b;
      }
      if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
        const rel = this.related(row, key);
        return !!rel && Object.entries(expected).every(([k, v]) => rel[k] === v);
      }
      return row[key] === expected;
    });
  }

  private project(row: Row, opts: { relations?: Row; select?: Row }) {
    let out: Row = { ...row };
    if (opts.select) {
      out = Object.fromEntries(Object.keys(opts.select).map((k) => [k, row[k]]));
    } else {
      this.hidden.forEach((h) => delete out[h]);
    }
    Object.keys(opts.relations ?? {}).forEach((k) => (out[k] = this.related(row, k)));
    return out;
  }
}
