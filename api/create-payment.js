const https = require('https');

module.exports = function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {}

  const payload = JSON.stringify({
    quick_api: process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44',
    amount: Number(body.amount) || 10,
    title: body.title || 'VeloSnap Subscription',
  });

  const options = {
    hostname: 'raptorpay.vercel.app',
    path: '/api/developer/create-order',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(payload),
    },
  };

  const apiReq = https.request(options, (apiRes) => {
    let raw = '';
    apiRes.on('data', (chunk) => (raw += chunk));
    apiRes.on('end', () => {
      try {
        const data = JSON.parse(raw);
        const paymentUrl = data.payment_url || data.paymentUrl || data.url || (data.data && data.data.payment_url);
        res.status(apiRes.statusCode || 200).json({ ...data, payment_url: paymentUrl || data.payment_url });
      } catch (e) {
        res.status(502).json({ error: 'Invalid response from RaptorPay', details: raw.slice(0, 150) });
      }
    });
  });

  apiReq.on('error', (err) => {
    res.status(500).json({ error: 'Connection failed', details: err.message });
  });

  apiReq.write(payload);
  apiReq.end();
};
