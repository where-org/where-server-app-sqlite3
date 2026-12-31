<p align="right">
  EN | <a href="https://github.com/where-org/where-server-app-sqlite3/blob/main/README.ja.md">JA</a>
</p>

<h1 align="center">where-server-app-sqlite3</h1>

<p align="center">
  <i>where-server-app-module. Provides access to SQLite</i>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@where-org/where-server-app-sqlite3"><img src="https://img.shields.io/npm/v/@where-org/where-server-app-sqlite3?labelColor=222&color=fff" alt="npm"></a>
  <a href="https://www.npmjs.com/package/@where-org/where-server-app-sqlite3"><img src="https://img.shields.io/node/v/@where-org/where-server-app-sqlite3?labelColor=222&color=fff" alt="Node.js"></a>
  <a href="https://github.com/where-org/where-server-app-sqlite3/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@where-org/where-server-app-sqlite3?labelColor=222&color=fff" alt="License"></a>
</p>

Uses the built-in `node:sqlite` module of Node.js.

## Installation
```sh
npm i @where-org/where-server-app-sqlite3
```

## Configuration

Add the following to `config/server-app.yaml`.

- `[...]` - placeholder, replace with your value
- `${VAR:-default}` - environment variable with default value

```yaml
[APP_NAME]:

  app:
    module: '@where-org/where-server-app-sqlite3'
    credential:
      storage    : ${SQLITE_STORAGE:-[DATABASE_FILE]}
      constraints: true
      cacheSize  : -64000
      synchronous: NORMAL
```

| Field         | Description                                                                         |
| ------------- | ----------------------------------------------------------------------------------- |
| `storage`     | Path of the database file. A relative path is resolved from the config directory.   |
| `constraints` | Enables foreign key constraints. Default `true`.                                    |
| `cacheSize`   | Value of `PRAGMA cache_size`. Default `-64000`.                                     |
| `synchronous` | Value of `PRAGMA synchronous`. Default `NORMAL`.                                    |

The database runs with `PRAGMA journal_mode = WAL`.

Each scope is a table name. Create the tables beforehand.

## Conditions

- `*` and `!*` ignore the case of ASCII letters.
- `=` and `!` are case-sensitive.
- Rows with null come first in ascending order and last in descending order.

## Responses

- `get` returns the rows as objects.
- `post`, `put` and `delete` return `[{ changes, lastInsertRowid }]`. `lastInsertRowid` is the rowid of the last inserted row.
- `put` and `delete` that change no rows return 404.
- SQL errors return 404.

## Values

| Column          | Returned as                                      |
| --------------- | ------------------------------------------------ |
| INTEGER, BIGINT | number, or string outside the safe integer range |
| REAL, DECIMAL   | number                                           |
| BOOLEAN         | `1` or `0`                                       |
| DATE, TIMESTAMP | string as stored                                 |

Date values are written in the local time of the Node.js process, without a time zone.

## Legacy

`@where-org/where-server-app-sqlite3/legacy` is the previous implementation using the `sqlite3` package.

```yaml
[APP_NAME]:

  app:
    module: '@where-org/where-server-app-sqlite3/legacy'
    credential:
      storage   : [DATABASE_FILE]
      constraint: true
```

| Field        | Description                                                                         |
| ------------ | ----------------------------------------------------------------------------------- |
| `storage`    | Path of the database file. A relative path is resolved from the config directory.   |
| `constraint` | Enables foreign key constraints when set.                                           |

- `post` returns `[{ resource }]`, the path of the inserted row (`/{scope}/w/id,{id}`).
- `put` returns `{ update: true }` and `delete` returns `{ delete: true }` for each changed row.
- `put` and `delete` that change no rows return 404.
- SQL errors return 404.
