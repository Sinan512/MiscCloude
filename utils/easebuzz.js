const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const EASEBUZZ_KEY = process.env.EASEBUZZ_KEY || '';
const EASEBUZZ_SALT = process.env.EASEBUZZ_SALT || '';
const EASEBUZZ_ENV = process.env.EASEBUZZ_ENV || 'test';

const BASE_URL = EASEBUZZ_ENV === 'production'
  ? 'https://pay.easebuzz.in'
  : 'https://testpay.easebuzz.in';

/**
 * Generate SHA-512 hash for Easebuzz
 * Hash formula: key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||salt
 */
const generateHash = (params) => {
  const {
    txnid, amount, productinfo, firstname, email,
    udf1 = '', udf2 = '', udf3 = '', udf4 = '', udf5 = '',
  } = params;

  const hashString = [
    EASEBUZZ_KEY,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    udf1, udf2, udf3, udf4, udf5,
    '', '', '', '', '',
    EASEBUZZ_SALT,
  ].join('|');

  return crypto.createHash('sha512').update(hashString).digest('hex');
};

/**
 * Verify response hash from Easebuzz
 * Reverse hash: salt|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key
 */
const verifyResponseHash = (params) => {
  const {
    txnid, amount, productinfo, firstname, email, status,
    udf1 = '', udf2 = '', udf3 = '', udf4 = '', udf5 = '',
    hash,
  } = params;

  const hashString = [
    EASEBUZZ_SALT,
    status,
    '', '', '', '', '',
    udf5, udf4, udf3, udf2, udf1,
    email, firstname, productinfo, amount, txnid,
    EASEBUZZ_KEY,
  ].join('|');

  const computed = crypto.createHash('sha512').update(hashString).digest('hex');
  return computed === hash;
};

/**
 * Initiate payment - returns form data for redirect
 */
const initiatePayment = async ({ studentName, studentEmail, studentPhone, amount, productInfo, purpose, referenceId }) => {
  const txnid = `MISC${Date.now()}${uuidv4().substring(0, 8).toUpperCase()}`;
  const amountFormatted = Number(amount).toFixed(2);

  const params = {
    key: EASEBUZZ_KEY,
    txnid,
    amount: amountFormatted,
    productinfo: productInfo,
    firstname: studentName,
    email: studentEmail || 'student@misc.markaz.in',
    phone: studentPhone || '9999999999',
    udf1: purpose,       // exam / event / revaluation
    udf2: referenceId,   // Registration ID
    udf3: '',
    udf4: '',
    udf5: '',
    surl: `${process.env.APP_URL}/payment/success`,
    furl: `${process.env.APP_URL}/payment/failure`,
  };

  params.hash = generateHash(params);

  return {
    paymentUrl: `${BASE_URL}/payment/initiateLink`,
    params,
    txnid,
  };
};

module.exports = { initiatePayment, verifyResponseHash, generateHash, BASE_URL };
