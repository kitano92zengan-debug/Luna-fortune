/**
 * Luna 占い師 — Stripe決済サーバー
 * Node.js / Express
 *
 * 必要なパッケージ:
 *   npm install express stripe dotenv cors
 */

require("dotenv").config();
const express = require("express");
const Stripe = require("stripe");
const cors = require("cors");
const path = require("path");

const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ── Webhook は raw body が必要なので先に登録 ──────────────────
app.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      console.error("Webhook signature verification failed:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      console.log("✅ 決済完了:", session.id, "| 顧客:", session.customer_email);
      // 必要に応じてDBへの保存・メール送信などを追加
    }

    res.json({ received: true });
  }
);

// ── 通常ミドルウェア ─────────────────────────────────────────
app.use(express.json());
app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.static(path.join(__dirname, "public")));

// ── Stripe Checkout セッション作成 ──────────────────────────
app.post("/create-checkout-session", async (req, res) => {
  const { name, birthday, category, question } = req.body;

  // メタデータとして占い情報を保持（Webhook で参照可能）
  const metadata = {
    userName: name || "ゲスト",
    birthday: birthday || "",
    category: category || "総合運",
    question: (question || "").slice(0, 500), // Stripe metadata は500文字まで
  };

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "jpy",
            product_data: {
              name: "🔮 Luna 本格タロット鑑定（3枚引き）",
              description:
                "大アルカナ3枚展開＋星座・数秘術・月相を組み合わせた1000字超の個人鑑定文。領収書自動発行。",
              images: [
                // 任意: あなたのサービスの画像URLを設定
                // "https://your-domain.com/luna-og.png"
              ],
            },
            unit_amount: 1500, // 1500円（JPY は小数なし）
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      metadata,          // セッションレベルのメタデータ
      customer_creation: "always",      // 顧客レコードを必ず作成
      invoice_creation: {
        enabled: true,                  // 領収書（Invoice）を自動発行
        invoice_data: {
          description: "Luna 星幽の占い師 — 本格タロット鑑定",
          metadata,
          rendering_options: {
            amount_tax_display: "exclude_not_applicable",
          },
        },
      },
      // 決済完了 → success_url（session_id をクエリで渡す）
      success_url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${process.env.FRONTEND_URL || "http://localhost:3000"}/`,
      locale: "ja",
      // メールアドレス収集（領収書送付に使用）
      billing_address_collection: "auto",
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("Checkout session creation error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ── 決済確認（success ページから呼ぶ）──────────────────────
app.get("/verify-session/:sessionId", async (req, res) => {
  try {
    const session = await stripe.checkout.sessions.retrieve(
      req.params.sessionId
    );

    if (session.payment_status !== "paid") {
      return res.status(402).json({ error: "未決済のセッションです" });
    }

    // 決済済みなら占い情報を返す（フロントはこれを受けて鑑定を開始）
    res.json({
      paid: true,
      metadata: session.metadata,
      customerEmail: session.customer_details?.email || "",
      receiptUrl: null, // Invoice は Webhook 側で取得が確実
    });
  } catch (err) {
    console.error("Session verify error:", err);
    res.status(500).json({ error: err.message });
  }
});

// ── SPA フォールバック ────────────────────────────────────────
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌙 Luna サーバー起動: http://localhost:${PORT}`);
});
