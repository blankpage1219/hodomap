// アカウント削除（詳細設計書 7章）
// 画面からPOSTで呼ぶ。誰を消すかは、一緒に送られてくるログイン中の証明（トークン）から決める。
// 画面からidを受け取らないのが要点（受け取ると、他人のidを送られたときに消せてしまう）
//
// 2026-12-17：消す前に本人かどうかを確かめ直す（諒さん決定）
//   パスワードがある人：送られてきたパスワードを、DBの関数 verify_password_for_delete で確かめる
//     （15分に5回まちがえたら、しばらく断る）
//   パスワードがない人（Googleだけ）：10分以内にログインし直した人だけ消せる
//   画面だけで確かめると、トークンを持っている人は画面を飛ばしてここを直接呼べるので、ここで確かめる
//
// 2026-12-31：鍵を新しい形（sb_publishable_・sb_secret_）に移した。古い形（anon・service_role）は使わない
//   古い形は2027年の早いうちに廃止予定。新しい形なら、漏れたときに1つずつ替えられる
//
// 必要な環境変数（Supabaseが自動で入れる）：SUPABASE_URL、SUPABASE_PUBLISHABLE_KEYS、SUPABASE_SECRET_KEYS
//   KEYSの中身は {"default":"sb_…"} の形。鍵を作り直すときは、名前を default にするか、KEY_NAME を変える
// secretキーは「自分の分だけ」の守り（RLS）を素通りできる。ここ（サーバー側）だけで使い、画面のコードやGitHubには絶対に入れない
import { createClient } from 'npm:@supabase/supabase-js@2'

// 画面（ブラウザ）から呼べるようにするための決まりごと（CORS）
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// Googleだけの人は、この時間内にログインし直していれば消せる
const RECENT_SIGN_IN_MS = 10 * 60 * 1000
// 使う鍵の名前（SupabaseのSettings → API Keys に出る名前）
const KEY_NAME = 'default'
// パスワードの長さの上限（Supabaseのパスワードは72バイトまで。大きすぎる入力で重くさせない）
const MAX_PASSWORD_LENGTH = 200

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

/** 環境変数の {"default":"sb_…"} から、使う鍵を取り出す。なければ undefined */
const keyOf = (envName: string): string | undefined => {
  try {
    const key = JSON.parse(Deno.env.get(envName) ?? '{}')?.[KEY_NAME]
    return typeof key === 'string' && key !== '' ? key : undefined
  } catch {
    return undefined
  }
}

const readPassword = async (req: Request): Promise<string | null> => {
  try {
    const body = await req.json()
    const p = body?.password
    return typeof p === 'string' && p.length > 0 && p.length <= MAX_PASSWORD_LENGTH ? p : null
  } catch {
    return null
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return json(401, { error: 'unauthorized' })

  const url = Deno.env.get('SUPABASE_URL')
  const publishableKey = keyOf('SUPABASE_PUBLISHABLE_KEYS')
  const secretKey = keyOf('SUPABASE_SECRET_KEYS')
  if (!url || !publishableKey || !secretKey) {
    console.error('missing keys', { url: !!url, publishable: !!publishableKey, secret: !!secretKey })
    return json(500, { error: 'server misconfigured' })
  }

  // 処理1：トークンで本人を確かめる。確かめられなければ401
  const asUser = createClient(url, publishableKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  })
  const { data: userData, error: userError } = await asUser.auth.getUser()
  if (userError || !userData.user) return json(401, { error: 'unauthorized' })
  const user = userData.user

  const admin = createClient(url, secretKey, { auth: { persistSession: false } })

  // 処理2：本人かどうかを確かめ直す
  const hasPassword = (user.identities ?? []).some((i) => i.provider === 'email')
  let verified = false
  if (hasPassword) {
    const password = await readPassword(req)
    if (!password) return json(400, { error: 'password_required' })
    const { data: result, error: rpcError } = await admin.rpc('verify_password_for_delete', {
      p_user_id: user.id,
      p_password: password,
    })
    if (rpcError) {
      console.error('verify failed', rpcError.message)
      return json(500, { error: 'verify failed' })
    }
    if (result === 'wrong') return json(403, { error: 'wrong_password' })
    if (result === 'locked') return json(429, { error: 'too_many_attempts' })
    verified = result === 'ok'
    // 'no_password'（メールで登録したがパスワードがない）は、下の「最近ログインした」で確かめる
  }
  if (!verified) {
    const last = user.last_sign_in_at ? Date.parse(user.last_sign_in_at) : NaN
    if (!(Date.now() - last <= RECENT_SIGN_IN_MS)) return json(403, { error: 'reauth_required' })
  }

  // 処理3：管理用の接続で、その本人だけを消す。マップ・ノード・タグ・つなぎは連鎖で消える
  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id)
  if (deleteError) {
    console.error('deleteUser failed', deleteError.message)
    return json(500, { error: 'delete failed' })
  }

  return json(200, { ok: true })
})
