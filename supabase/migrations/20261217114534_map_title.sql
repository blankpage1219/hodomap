-- マップの名前を、真ん中のことばと分けて持つ（2026-12-17 諒さん：名前と真ん中の中身は必ずしも一致しない）
--
-- title が空（null）のマップは、これまでどおり真ん中のことばの1行目を名前として出す（画面側の displayTitle）。
-- 名前を付けたら、その名前を出す。名前を消すと、また真ん中の1行目に戻る。
-- 長さは1〜100文字（空の名前は null にして入れる）。書き換えの権限は maps のRLS（本人だけ）のまま。

alter table public.maps
  add column title text check (title is null or char_length(title) between 1 and 100);

-- 一覧のビューに名前を足す（列は最後に足す。見る人の権限で動く設定はそのまま）
create or replace view public.map_list
with (security_invoker = true) as
select
  m.id,
  m.type,
  m.created_at,
  m.updated_at,
  m.deleted_at,
  n.content as root_content,
  m.title
from public.maps m
left join public.nodes n on n.map_id = m.id and n.is_root;
