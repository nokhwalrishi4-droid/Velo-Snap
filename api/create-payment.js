function getDb() {
  const admin = require('firebase-admin');
  if (!admin.apps.length) {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not set');
    let account;
    try { account = JSON.parse(raw); } catch { throw new Error('FIREBASE_SERVICE_ACCOUNT is not valid JSON'); }
    admin.initializeApp({
      credential: admin.credential.cert(account),
      databaseURL: process.env.FIREBASE_DB_URL || 'https://quick-pay-3771c-default-rtdb.firebaseio.com',
    });
  }
  return admin.database();
}

// कीमत सर्वर पर तय होती है, ताकि कोई browser से amount न बदल सके
const PLANS = {
  'VeloSnap Starter Plan': 10,
  'VeloSnap Plus Plan': 50,
  'VeloSnap Pro Plan': 75,
  'VeloSnap Unlimited Plan': 199,
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const title = body.title;
    if (!Object.prototype.hasOwnProperty.call(PLANS, title)) {
      return res.status(400).json({ error: 'Unknown plan' });
    }
    if (!process.env.MERCHANT_UID) throw new Error('MERCHANT_UID is not set');

    const link = getDb().ref('paymentLinks').push();
    await link.set({
      userId: process.env.MERCHANT_UID,
      title,
      amount: PLANS[title],
      status: 'active',
      maxBuyers: 1,
      createdAt: Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      redirectUrl: 'https://' + req.headers.host,
    });

    return res.status(200).json({
      orderId: link.key,
      payment_url: 'https://raptorpay.vercel.app/pay.html?id=' + encodeURIComponent(link.key),
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Could not create payment link: ' + e.message });
  }
};
