module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {}

  const payload = {
    quick_api: process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44',
    amount: Number(body.amount) || 10,
    title: body.title || 'VeloSnap Subscription',
  };

  // Try common RaptorPay endpoints in order
  const endpoints = [
    'https://raptorpay.vercel.app/api/developer/create-order',
    'https://raptorpay.vercel.app/api/create-order',
    'https://raptorpay.vercel.app/api/v1/create-order',
  ];

  let lastStatus = 500;
  let lastError = 'Unknown error from RaptorPay';

  for (let i = 0; i < endpoints.length; i++) {
    const url = endpoints[i];
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const raw = await response.text();
      let data = null;
      try {
        data = JSON.parse(raw);
      } catch (e) {
        data = null;
      }

      if (response.ok && data) {
        const paymentUrl =
          data.payment_url ||
          data.paymentUrl ||
          data.url ||
          (data.data && (data.data.payment_url || data.data.url));

        if (paymentUrl) {
          return res.status(200).json({
            ...data,
            payment_url: paymentUrl,
          });
        }
        return res.status(response.status).json(data);
      }

      lastStatus = response.status;
      if (data) {
        const msg = data.error || data.message || data.details || JSON.stringify(data);
        lastError = typeof msg === 'object' ? JSON.stringify(msg) : String(msg);
      } else {
        lastError = 'HTTP ' + response.status + ': ' + raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      }

      // If endpoint is not 404, stop trying other paths and return this real error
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
