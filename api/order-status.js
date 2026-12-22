```javascript
module.exports = async function handler(req, res) {
  const { orderId } = req.query;
  if (!orderId) {
    return res.status(400).json({ error: 'Missing orderId' });
  }

  try {
    const apiKey = process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44';
    const response = await fetch(
      `https://raptorpay.vercel.app/api/developer/order-status/${encodeURIComponent(orderId)}?quick_api=${encodeURIComponent(apiKey)}`
    );
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to verify order', details: err.message });
  }
};
```
