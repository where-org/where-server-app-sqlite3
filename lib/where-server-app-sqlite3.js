import sqlite3 from 'sqlite3';

const pragmaForeignKeysTrue = 'PRAGMA foreign_keys = true';

const app = async (config, where, dep) => {

  const { common } = where;

  const { sql, resolve } = where.app,
        { status } = where.define;

  const credential = await config.requestStaticCredential(),
        { storage, constraint } = credential;

  const db = new sqlite3.Database(resolve(storage));

  const escape = {

    key: (key) => {
      const escapeKey = String(key).replace(/`/g, '``');
      return `\`${escapeKey}\``;
    },

    value: (value) => {
      if (common.util.date.isDate(value)) {
        const dateValue = common.util.date.string(value);
        return `'${dateValue}'`;
      }

      if (typeof value !== 'string') {
        return String(value);
      }

      const escapeValue = value.replace(/'/g, "''");
      return `'${escapeValue}'`;
    },

  };

  const app = {

    run: (q) => {

      ;;; where.log({ q });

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
    },

    get: async (ref, scope, condition) => {

      const q = sql.select(scope, condition, escape);

      ;;; where.log({ q });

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

      const res = await app.run(sql.insert(scope, data, escape));

      const condition = where.cq.string({ where: { id: res.lastID } });
      return [{ resource: `/${scope}/${condition}` }];

    },

    put: async (ref, scope, data, condition) => {
      const res = await app.run(sql.update(scope, data, condition, escape));
      return [...Array(res.changes)].map(() => ({ update: true }));
    },

    delete: async (ref, scope, condition) => {
      const res = await app.run(sql.delete(scope, condition, escape));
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
