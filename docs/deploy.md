# Cloudflare Workers で公開する手順（2026-12-10）

ほどマップは Cloudflare **Workers**（Static Assets）で公開している。
今の公開URL：**https://hodomap.com**（2026-12-11 に Cloudflare で購入・Workers に接続。1年 $11.17、自動更新）
前のURL https://hodomap.blankpage1219.workers.dev は止めてある。2026-12-15 に Supabase の Redirect URLs から削除。Workers の Settings → Domains & Routes の「本番 Worker URL」は、12/15 にオフにしたつもりがオンのままだったので、**2026-12-16 にオフ**にし直した（同じ日に「プレビューURL」もオフ）。workers.dev を開くとサーバーは404を返す。ただし、前に開いたことのあるブラウザでは、端末に保存されたアプリ（Service Worker）が出ることがある。マップの中身は端末に置いていないので、気になるならそのブラウザで workers.dev のサイトデータを消せばよい。

**設定を変えたら、ページを読み込み直して、変えた値が残っているかを確かめる**（12/15の取りこぼしの教訓）。

> はじめは Cloudflare Pages の予定だったが、2026-12 時点の Cloudflare は新しいサイトに Workers を勧めていて、
> 管理画面の「Create app」からは Workers の設定画面になる。画面だけのアプリなら Workers でも同じように公開できるので、Workers にした。

> ログインのメールは 2026-12-13 から Resend 経由で `ほどマップ <no-reply@hodomap.com>` から送っている。
> ほかの人も、自分で登録して確認メールを受け取れる（手順は `docs/email-setup.md`）。

## しくみ

- `main` に push すると、Cloudflare が自動で `npm run build` → `npx wrangler deploy` をする（Workers Builds）
- 何を配るかはリポジトリの `wrangler.jsonc` に書いてある：`dist` をそのまま配る。`/maps/〇〇` などで再読み込みしても `index.html` を返す（`not_found_handling: single-page-application`）
- `public/_headers`（安全のためのヘッダー）は Workers でもそのまま効く
- サーバーの処理は持たない（DB・ログインは Supabase）

## 0. 前もって

- [ ] Macのターミナルで `git push` が終わっていて、GitHubの `blankpage1219/hodomap` が最新になっている
- [ ] 手元で `npm run build` が通る（Cloudflareでも同じことをする）

## 1. Cloudflareのアカウント（済み）

- 2段階認証をオンにする（右上のアカウント → Profile → Authentication）。管理者アカウントの乗っ取りが、外からの攻撃でいちばん現実的なので
- workers.dev のサブドメインは `blankpage1219`（最初はメールアドレスから自動で付いた名前だったので変えた。Workers & Pages の一覧の右側「サブドメイン」→ 変更）

## 2. Workers のプロジェクトを作る（済み・作り直すときの手順）

1. **Workers & Pages** → **作成** → **Create app** → **Git リポジトリをインポート**
2. GitHubとつなぐ。GitHub側では **Only select repositories** を選び、`hodomap` だけを許可する
3. 設定

   | 項目 | 値 |
   | --- | --- |
   | プロジェクト名 | `hodomap` |
   | ビルドコマンド | `npm run build` |
   | デプロイコマンド | `npx wrangler deploy` |
   | プレビュービルド | オフ |
   | Cloudflare Access | オフ |
   | 詳細設定 → パス | `/` |
   | 詳細設定 → APIトークン | 新しいトークンを作成（自動） |

4. 詳細設定の **ビルド変数**（変数名・変数値の欄。1組ずつ「＋変数を追加する」）

   | 変数名 | 変数値 |
   | --- | --- |
   | `VITE_SUPABASE_URL` | `https://〜.supabase.co` |
   | `VITE_SUPABASE_ANON_KEY` | `.env.local` と同じ公開用のキー（`sb_publishable_…`） |
   | `NODE_VERSION` | `22` |

   - **service_role キーは絶対に入れない**（画面のコードに入ると、誰でも全部のデータを触れてしまう）
   - 「変数とシークレット」（動いているときの設定）ではなく、**ビルド変数**に入れる。ビルドのときに画面のコードへ埋め込まれるため
   - ロボットよけを使うときは、あとで `VITE_TURNSTILE_SITE_KEY` を足す

5. **デプロイ**
6. **ドメイン** タブで、プロダクションのURLはオン、**プレビューのURLはオフ**にする

## 3. SupabaseにURLを登録する

1. Supabase → **Authentication** → **URL Configuration**
   （スマホからは https://supabase.com/dashboard/project/elizhyczfsdhjcurlovj/auth/url-configuration を直接開くと早い）
2. **Site URL**：`https://hodomap.com`（ここには `*` を使えない）
3. **Redirect URLs**：`https://hodomap.com/**`（末尾の `/**` を忘れると、`/reset-password` に戻れない）
   - 前のURL `https://hodomap.blankpage1219.workers.dev/**` は 2026-12-15 に消した（前のURL自体を止めたため）
4. 開発用の `http://localhost:5173/**` は消さずに残す

## 4. 公開したら確かめること（2026-12-10 すべてOK）

- [x] 公開したURLを開くと、紹介ページが出る
- [x] メールアドレスとパスワードでログインでき、マップの一覧・マップ画面が開き、書いた内容が保存される
- [x] マップ画面で再読み込みしても、「ページが見つかりません」にならない
- [x] Chromeの開発者ツール（⌥⌘I）→ Console に赤いエラー（特に `Content Security Policy`）がない
- [x] Network で **⌘⇧R**（Service Workerを通さずに読み直す）→ **Doc** の行 → Response headers に `content-security-policy` と `x-frame-options` がある
  - ふつうの再読み込みだと、PWAのService Workerが手元からページを出すので、ヘッダーが見えない
- [ ] スマホ（モトローラ）のChromeで開き、メニューの「ホーム画面に追加」で、新しいアイコンでホーム画面に置ける

## うまくいかないとき

- **ビルドが失敗する**：Workers の **デプロイ** タブ → 失敗したビルド → ログを見る。多いのはビルド変数の打ち間違い（1つの欄に複数を入れない）と、`NODE_VERSION` の入れ忘れ
- **画面は出るがログインできない／データが出ない**：Consoleに `Content Security Policy` のエラーがあれば `public/_headers` の `connect-src` を確かめる（SupabaseのURLを変えたときは、ここも変える）
- **ログインのあと localhost に戻ってしまう**：3. のSite URLとRedirect URLsを確かめる
- **前の版に戻したい**：Workers の **デプロイ** タブ → 戻したい版 → ロールバック
- **GitHubのユーザー名やリポジトリ名を変えたい**：Cloudflare側のつながりが切れることがある。変えたら、Workers の設定 → ビルド でリポジトリのつながりを確かめる

## あとでやること

- **Googleログイン**：Google Cloud で OAuth のクライアントを作り、Supabase の Authentication → Providers → Google に入れる。**そのあとで**ビルド変数に `VITE_GOOGLE_LOGIN=on` を足して公開し直すと、ログイン画面に「Googleで続ける」が出る（2026-12-16から。Supabase側がオフのままボタンを出すと、押した人が英語のエラー画面に飛ぶため）
  - **2026-12-17 にGoogle側とSupabase側の設定まで済んだ**（ボタンを出すのはまだ）
    - Google Cloud のプロジェクト：`hodomap-1219`（IDはあとから変えられない。12/16に作った `hodomap-517908` は数字が自動で付いたので削除した）
    - Google Auth Platform：アプリ名「ほどマップ」、対象は外部、公開の状態は**テスト中**。ホームページ・プライバシーポリシー・利用規約は hodomap.com の各ページ、承認済みドメインは `hodomap.com`。ロゴは入れていない（入れるとGoogleの確認が要る）
    - スコープ：`openid`・`.../auth/userinfo.email`・`.../auth/userinfo.profile` の3つだけ（すべて非機密。審査は要らない）
    - OAuth クライアント `hodomap-web`（ウェブ アプリケーション）：JavaScript生成元は `https://hodomap.com` と `http://localhost:5173`、リダイレクトURIは `https://elizhyczfsdhjcurlovj.supabase.co/auth/v1/callback`（Supabaseの画面のCallback URLと同じ）
    - Supabase → Authentication → Sign In / Providers → Google をオンにし、クライアントIDとシークレットを入れた。ノンスチェックのスキップ・メールアドレスなしの許可はオフのまま
    - シークレットはGoogleが作ったときに1回しか見せない。なくしたら、クライアントの画面で新しいシークレットを作ってSupabaseに入れ直す
  - **残り**（この順番で）
    1. Google Auth Platform → 対象 → テストユーザーに自分のGoogleアカウントを足す（テスト中は、ここにいる人しかGoogleでログインできない）
    2. 手元で確かめる：`.env.local` に `VITE_GOOGLE_LOGIN=on`（12/17に足し済み）→ `npm run dev` → http://localhost:5173/login で「Googleで続ける」→ マップ一覧に戻るか
    3. Cloudflare のビルド変数に `VITE_GOOGLE_LOGIN=on` を足して公開し直す
    4. 一般公開の前に、Google Auth Platform → 対象 →「アプリを公開」（本番にする）。しないと、テストユーザー以外はGoogleでログインできない
    5. 公開前に見直す：サポートメール（Googleのログイン画面でアプリ名を押すと見える）。今は個人のGmail。Googleグループなどに変えられる
  - うまくいかないとき：`redirect_uri_mismatch` → Google側のリダイレクトURIとSupabaseのCallback URLが1文字でも違う。`access_blocked`／「アクセスをブロック」→ テストユーザーに入っていない。どちらも、Googleの設定が行き渡るまで5分〜数時間かかることがある
- **メールをResendに切り替える**：済み（2026-12-13）。問い合わせ用の hello@hodomap.com も済み（2026-12-14、`docs/email-setup.md` のB）
- **独自ドメイン**：済み（2026-12-11）。Workers の **ドメイン** タブ →「ドメインを追加」で hodomap.com を付けた
- **ロボットよけ**：順番が大事。①CloudflareでTurnstileの鍵を作る → ②`VITE_TURNSTILE_SITE_KEY` をビルド変数に足して公開し直す → ③**最後に**SupabaseのAuthentication → Attack Protection でCaptchaをオンにして秘密の鍵を入れる。③を先にすると、鍵のない画面からログインできなくなる
  - **2026-12-16 に完了**：ウィジェット「hodomap」（ホスト名 hodomap.com・localhost、Managed、Pre-clearanceなし）。サイトキーはビルド変数と .env.local に、秘密の鍵はSupabaseのAttack Protectionに。ログインと再設定メールの送信を確認済み。Turnstileの画面の「Spin でセットアップ／Spin で修正」は使わない（確認の後半はSupabaseがやるため。押すとウィジェットが増える）
- **バックアップ**：`docs/backup/README.md` の手順
