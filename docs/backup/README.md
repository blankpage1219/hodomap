# バックアップと復元（詳細設計書 8章）

2026-12-07にひな形を作成。2026-12-16：hodomap-backup（Private）を作成、鍵を作成（諒さん）。2026-12-20：初めて成功（#4）。公開前に一度、復元テストをする（下の「復元のしかた」）。

## しくみ

- 週に1回（月曜 3:17 日本時間）、GitHub ActionsがDBの中身を書き出す
- 書き出したものは圧縮して **age** で暗号化し、非公開リポジトリ `hodomap-backup` に保存する。最新12週分だけ残す
- 鍵は2つ。**閉じる鍵**（公開鍵）はGitHubに渡す。**開ける鍵**（秘密鍵）は諒さんだけが持ち、GitHubには置かない。GitHubの設定が漏れても、中身は読めない
- 表の作り（スキーマ）は `supabase/migrations` にあるので、バックアップは中身（データ）だけ
  - 対象：ほどマップの表（maps・nodes・tags・map_tags）と、ログインの表（auth.users・auth.identities）
- 失敗したらGitHubから通知メールが届く

## 準備（1回だけ・諒さんの操作）

1. **非公開リポジトリを作る**：GitHubで `hodomap-backup` を **Private** で作る
2. **鍵を作る**（Macのターミナル）
   ```bash
   brew install age
   age-keygen -o hodomap-backup-key.txt
   ```
   - 画面に出る `Public key: age1...` が **閉じる鍵**（age 1.4 では量子耐性の鍵 `age1pq1...` になり、2,000字ほどと長い。GitHub Actions 側も age 1.4 を Go から入れるようにしてある）
   - `hodomap-backup-key.txt` の中身が **開ける鍵**。パスワード管理アプリなど安全な場所に保存し、ファイルは消す。**なくすとバックアップを開けない**
3. **閉じる鍵を登録**：`hodomap-backup` → Settings → Secrets and variables → Actions → **Variables** に `AGE_RECIPIENT`（値は `age1...`）
4. **DBの接続先を登録**：Supabase → Connect → **Session pooler** の接続文字列（`postgresql://postgres.xxxx:[パスワード]@aws-...pooler.supabase.com:5432/postgres`）を、同じ画面の **Secrets** に `SUPABASE_DB_URL` として登録。GitHubの実行環境はIPv6につながらないので、Direct connectionではなくSession poolerを使う
5. **設定ファイルを置く**：このフォルダの `weekly-backup.yml` を、`hodomap-backup` の `.github/workflows/weekly-backup.yml` にコピーしてpush
6. **手で1回動かす**：Actions → weekly-backup → Run workflow。`backups/` に `.sql.gz.age` ができれば成功

## 復元のしかた（公開前に一度、別のプロジェクトで試す）

手順は `restore-test.sh` にまとめてある（2026-12-27）。止まる仕組み（本番の接続先・`[ ]` が残った接続文字列・中身があるDBには入れない）つき。

1. Supabaseで**空のテスト用プロジェクト**を用意する（今は `hodomap-restore-test`。終わったら消す）
2. その **Connect → Session pooler** の接続文字列を用意する。DBのパスワードは「Reset database password」で作り直して入れる（`[ ]` は残さない）
3. `hodomap-backup` の `backups/` から、いちばん新しい `.sql.gz.age` をダウンロードする。開ける鍵を一時的にファイルにする（例：`~/hodomap-backup-key.txt`）
4. リポジトリのいちばん上のフォルダで動かす。接続文字列は、打ったあとに聞かれる（画面にも履歴にも残らない）
   ```bash
   bash docs/backup/restore-test.sh ~/Downloads/hodomap-YYYY-MM-DD.sql.gz.age ~/hodomap-backup-key.txt
   ```
   中では：開ける → `supabase/migrations` を古い順に流す → トリガーを止めて中身を入れる → 表ごとの行数をくらべる → 開けたファイルを消す
5. 「すべての表で行数が同じでした」と出たら成功。開ける鍵のファイルを消し、テスト用プロジェクトを消す
6. 本物で戻すとき（本当に壊れたとき）は、同じ手順を新しいプロジェクトに。そのあと、アプリの接続先（ビルド変数）・Redirect URLs・Edge Function・メールの設定を新しいプロジェクトに付け直す

## 公開前の復元テストで確かめること

- [ ] Session poolerで `pg_dump` が通るか（`auth.users` を読む権限があるか）
- [ ] 復元先でトリガー（上限チェック・更新日）が邪魔をしないか
- [ ] ゴミ箱の自動削除（Supabase Cron）とEdge Functionは、復元先で別に設定が要る（バックアップには入らない）
