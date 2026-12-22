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

// VeloSnap का orderId असल में payment link की id है
module.exports = async (req, res) => {
  const id = String(req.query.orderId || '');
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return res.status(400).json({ error: 'Bad orderId' });
  try {
    const snap = await getDb().ref('orders').orderByChild('linkId').equalTo(id).once('value');
    const list = Object.values(snap.val() || {});
    const paid = list.some((o) => o.status === 'success');
    return res.status(200).json({ status: paid ? 'success' : 'pending' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Could not check status: ' + e.message });
  }
};
