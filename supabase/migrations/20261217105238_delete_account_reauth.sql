-- アカウント削除の前に、パスワードを確かめる（2026-12-17 諒さん決定・セキュリティの点検）
--
-- なぜ：これまではログイン中なら確認の言葉だけで消せた。ロックしていないスマホを他人に触られたときや、
--   ログインの証明（トークン）を盗まれたときに、本人の気づかないうちに全部消されてしまう。
--
-- 確かめる場所：Edge Function（delete-account）から、管理用の接続（service_role）でこの関数を呼ぶ。
--   画面だけで確かめると、トークンを持っている人は画面を飛ばして直接呼べるため、サーバー側でやる。
--   Supabaseのログイン（signInWithPassword）で確かめないのは、ロボットよけ（Turnstile）の合言葉が要り、
--   サーバーからは渡せないため。パスワードはSupabaseと同じ形（bcrypt）で保存されているので、pgcryptoで比べる。
--
-- 当てずっぽうよけ：15分に5回まちがえたら、その間は確かめずに断る（トークンを持った人に、何度も試させない）。

create table public.account_delete_attempts (
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index account_delete_attempts_user_at_idx on public.account_delete_attempts (user_id, at);
-- 画面（API）からは読み書きさせない。RLSをオンにして、許可を1つも作らない
alter table public.account_delete_attempts enable row level security;
revoke all on table public.account_delete_attempts from public, anon, authenticated;

-- 戻り値：'ok'（合っている）、'wrong'（違う）、'locked'（まちがえすぎ）、'no_password'（パスワードがない人）
create function public.verify_password_for_delete(p_user_id uuid, p_password text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hash text;
begin
  if (
    select count(*) from public.account_delete_attempts
    where user_id = p_user_id and at > now() - interval '15 minutes'
  ) >= 5 then
    return 'locked';
  end if;

  select encrypted_password into v_hash from auth.users where id = p_user_id;
  if v_hash is null or v_hash = '' then
    return 'no_password';
  end if;

  if extensions.crypt(p_password, v_hash) = v_hash then
    return 'ok';
  end if;

  insert into public.account_delete_attempts (user_id) values (p_user_id);
  return 'wrong';
end;
$$;

-- 呼べるのは管理用の接続（Edge Functionの中）だけ
revoke all on function public.verify_password_for_delete(uuid, text) from public, anon, authenticated;
grant execute on function public.verify_password_for_delete(uuid, text) to service_role;
