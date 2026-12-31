<p align="right">
  <a href="https://github.com/where-org/where-server-app-sqlite3/blob/main/README.md">EN</a> | JA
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

Node.js に組み込みの `node:sqlite` を使います。

## インストール
```sh
npm i @where-org/where-server-app-sqlite3
```

## 設定

`config/server-app.yaml` に次を書きます。

- `[...]` - プレースホルダー。値に置き換えます
- `${VAR:-default}` - 環境変数。無いときは既定値になります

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

| キー | 説明 |
|---|---|
| `storage` | データベースのファイルのパス。相対パスは config ディレクトリから解決する |
| `constraints` | 外部キー制約を有効にする。既定は `true` |
| `cacheSize` | `PRAGMA cache_size` の値。既定は `-64000` |
| `synchronous` | `PRAGMA synchronous` の値。既定は `NORMAL` |

データベースは `PRAGMA journal_mode = WAL` で動きます。

scope はテーブル名です。テーブルは先に作っておきます。

## 条件

- `*` と `!*` は、英字の大文字と小文字を区別しません。
- `=` と `!` は、大文字と小文字を区別します。
- null の行は、昇順で先頭、降順で末尾になります。

## 応答

- `get` は、行をオブジェクトで返します。
- `post`、`put`、`delete` は `[{ changes, lastInsertRowid }]` を返します。`lastInsertRowid` は、最後に追加した行の rowid です。
- `put` と `delete` は、変わる行が無いと 404 を返します。
- SQL のエラーは 404 を返します。

## 返る値

| 列 | 返る値 |
|---|---|
| INTEGER、BIGINT | 数値。安全な範囲を超える整数は文字列 |
| REAL、DECIMAL | 数値 |
| BOOLEAN | `1` か `0` |
| DATE、TIMESTAMP | 保存されている文字列 |

日時は、Node.js のプロセスのローカル時刻で、タイムゾーンを付けずに書き込みます。

## Legacy

`@where-org/where-server-app-sqlite3/legacy` は、`sqlite3` パッケージを使う以前の実装です。

```yaml
[APP_NAME]:

  app:
    module: '@where-org/where-server-app-sqlite3/legacy'
    credential:
      storage   : [DATABASE_FILE]
      constraint: true
```

| キー | 説明 |
|---|---|
| `storage` | データベースのファイルのパス。相対パスは config ディレクトリから解決する |
| `constraint` | 書くと、外部キー制約を有効にする |

- `post` は `[{ resource }]` を返します。追加した行のパス（`/{scope}/w/id,{id}`）です。
- 変わった行ごとに、`put` は `{ update: true }`、`delete` は `{ delete: true }` を返します。
- `put` と `delete` は、変わる行が無いと 404 を返します。
- SQL のエラーは 404 を返します。
