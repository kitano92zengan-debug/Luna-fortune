# 🌙 Luna 占い師 — Stripe決済セットアップガイド

## ファイル構成

```
luna-stripe/
├── server.js          ← Node.js サーバー（Stripe連携）
├── package.json       ← 依存パッケージ定義
├── vercel.json        ← Vercel デプロイ設定
├── .env.example       ← 環境変数テンプレート
└── public/
    └── index.html     ← フロントエンド（Luna UI）
```

---

## STEP 1 — Stripe アカウント準備

1. https://stripe.com/jp でアカウント作成
2. ダッシュボード → **開発者 → APIキー** を開く
3. 「テスト」モードであることを確認（左上のトグル）
4. **公開可能キー**（pk_test_...）と**シークレットキー**（sk_test_...）をメモ

---

## STEP 2 — ローカル環境セットアップ

```bash
# リポジトリを任意のフォルダに展開後

# 1. 依存パッケージをインストール
npm install

# 2. 環境変数ファイルを作成
cp .env.example .env

# 3. .env を編集して各キーを入力
#    STRIPE_SECRET_KEY=sk_test_xxxxx
#    ANTHROPIC_API_KEY=sk-ant-xxxxx
#    FRONTEND_URL=http://localhost:3000
```

---

## STEP 3 — Stripe Webhook のローカルテスト

```bash
# Stripe CLI をインストール（初回のみ）
# Mac:   brew install stripe/stripe-cli/stripe
# Win:   https://github.com/stripe/stripe-cli/releases

# Stripe にログイン
stripe login

# Webhook をローカルに転送（別ターミナルで起動）
stripe listen --forward-to localhost:3000/webhook

# ↑ 表示された "whsec_..." を .env の STRIPE_WEBHOOK_SECRET に貼る
```

---

## STEP 4 — ローカル起動 & テスト

```bash
# サーバー起動
npm start
# → http://localhost:3000 でアクセス

# テスト決済カード番号
# 成功: 4242 4242 4242 4242 / 期限: 任意の未来日 / CVV: 任意3桁
# 失敗: 4000 0000 0000 0002
# 要認証: 4000 0025 0000 3155
```

---

## STEP 5 — Vercel へデプロイ（本番）

```bash
# Vercel CLI インストール（初回のみ）
npm i -g vercel

# デプロイ（初回は対話式で設定）
vercel

# 環境変数を Vercel に設定
vercel env add STRIPE_SECRET_KEY
vercel env add STRIPE_WEBHOOK_SECRET
vercel env add ANTHROPIC_API_KEY
vercel env add FRONTEND_URL  # https://your-project.vercel.app

# 本番デプロイ
vercel --prod
```

---

## STEP 6 — 本番 Webhook 設定

1. Stripe ダッシュボード → **開発者 → Webhook**
2. 「エンドポイントを追加」
3. URL: `https://your-project.vercel.app/webhook`
4. イベント: `checkout.session.completed` を選択
5. 作成後、**署名シークレット**（whsec_...）を Vercel 環境変数に設定

---

## STEP 7 — 本番モードへの切り替え

1. Stripe ダッシュボード → 左上トグルで「**本番**」に切り替え
2. **本番キー**（sk_live_...）を取得
3. Vercel の `STRIPE_SECRET_KEY` を本番キーに更新
4. 本番用 Webhook を再設定（ステップ6を繰り返す）

---

## 領収書の設定（オプション）

Stripe ダッシュボード → **設定 → メール** で領収書の自動送信をONにすると、
決済完了後に顧客へ自動でメール送付されます。

---

## テスト決済の確認

1. アプリで「星幽の神託（¥1,500）」を選択
2. フォーム入力 → 「Stripeで決済して占う」をクリック
3. テストカード `4242 4242 4242 4242` で決済
4. 決済完了 → 自動でアプリに戻り鑑定文が表示される
5. Stripe ダッシュボードで「支払い」に記録があることを確認

---

## よくある質問

**Q: 決済後に鑑定文が表示されない**
→ `FRONTEND_URL` が正しく設定されているか確認。`success_url` のドメインと一致する必要があります。

**Q: Webhook エラーになる**
→ `STRIPE_WEBHOOK_SECRET` がローカルと本番で異なります。それぞれ別々に設定してください。

**Q: スマホで決済できない**
→ Stripe Checkout はモバイル対応済みです。Apple Pay / Google Pay も自動で有効になります。

---

*Luna 星幽の占い師 — Built with Stripe + Claude AI*
