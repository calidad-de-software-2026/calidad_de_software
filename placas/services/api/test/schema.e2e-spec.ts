import { DataSource } from 'typeorm';
import { EntityMetadataValidator } from 'typeorm/metadata-builder/EntityMetadataValidator';
import { User } from '../src/modules/auth/user.entity';
import { History } from '../src/modules/history/history.entity';
import { Report } from '../src/modules/reports/report.entity';

/**
 * Valida las entidades contra el driver de PostgreSQL SIN conectarse a la BD:
 * detecta tipos no soportados (p. ej. "string | null" sin type) y claves foráneas
 * con tipos incompatibles, que los tests con BD en memoria no pueden ver.
 */
describe('Esquema PostgreSQL', () => {
  let ds: DataSource;

  beforeAll(async () => {
    ds = new DataSource({ type: 'postgres', entities: [User, Report, History] });
    await (ds as unknown as { buildMetadatas(): Promise<void> }).buildMetadatas();
  });

  it('todas las columnas tienen un tipo válido en postgres', () => {
    new EntityMetadataValidator().validateMany(ds.entityMetadatas, ds.driver);
  });

  it('cada clave foránea tiene el mismo tipo que la columna referenciada', () => {
    for (const meta of ds.entityMetadatas) {
      for (const fk of meta.foreignKeys) {
        expect(String(fk.columns[0].type)).toBe(String(fk.referencedColumns[0].type));
      }
    }
  });
});
