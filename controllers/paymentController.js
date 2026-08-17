const Payment = require('../models/Payment');
const ExamRegistration = require('../models/ExamRegistration');
const EventRegistration = require('../models/EventRegistration');
const Revaluation = require('../models/Revaluation');
const Student = require('../models/Student');
const { verifyResponseHash } = require('../utils/easebuzz');
const { generateReceipt } = require('../utils/pdfGenerator');

exports.initiate = async (req, res) => {
  // This is handled inline in student/exam/event registration via AJAX
  res.json({ message: 'Use the registration endpoints to initiate payment' });
};

exports.success = async (req, res) => {
  try {
    const params = req.body;
    const { txnid, status, amount, productinfo, firstname, email, udf1, udf2, hash } = params;

    // Verify hash
    const isValid = verifyResponseHash(params);
    if (!isValid) {
      console.error('Payment hash mismatch for txnid:', txnid);
      return res.redirect('/payment/failure?reason=hash_mismatch');
    }

    if (status !== 'success') {
      return res.redirect(`/payment/failure?txnid=${txnid}`);
    }

    // Find and update payment record
    const payment = await Payment.findOneAndUpdate(
      { txnId: txnid },
      {
        status: 'success',
        paidAt: new Date(),
        easebuzzResponse: params,
        receiptNumber: `RCPT${Date.now()}`,
      },
      { new: true }
    );

    if (!payment) {
      console.error('Payment record not found for txnid:', txnid);
      return res.redirect('/student/payments');
    }

    // Update corresponding registration
    const purpose = udf1; // exam / event / revaluation
    const referenceId = udf2;

    if (purpose === 'exam') {
      await ExamRegistration.findByIdAndUpdate(referenceId, {
        paymentStatus: 'paid',
        paymentId: txnid,
        amountPaid: Number(amount),
        paidAt: new Date(),
      });
    } else if (purpose === 'event') {
      await EventRegistration.findByIdAndUpdate(referenceId, {
        paymentStatus: 'paid',
        paymentId: txnid,
        amountPaid: Number(amount),
        paidAt: new Date(),
        receiptNumber: payment.receiptNumber,
      });
    } else if (purpose === 'revaluation') {
      await Revaluation.findByIdAndUpdate(referenceId, {
        paymentStatus: 'paid',
        paymentId: txnid,
        amountPaid: Number(amount),
      });
    }

    // Redirect to success page
    res.render('payment/success', {
      title: 'Payment Successful | MISC',
      layout: 'main',
      txnid,
      amount,
      purpose,
      receiptNumber: payment.receiptNumber,
      paymentId: payment._id,
    });
  } catch (err) {
    console.error('Payment success handler error:', err);
    res.redirect('/student/dashboard');
  }
};

exports.failure = async (req, res) => {
  try {
    const { txnid } = req.body || req.query;
    if (txnid) {
      await Payment.findOneAndUpdate({ txnId: txnid }, { status: 'failure', easebuzzResponse: req.body });
    }
    res.render('payment/failure', {
      title: 'Payment Failed | MISC',
      layout: 'main',
      txnid,
    });
  } catch (err) {
    console.error(err);
    res.redirect('/student/dashboard');
  }
};

exports.receipt = async (req, res) => {
  try {
    const student = await Student.findById(req.session.student?.id);
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) return res.redirect('/student/payments');

    const pdfBuffer = await generateReceipt({
      student,
      payment: {
        txnId: payment.txnId,
        amountPaid: payment.amount,
        paidAt: payment.paidAt,
        receiptNumber: payment.receiptNumber,
        paymentId: payment.txnId,
      },
      purpose: payment.purpose,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="receipt-${payment.txnId}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    console.error(err);
    res.redirect('/student/payments');
  }
};
