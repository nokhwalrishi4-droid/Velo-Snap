module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
  } catch (e) {}

  const amount = Number(body.amount) || 199;
  const title = body.title || 'VeloSnap Subscription';
  const orderId = 'RP_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const paymentUrl =
    'https://raptorpay.vercel.app/pay?orderId=' +
    encodeURIComponent(orderId) +
    '&amount=' +
    encodeURIComponent(amount) +
    '&title=' +
    encodeURIComponent(title);

  return res.status(200).json({
    success: true,
    orderId: orderId,
    amount: amount,
    title: title,
    payment_url: paymentUrl,
    status: 'pending',
  });
};
