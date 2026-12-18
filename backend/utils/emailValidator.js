const dns = require('dns').promises;

const LOCAL_PART_REGEX = /^[a-z0-9](?:[a-z0-9._+-]*[a-z0-9])?$/i;
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
const TLD_REGEX = /^[a-z]{2,24}$/i;

const DISPOSABLE_OR_FAKE_DOMAINS = new Set([
  'mailinator.com',
  'tempmail.com',
  'temp-mail.org',
  'guerrillamail.com',
  'guerrillamail.org',
  'guerrillamail.net',
  '10minutemail.com',
  '10minutemail.net',
  'yopmail.com',
  'yopmail.fr',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'fakeinbox.com',
  'getnada.com',
  'nada.email',
  'dispostable.com',
  'maildrop.cc',
  'sharklasers.com',
  'grr.la',
  'burnermail.io',
  'mohmal.com',
  'emailondeck.com',
  'mintemail.com',
  'mytemp.email',
  'tempail.com',
  'tempmailo.com',
  'mailnesia.com',
  'spam4.me',
  'incognitomail.org',
  'fakemailgenerator.com',
  'mailcatch.com',
  'example.com',
  'example.org',
  'example.net',
  'invalid.com',
  'localhost.com',
  'fake.com',
  'dummy.com',
  'asdf.com',
  'qwerty.com',
  'none.com',
  'noemail.com',
  'email.com',
]);

const TEST_ONLY_DOMAINS = new Set(['test.com', 'test.org', 'test.net']);
const RESERVED_TLDS = new Set(['test', 'invalid', 'localhost', 'example', 'local']);

/**
 * Validate strict RFC-style email syntax (no spaces, no consecutive dots, valid domain & TLD).
 */
function isValidEmailFormat(rawEmail) {
  if (typeof rawEmail !== 'string') return false;
  const email = rawEmail.trim().toLowerCase();
  if (!email || email.length > 254) return false;

  const atIndex = email.indexOf('@');
  if (atIndex <= 0 || atIndex !== email.lastIndexOf('@')) return false;

  const localPart = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);

  if (localPart.length > 64 || localPart.includes('..') || !LOCAL_PART_REGEX.test(localPart)) {
    return false;
  }

  if (domain.length < 3 || domain.length > 253 || domain.includes('..') || !domain.includes('.')) {
    return false;
  }

  const labels = domain.split('.');
  if (labels.some((label) => !label || label.length > 63 || !DOMAIN_LABEL_REGEX.test(label))) {
    return false;
  }

  const tld = labels[labels.length - 1];
  if (!TLD_REGEX.test(tld)) {
    return false;
  }

  return true;
}

function isBlockedDomain(domain) {
  const isTestEnv = process.env.NODE_ENV === 'test';
  const labels = domain.split('.');
  const tld = labels[labels.length - 1];

  if (!isTestEnv && RESERVED_TLDS.has(tld)) {
    return true;
  }

  for (let i = 0; i < labels.length - 1; i += 1) {
    const candidate = labels.slice(i).join('.');
    if (DISPOSABLE_OR_FAKE_DOMAINS.has(candidate)) {
      return true;
    }
    if (!isTestEnv && TEST_ONLY_DOMAINS.has(candidate)) {
      return true;
    }
  }
  return false;
}

function resolveMxWithTimeout(domain, timeoutMs = 3500) {
  return Promise.race([
    dns.resolveMx(domain),
    new Promise((_, reject) => {
      const err = new Error('DNS MX lookup timed out');
      err.code = 'ETIMEOUT';
      setTimeout(() => reject(err), timeoutMs);
    }),
  ]);
}

async function hasValidMxRecords(domain) {
  try {
    const records = await resolveMxWithTimeout(domain);
    const activeRecords = (records || []).filter(
      (rec) => rec && typeof rec.exchange === 'string' && rec.exchange.trim() !== '' && rec.exchange.trim() !== '.'
    );
    if (activeRecords.length === 0) {
      return {
        valid: false,
        message: 'Email domain cannot receive emails. Please enter a valid email address.',
      };
    }
    return { valid: true };
  } catch (err) {
    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'ENOTIMP') {
      return {
        valid: false,
        message: 'Email domain does not exist or cannot receive emails. Please enter a valid email address.',
      };
    }
    // Transient DNS/offline errors shouldn't block local offline testing
    return { valid: true, skippedMx: true };
  }
}

/**
 * Full registration email validation: strict format, disposable/fake domain check, and MX lookup.
 */
async function validateRegistrationEmail(rawEmail, { checkMx = true } = {}) {
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
    return { valid: false, message: 'Email address is required.' };
  }

  const normalizedEmail = rawEmail.trim().toLowerCase();

  if (!isValidEmailFormat(normalizedEmail)) {
    return {
      valid: false,
      message: 'Please enter a valid email ID (for example: name@domain.com).',
    };
  }

  const domain = normalizedEmail.split('@')[1];
  if (isBlockedDomain(domain)) {
    return {
      valid: false,
      message: 'Disposable, temporary, or placeholder email domains are not allowed. Please use a valid personal or work email.',
    };
  }

  if (checkMx && process.env.NODE_ENV !== 'test') {
    const mxResult = await hasValidMxRecords(domain);
    if (!mxResult.valid) {
      return { valid: false, message: mxResult.message };
    }
  }

  return { valid: true, normalizedEmail };
}

module.exports = {
  isValidEmailFormat,
  isBlockedDomain,
  hasValidMxRecords,
  validateRegistrationEmail,
};
