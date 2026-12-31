import sqlite3 from 'sqlite3';

const pragmaForeignKeysTrue = 'PRAGMA foreign_keys = true';

const app = async (config, where, dep) => {

  const { common } = where;

  const { sql, resolve } = where.app,
        { status } = where.define;

  const credential = await config.requestStaticCredential(),
        { storage, constraint } = credential;

  const db = new sqlite3.Database(resolve(storage));
  db.run('PRAGMA journal_mode = WAL', (err) => {
    if (err) console.error(err)
  });

  db.run('PRAGMA cache_size = -64000');
  db.run('PRAGMA synchronous = NORMAL');
  //db.pragma('journal_mode = WAL');
  //db.pragma('cache_size = -64000');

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

  const run = (q) => {

    ;;; where.log.debug({ q });

    return new Promise((resolve, reject) => {

      db.serialize(() => {
        if (constraint) {
          db.run(pragmaForeignKeysTrue);
        }

        const statement = db.prepare(q, err => {
          if (!err) {
            return;
          }
          ;;; where.log({ error: err });
          reject(new where.ServerException(status.code404.number));
        });

        statement.run(err => {
          statement.finalize();

          if (err) {
            ;;; where.log({ error: err });

            reject(new where.ServerException(status.code404.number));
          }

          resolve(statement);
        });

      });

    });
  };

  const app = {

    get: async (ref, scope, condition) => {

      const q = sql.select(scope, condition, escape);

      ;;; where.log.debug({ q });

      return new Promise((resolve, reject) => {

        if (constraint) {
          db.run(pragmaForeignKeysTrue);
        }

        db.all(q, (err, res) => {

          if (err) {
            ;;; where.log({ error: err.message });
            reject(new where.ServerException(status.code404.number, err.message));
          }

          resolve(res);

        });
      });
    },

    post: async (ref, scope, data) => {

      const res = await run(sql.insert(scope, data, escape));

      const condition = where.cq.string({ where: { id: res.lastID } });
      return [{ resource: `/${scope}/${condition}` }];

    },

    put: async (ref, scope, data, condition) => {
      const res = await run(sql.update(scope, data, condition, escape));

      if (res.changes === 0) {
        throw new where.ServerException(status.code404.number);
      }

      return [...Array(res.changes)].map(() => ({ update: true }));
    },

    delete: async (ref, scope, condition) => {
      const res = await run(sql.delete(scope, condition, escape));
      return [...Array(res.changes)].map(() => ({ delete: true }));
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
