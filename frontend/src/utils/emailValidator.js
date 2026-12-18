const LOCAL_PART_REGEX = /^[a-z0-9](?:[a-z0-9._+-]*[a-z0-9])?$/i;
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
const TLD_REGEX = /^[a-z]{2,24}$/i;

const BLOCKED_EMAIL_DOMAINS = new Set([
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
  'test.com',
  'test.org',
  'test.net',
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

const RESERVED_TLDS = new Set(['test', 'invalid', 'localhost', 'example', 'local']);

export function validateEmailForRegistration(rawEmail) {
  if (typeof rawEmail !== 'string' || !rawEmail.trim()) {
    return { valid: false, message: 'Email address is required.' };
  }

  const normalizedEmail = rawEmail.trim().toLowerCase();
  if (normalizedEmail.length > 254) {
    return { valid: false, message: 'Email address is too long.' };
  }

  const atIndex = normalizedEmail.indexOf('@');
  if (atIndex <= 0 || atIndex !== normalizedEmail.lastIndexOf('@')) {
    return { valid: false, message: 'Please enter a valid email ID (for example: name@domain.com).' };
  }

  const localPart = normalizedEmail.slice(0, atIndex);
  const domain = normalizedEmail.slice(atIndex + 1);

  if (localPart.length > 64 || localPart.includes('..') || !LOCAL_PART_REGEX.test(localPart)) {
    return { valid: false, message: 'Please enter a valid email ID (for example: name@domain.com).' };
  }

  if (domain.length < 3 || domain.length > 253 || domain.includes('..') || !domain.includes('.')) {
    return { valid: false, message: 'Please enter a valid email domain (for example: gmail.com).' };
  }

  const labels = domain.split('.');
  if (labels.some((label) => !label || label.length > 63 || !DOMAIN_LABEL_REGEX.test(label))) {
    return { valid: false, message: 'Please enter a valid email domain.' };
  }

  const tld = labels[labels.length - 1];
  if (!TLD_REGEX.test(tld)) {
    return { valid: false, message: 'Email address must end with a valid domain extension (e.g. .com, .org).' };
  }

  if (RESERVED_TLDS.has(tld)) {
    return { valid: false, message: 'Reserved or fake email domains are not allowed.' };
  }

  for (let i = 0; i < labels.length - 1; i += 1) {
    const candidate = labels.slice(i).join('.');
    if (BLOCKED_EMAIL_DOMAINS.has(candidate)) {
      return {
        valid: false,
        message: 'Disposable, temporary, or placeholder email domains are not allowed. Please use a valid email ID.',
      };
    }
  }

  return { valid: true, normalizedEmail };
}
