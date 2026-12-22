```javascript
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { amount, title } = body;

    const response = await fetch('https://raptorpay.vercel.app/api/developer/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        quick_api: process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44',
        amount: Number(amount),
        title: title || 'VeloSnap Subscription',
      }),
    });

    const rawText = await response.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      return res.status(502).json({
        error: `RaptorPay returned non-JSON (${response.status})`,
        details: rawText.slice(0, 150),
      });
    }

    const paymentUrl = data.payment_url || data.paymentUrl || data.url || (data.data && data.data.payment_url);
    return res.status(response.status).json({
      ...data,
      payment_url: paymentUrl || data.payment_url,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to connect to RaptorPay', details: err.message });
  }
};
```
