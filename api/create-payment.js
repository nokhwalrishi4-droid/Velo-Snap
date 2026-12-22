```javascript
const https = require('https');

function postJson(urlStr, payloadObj, redirectCount = 0) {
  return new Promise((resolve, reject) => {
    if (redirectCount > 3) {
      return reject(new Error('Too many redirects'));
    }
    const url = new URL(urlStr);
    const payload = JSON.stringify(payloadObj);

    const options = {
      hostname: url.hostname,
      port: url.port || 443,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'VeloSnap/1.0',
        'Content-Length': Buffer.byteLength(payload),
      },
    };

    const req = https.request(options, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        const nextUrl = new URL(res.headers.location, urlStr).toString();
        res.resume();
        return resolve(postJson(nextUrl, payloadObj, redirectCount + 1));
      }

      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => resolve({ statusCode: res.statusCode || 200, raw, headers: res.headers }));
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {}

  try {
    const result = await postJson('https://raptorpay.vercel.app/api/developer/create-order', {
      quick_api: process.env.RAPTOR_API_KEY || 'qp_live_0022f706179d140698be627bac659b1f24fedb44',
      amount: Number(body.amount) || 10,
      title: body.title || 'VeloSnap Subscription',
    });

    let data;
    try {
      data = JSON.parse(result.raw);
    } catch (e) {
      return res.status(502).json({
        error: `RaptorPay HTTP ${result.statusCode}: ${result.raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120)}`,
      });
    }

    const paymentUrl =
      data.payment_url ||
      data.paymentUrl ||
      data.url ||
      (data.data && (data.data.payment_url || data.data.url));

    return res.status(result.statusCode).json({
      ...data,
      payment_url: paymentUrl || data.payment_url,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Connection failed: ' + err.message });
  }
};
```
