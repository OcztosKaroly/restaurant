const express = require('express');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

function createBillingRouter({ mongoose, Reservation, Payment, Invoice }) {
  const router = express.Router();

  async function getOwnedReservation(userId, reservationId) {
    if (!mongoose.Types.ObjectId.isValid(reservationId)) {
      return { error: { status: 400, body: { error: 'Érvénytelen foglalás azonosító.' } } };
    }

    const reservation = await Reservation.findById(reservationId).lean();
    if (!reservation) {
      return { error: { status: 404, body: { error: 'A foglalás nem található.' } } };
    }

    if (!reservation.userId || String(reservation.userId) !== String(userId)) {
      return { error: { status: 403, body: { error: 'Nincs jogosultság ehhez a foglaláshoz.' } } };
    }

    return { reservation };
  }

  router.get('/reservations/:reservationId/payments', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const ownership = await getOwnedReservation(req.auth.userId, reservationId);
      if (ownership.error) {
        return res.status(ownership.error.status).json(ownership.error.body);
      }

      const items = await Payment.find({ reservationId }).sort({ createdAt: -1 }).lean();
      return res.json({ items });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a fizetéseket.', details: err.message });
    }
  });

  router.post('/reservations/:reservationId/payments', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const ownership = await getOwnedReservation(req.auth.userId, reservationId);
      if (ownership.error) {
        return res.status(ownership.error.status).json(ownership.error.body);
      }

      const amount = Number(req.body?.amount);
      const currency = typeof req.body?.currency === 'string' && req.body.currency.trim()
        ? req.body.currency.trim().toUpperCase()
        : 'HUF';
      const type = req.body?.type;
      const invoiceId = typeof req.body?.invoiceId === 'string' ? req.body.invoiceId : null;

      if (!Number.isFinite(amount) || amount < 0) {
        return res.status(400).json({ error: 'Az amount mező legyen 0 vagy pozitív szám.' });
      }

      if (type !== 'reservation_fee' && type !== 'invoice') {
        return res.status(400).json({ error: 'A type mező értéke reservation_fee vagy invoice lehet.' });
      }

      let resolvedInvoiceId = null;
      if (type === 'invoice') {
        if (!invoiceId || !mongoose.Types.ObjectId.isValid(invoiceId)) {
          return res.status(400).json({ error: 'Invoice típusnál érvényes invoiceId szükséges.' });
        }

        const invoice = await Invoice.findById(invoiceId).lean();
        if (!invoice || String(invoice.reservationId) !== String(reservationId)) {
          return res.status(404).json({ error: 'A számla nem található ehhez a foglaláshoz.' });
        }

        resolvedInvoiceId = invoice._id;
      }

      const created = await Payment.create({
        reservationId,
        userId: ownership.reservation.userId,
        invoiceId: resolvedInvoiceId,
        amount,
        currency,
        type,
        status: 'pending',
      });

      return res.status(201).json(created);
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült létrehozni a fizetést.', details: err.message });
    }
  });

  router.post('/payments/:paymentId/mark-paid', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const { paymentId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(paymentId)) {
        return res.status(400).json({ error: 'Érvénytelen fizetés azonosító.' });
      }

      const payment = await Payment.findById(paymentId);
      if (!payment) {
        return res.status(404).json({ error: 'A fizetés nem található.' });
      }

      const ownership = await getOwnedReservation(req.auth.userId, String(payment.reservationId));
      if (ownership.error) {
        return res.status(ownership.error.status).json(ownership.error.body);
      }

      payment.status = 'paid';
      payment.paidAt = new Date();
      await payment.save();

      if (payment.type === 'invoice' && payment.invoiceId) {
        await Invoice.updateOne({ _id: payment.invoiceId }, { $set: { status: 'paid' } });
      }

      return res.json(payment);
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült fizetetté jelölni.', details: err.message });
    }
  });

  router.get('/reservations/:reservationId/invoice', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const ownership = await getOwnedReservation(req.auth.userId, reservationId);
      if (ownership.error) {
        return res.status(ownership.error.status).json(ownership.error.body);
      }

      const invoice = await Invoice.findOne({ reservationId }).sort({ createdAt: -1 }).lean();
      return res.json({ invoice: invoice || null });
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült betölteni a számlát.', details: err.message });
    }
  });

  router.post('/reservations/:reservationId/invoice', requireAuth, requireRole('user'), async (req, res) => {
    try {
      const { reservationId } = req.params;
      const ownership = await getOwnedReservation(req.auth.userId, reservationId);
      if (ownership.error) {
        return res.status(ownership.error.status).json(ownership.error.body);
      }

      const itemsRaw = Array.isArray(req.body?.items) ? req.body.items : [];
      if (itemsRaw.length === 0) {
        return res.status(400).json({ error: 'A számla létrehozásához legalább egy tétel szükséges.' });
      }

      const items = [];
      for (const item of itemsRaw) {
        const name = typeof item?.name === 'string' ? item.name.trim() : '';
        const price = Number(item?.price);
        const quantity = Number(item?.quantity);

        if (!name || !Number.isFinite(price) || price < 0 || !Number.isInteger(quantity) || quantity < 1) {
          return res.status(400).json({ error: 'Érvénytelen számlatétel. (name, price, quantity)' });
        }

        items.push({ name, price, quantity });
      }

      const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const created = await Invoice.create({
        reservationId,
        restaurantId: ownership.reservation.restaurantId,
        items,
        totalAmount,
        status: 'unpaid',
      });

      return res.status(201).json(created);
    } catch (err) {
      return res.status(500).json({ error: 'Nem sikerült létrehozni a számlát.', details: err.message });
    }
  });

  return router;
}

module.exports = {
  createBillingRouter,
};
