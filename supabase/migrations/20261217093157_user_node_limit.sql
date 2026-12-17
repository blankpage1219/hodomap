-- 1人あたりのことば（ノード）の合計に上限を足す（2026-12-17 セキュリティの点検）
--
-- なぜ：これまでの上限は「1枚5,000ノード」「1人10,000枚」で、計算上は1人で約50GB書けた。
--   無料プランのDBは500MBなので、悪いプログラムが1アカウントで全員分の容量を使い切れてしまう。
--   1人10,000ノードにすると、1アカウントで使えるのは約30MBまで（ふつうの使い方なら何年も届かない）。
--   ゴミ箱のマップのノードも数に入る（30日で消えるまでは容量を使うため）。
--
-- 作りを「1行ごと」から「1回の保存（文）ごと」に変える：
--   ①1行ごとに数えると、まとめて足したとき（元に戻す・大きな枝）に、足す数×全体の数だけ数えて重くなる。
--     1回の保存につき、足し終わったあとに1回だけ数える。超えていたら、その保存ごと取り消す。
--   ②画面の保存は「あれば書き換え、なければ追加」（upsert）。1行ごとの作りでは、書き換えでも
--     追加の前の確認が動き、上限ちょうどの人は文字の書き換えまで保存できなかった（1枚5,000も同じ）。
--     文ごとの作りでは、実際に増えた行（inserted）だけが対象なので、書き換えだけの保存は数えない。
--
-- 上限を変えるときは、この関数の 5000・10000 と、画面の文言（src/features/limits.ts）を一緒に変える。

drop trigger nodes_limit on public.nodes;

create or replace function public.check_node_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- 書き換えだけの保存なら、増えた行はない
  if not exists (select 1 from inserted) then
    return null;
  end if;

  -- 1枚5,000まで
  if exists (
    select 1 from public.nodes n
    where n.map_id in (select map_id from inserted)
    group by n.map_id
    having count(*) > 5000
  ) then
    raise exception 'LIMIT_NODES';
  end if;

  -- 1人10,000まで（ゴミ箱のマップも含む）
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

create trigger nodes_limit
  after insert on public.nodes
  referencing new table as inserted
  for each statement execute function public.check_node_limit();
