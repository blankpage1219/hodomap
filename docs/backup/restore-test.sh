#!/usr/bin/env bash
# バックアップの復元テスト（詳細設計書 8章・2026-12-27に作り直し）
#
# 使い方（Macのターミナルで、リポジトリのいちばん上のフォルダから）：
#   bash docs/backup/restore-test.sh <バックアップ.sql.gz.age> <開ける鍵のファイル>
#   接続文字列は、打ったあとに聞かれる（画面にも、ターミナルの履歴にも残らない）
#
# やること：
#   1. 止まる仕組み：本番の接続先・[ ] が残った接続文字列・中身があるDB には入れない
#   2. バックアップを開ける（開けたファイルは一時フォルダに置き、最後に必ず消す）
#   3. supabase/migrations を古い順に流して、表の作りを入れる
#   4. トリガー（上限チェック・更新日）を止めて、中身を入れる
#   5. バックアップの行数と、入れたあとの行数を表ごとにくらべる
set -euo pipefail

PROD_REF='elizhyczfsdhjcurlovj' # 本番（hodomap）。ここには絶対に入れない
MIGRATIONS_DIR="${MIGRATIONS_DIR:-supabase/migrations}"

say() { printf '%s\n' "$*"; }
stop() { printf '\n止めました：%s\n' "$*" >&2; exit 1; }

# ---------- 渡すもの ----------
[ $# -eq 2 ] || stop "使い方：bash docs/backup/restore-test.sh <バックアップ.sql.gz.age> <開ける鍵のファイル>"
backup=$1
key=$2
[ -f "$backup" ] || stop "バックアップのファイルが見つかりません：$backup"
[ -f "$key" ] || stop "開ける鍵のファイルが見つかりません：$key"
[ -d "$MIGRATIONS_DIR" ] || stop "$MIGRATIONS_DIR がありません。リポジトリのいちばん上のフォルダで動かしてください"
for tool in age psql gunzip; do
  command -v "$tool" >/dev/null || stop "$tool が入っていません"
done

# ---------- 接続先 ----------
if [ -z "${RESTORE_DB_URL:-}" ]; then
  printf 'テスト用プロジェクトの接続文字列（Session pooler・パスワード入り）を貼って Enter：'
  IFS= read -rs RESTORE_DB_URL
  printf '\n'
fi
DB_URL=$RESTORE_DB_URL
[ -n "$DB_URL" ] || stop "接続文字列が空です"
case "$DB_URL" in
  *"$PROD_REF"*) stop "本番（hodomap）の接続文字列です。テスト用プロジェクトの文字列を使ってください" ;;
esac
case "$DB_URL" in
  *'['* | *']'*) stop "接続文字列に [ ] が残っています。[パスワード] の部分を、[ ] ごと本物のパスワードに置きかえてください" ;;
esac

export PGCONNECT_TIMEOUT=15
q() { psql "$DB_URL" -X -q -At -v ON_ERROR_STOP=1 -c "$1"; }

say "1/5 接続先を確かめています…"
q 'select 1' >/dev/null || stop "つながりませんでした。接続文字列とパスワードを確かめてください"
filled=$(q "select (select count(*) from information_schema.tables where table_schema = 'public') + (select count(*) from auth.users)")
[ "$filled" = "0" ] || stop "このDBには、もう表かユーザーがあります（空のテスト用プロジェクトだけに入れます）"
say "    空のDBでした"

# ---------- 開ける ----------
work=$(mktemp -d)
chmod 700 "$work"
trap 'rm -rf "$work"' EXIT
say "2/5 バックアップを開けています…"
age -d -i "$key" "$backup" | gunzip >"$work/data.sql" || stop "開けられませんでした。鍵とバックアップの組み合わせを確かめてください"
[ -s "$work/data.sql" ] || stop "開けた中身が空でした"

# 新しい pg_dump（17.6・16.10 など、2025年8月以降の版）は \restrict という行を入れる。
# 古い psql はこの行を読めないので、先に試して、読めなければ止める
if grep -q '^\\restrict ' "$work/data.sql"; then
  printf '\\restrict t\n\\unrestrict t\n' | psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 >/dev/null 2>&1 ||
    stop "psql が古いです（今は $(psql --version | awk '{print $3}')）。brew upgrade libpq をしてから、もう一度動かしてください"
fi

# バックアップの中の、表ごとの行数（COPY から \. までの行を数える）
awk '
  /^COPY / { table = $2; n = 0; inside = 1; next }
  inside && /^\\\.$/ { print table, n; inside = 0; next }
  inside { n++ }
' "$work/data.sql" >"$work/expected.txt"
[ -s "$work/expected.txt" ] || stop "バックアップの中に表が1つも見つかりませんでした"

# ---------- 表の作り ----------
say "3/5 表の作りを入れています（supabase/migrations を古い順に）…"
for f in $(ls "$MIGRATIONS_DIR"/*.sql | sort); do
  say "    $(basename "$f")"
  psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction -f "$f" >/dev/null ||
    stop "$(basename "$f") で失敗しました（上のエラーを見てください）。テスト用プロジェクトを作り直してから、やり直してください"
done

# ---------- 中身 ----------
say "4/5 中身を入れています（トリガーを止めて）…"
psql "$DB_URL" -X -q -v ON_ERROR_STOP=1 --single-transaction \
  -c 'set session_replication_role = replica' -f "$work/data.sql" >/dev/null ||
  stop "中身を入れるところで失敗しました（何も入っていません）"

# ---------- くらべる ----------
say "5/5 行数をくらべています…"
printf '\n%-28s %10s %10s\n' '表' 'バックアップ' '入れたあと'
ok=1
while read -r table expected; do
  actual=$(q "select count(*) from $table")
  mark='OK'
  [ "$actual" = "$expected" ] || { mark='ちがう'; ok=0; }
  printf '%-28s %10s %10s  %s\n' "$table" "$expected" "$actual" "$mark"
done <"$work/expected.txt"

if [ "$ok" = 1 ]; then
  say ""
  say "すべての表で行数が同じでした。復元テストは成功です"
  say "開けたファイルは消しました。あとは、開ける鍵のファイルを消して、テスト用プロジェクトを消してください"
else
  stop "行数がちがう表があります（上の表を見てください）"
fi
