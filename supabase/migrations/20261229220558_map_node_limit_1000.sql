-- 1枚のマップに置けることば（ノード）の上限を、5,000から1,000に下げる（2026-12-30）
--
-- なぜ：スマホ（moto g66j）で測ると、ことばを動かすときの描画が 1,000個で1秒16回、2,000個で8回、
--   5,000個で3回だった。最後まで使える重さに収まる1,000個にする（諒さん決定）。
--   このとき一番大きいマップは28個で、超えている人はいない。
-- 1人あたり10,000個の上限と、数え方（文ごとに、増えた行があるときだけ）は 20261217093157 のまま。
-- 上限を変えるときは、画面の文言（src/features/limits.ts）も一緒に変える。

create or replace function public.check_node_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from inserted) then
    return null;
  end if;

  if exists (
    select 1 from public.nodes n
    where n.map_id in (select map_id from inserted)
    group by n.map_id
    having count(*) > 1000
  ) then
    raise exception 'LIMIT_NODES';
  end if;

  if exists (
    select 1 from public.nodes n
    join public.maps m on m.id = n.map_id
    where m.user_id in (
      select m2.user_id from public.maps m2 where m2.id in (select map_id from inserted)
    )
    group by m.user_id
    having count(*) > 10000
  ) then
    raise exception 'LIMIT_USER_NODES';
  end if;

  return null;
end;
$$;
