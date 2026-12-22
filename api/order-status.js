module.exports = async function handler(req, res) {
  const orderId = (req.query && req.query.orderId) ? String(req.query.orderId).trim() : '';
  if (!orderId) {
    return res.status(400).json({ error: 'Missing orderId' });
  }

  const apiKey = process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44';
  const endpoints = [
    'https://raptorpay.vercel.app/api/developer/order-status/' + encodeURIComponent(orderId) + '?quick_api=' + encodeURIComponent(apiKey),
    'https://raptorpay.vercel.app/api/order-status/' + encodeURIComponent(orderId) + '?quick_api=' + encodeURIComponent(apiKey),
    'https://raptorpay.vercel.app/api/v1/order-status/' + encodeURIComponent(orderId) + '?quick_api=' + encodeURIComponent(apiKey),
  ];

  let lastStatus = 500;
  let lastError = 'Failed to verify order';

  for (let i = 0; i < endpoints.length; i++) {
    try {
      const response = await fetch(endpoints[i], {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });

      const raw = await response.text();
      let data = null;
      try {
        data = JSON.parse(raw);
      } catch (e) {
        data = null;
      }

      if (response.ok && data) {
        return res.status(200).json(data);
      }

      lastStatus = response.status;
      if (data) {
        const msg = data.error || data.message || JSON.stringify(data);
        lastError = typeof msg === 'object' ? JSON.stringify(msg) : String(msg);
      } else {
        lastError = 'HTTP ' + response.status;
      }

      if (response.status !== 404) {
        return res.status(response.status).json({ error: lastError });
      }
    } catch (err) {
      lastStatus = 500;
      lastError = 'Connection failed: ' + err.message;
    }
  }

  return res.status(lastStatus).json({ error: lastError });
};
