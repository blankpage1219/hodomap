# 毎週見る数字（2026-12-14 作成）

Instagram・X・noteから来た人が、実際にほどマップを使い始めたかを見るための数え方。
**数えるのは人数とマップの枚数だけ。マップの中身（文字）は読まない。**

## 流れと、どこで数えるか

| 段階 | 数字 | どこで見るか |
| --- | --- | --- |
| 知る | リーチ・フォロワー以外へのリーチ | Instagramのインサイト |
| 興味 | プロフィールへの移動 | Instagramのインサイト |
| 来る | サイトへのリンクのタップ | Instagramのインサイト |
| 登録 | 新しく登録した人（確認メールを押した人） | 下のSQL |
| 使い始める | 最初のマップを作った人 | 下のSQL |
| 続ける | 7日以内にマップを書き換えた人 | 下のSQL |

## SQL（Supabase の SQL Editor か、Claude が読み取り専用で実行）

```sql
select
  (select count(*) from auth.users) as users,                                   -- 登録した人（全部）
  (select count(*) from auth.users where email_confirmed_at is not null) as confirmed_users,
  (select count(*) from auth.users where created_at > now() - interval '7 days') as new_users_7d,
  (select count(distinct user_id) from public.maps) as users_with_map,           -- 1枚でもマップを作った人
  (select count(*) from public.maps where deleted_at is null) as maps_alive,
  (select count(distinct user_id) from public.maps
     where updated_at > now() - interval '7 days') as active_users_7d;          -- この7日で書いた人
```

- 「使い始めた割合」＝ users_with_map ÷ confirmed_users
- 自分と試しのアカウントは引いて考える

## 記録

| 日付 | 登録 | 確認済み | 7日の新規 | マップを作った人 | 7日で書いた人 | メモ |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-14 | 2 | 2 | 1 | 1 | 1 | 諒さん＋試しのアカウント（+test1、削除予定）。公開前の基準 |
