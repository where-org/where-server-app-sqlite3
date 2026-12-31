import { DatabaseSync } from 'node:sqlite';

const app = async (config, where, dep) => {

  const { common } = where;

  const { sql, resolve } = where.app,
        { status } = where.define;

  const credential = await config.requestStaticCredential(),
        { storage, constraints, cacheSize, synchronous } = credential;

  const db = new DatabaseSync(resolve(storage), {
    enableForeignKeyConstraints: constraints ?? true,
  });

  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA cache_size = ${cacheSize ?? -64000};
    PRAGMA synchronous = ${synchronous ?? 'NORMAL'};
  `);

  const escape = {

    key: (key) => {
      const escapeKey = String(key).replace(/`/g, '``');
      return `\`${escapeKey}\``;
    },

    value: (value) => {
      if (common.util.date.isDate(value)) {

        if (isNaN(value)) {
          throw new where.ServerException(status.code400.number);
        }

        const dateValue = common.util.date.string(value);
        return `'${dateValue}'`;
      }

      // single values only (objects and arrays would be written into the SQL without quotes)
      if (value === null || value === undefined) {
        return 'NULL';
      }

      if (['number', 'boolean', 'bigint'].includes(typeof value)) {
        return String(value);
      }

      if (typeof value !== 'string') {
        throw new where.ServerException(status.code400.number);
      }

      const escapeValue = value.replace(/'/g, "''");
      return `'${escapeValue}'`;
    },

  };

  const cast = (v) => typeof v !== 'bigint' ? v : Number.isSafeInteger(Number(v)) ? Number(v) : String(v),
        castRow = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, cast(v)]));

  const prepare = (q) => {

    const statement = db.prepare(q);
    statement.setReadBigInts(true);

    return statement;

  };

  const run = (q) => {

    ;;; where.log.debug({ q });

    try {

      const res = castRow(prepare(q).run());

      if( res.changes === 0) {
        throw new where.ServerException(status.code404.number);
      }

      return res;

    } catch (err) {
      ;;; where.log({ error: err });
      throw new where.ServerException(status.code404.number);
    }

  };

  const app = {

    get: async (ref, scope, condition) => {

      const q = sql.select(scope, condition, escape);

      ;;; where.log.debug({ q });

      try {
        return prepare(q).all().map(castRow);

      } catch(err) {
        ;;; where.log({ error: err });
        throw new where.ServerException(status.code404.number);
      }

    },

    post: async (ref, scope, data) => {
      const res = run(sql.insert(scope, data, escape));
      return [res];
    },

    put: async (ref, scope, data, condition) => {
      const res = run(sql.update(scope, data, condition, escape));
      return [res];
    },

    delete: async (ref, scope, condition) => {
      const res = run(sql.delete(scope, condition, escape));
      return [res];
    },

    end: async () => {
      try {
        db.close();
        ;;; where.log('sqlite3 close');

      } catch(err) {
        ;;; where.log({ error: err.message });
      }
    },

  };

  return app;

}

export { app };
