# ログインのメールの文面（日本語）

Supabase標準のメールは英語なので、日本語の文面を用意しておく（2026-12-07作成）。
**自分のドメイン＋Resend に切り替えたときに**、Supabaseの管理画面 → Authentication → Emails（Templates）に貼る。
切り替えの手順は `docs/email-setup.md`。
Supabase標準の送信のままだと文面を変えられないことがある。

| 種類 | 件名 | ファイル |
| --- | --- | --- |
| Confirm signup（登録の確認） | 【ほどマップ】登録の確認 | `confirm-signup.html` |
| Reset password（パスワードの再設定） | 【ほどマップ】パスワードの再設定 | `reset-password.html` |
| Change email address（メールアドレスの変更） | 【ほどマップ】メールアドレス変更の確認 | `change-email.html` |
| Reauthentication（パスワード変更の本人確認・2026-12-18追加） | 【ほどマップ】パスワード変更の確認コード | `reauthentication.html` |
| Password changed（セキュリティ通知・2026-12-18追加） | 【ほどマップ】パスワードが変更されました | `password-changed.html` |
| Email address changed（セキュリティ通知・2026-12-18追加） | 【ほどマップ】メールアドレスが変更されました | `email-changed.html` |

- `{{ .ConfirmationURL }}` は、Supabaseが押すためのリンクに置き換える
- 見た目は白黒。メールの画面は外のCSSが効かないことが多いので、style を直接書いている
- `{{ .Token }}` は、Supabaseが確認コード（数字）に置き換える（Reauthentication）
- 使っていない種類（Magic Link・Invite）は、今のほどマップでは送らない
- Reauthentication は、Secure password change をオンにすると、ログインから24時間以上たった人がパスワードを変えるときに送られる

- セキュリティ通知（Password changed・Email address changed）は、Authentication → Emails の「セキュリティ」でオンにしたときだけ送られる。乗っ取られた人が自分で早く気づけるように（2026-12-18）。`{{ .OldEmail }}` は前のメールアドレス
