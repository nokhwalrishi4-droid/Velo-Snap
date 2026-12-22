```javascript
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {}

  try {
    const response = await fetch('https://raptorpay.vercel.app/api/developer/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        quick_api: process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44',
        amount: Number(body.amount) || 10,
        title: body.title || 'VeloSnap Subscription',
      }),
    });

    const raw = await response.text();
    let data = null;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      const cleanText = raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      return res.status(502).json({
        error: 'RaptorPay HTTP ' + response.status + ': ' + cleanText,
      });
    }

    const paymentUrl =
      data.payment_url ||
      data.paymentUrl ||
      data.url ||
      (data.data && (data.data.payment_url || data.data.url));

    return res.status(response.status).json({
      ...data,
      payment_url: paymentUrl || data.payment_url,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Connection failed: ' + err.message });
  }
};
```
