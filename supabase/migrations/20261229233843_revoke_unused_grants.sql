-- ログインした人（authenticated）に付いていた、使っていない権限を外す（2026-12-30・最小権限）
--
-- なぜ：Supabaseの初期設定で、表を丸ごと空にする TRUNCATE などが付いたままだった。TRUNCATE は行ごとの守り（RLS）が効かない。
--   アプリの通り道（API）からは使えないので実害はなかったが、守りを二重にするために外す。
-- 残すもの：maps・nodes・tags は読む・足す・直す・消す。map_tags は読む・足す・消す（直す操作はない）。map_list は読むだけ。
-- 新しい表を作ったときも、同じように要らない権限を外すこと。

revoke truncate, references, trigger on public.maps, public.nodes, public.tags, public.map_tags from authenticated;
revoke update on public.map_tags from authenticated;
revoke insert, update, delete, truncate, references, trigger on public.map_list from authenticated;
