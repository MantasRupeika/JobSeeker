const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\+?[\d\s\-().]{7,20}$/;
const MAX_NAME_LENGTH = 100;
const MAX_TEXT_LENGTH = 5000;

function validateTextOrArray(value, field, errors) {
  if (value == null) {
    return;
  }

  if (typeof value !== 'string' && !Array.isArray(value)) {
    errors.push(`${field} turi būti tekstas arba masyvas`);
  } else if (typeof value === 'string' && value.length > MAX_TEXT_LENGTH) {
    errors.push(`${field} negali viršyti ${MAX_TEXT_LENGTH} simbolių`);
  }
}

function validateCvInput({ name, email, phone, experience, education, skills }) {
  const errors = [];

  // name: required, non-empty string, max 100 chars
  if (!name || typeof name !== 'string' || name.trim() === '') {
    errors.push('name yra privalomas');
  } else if (name.trim().length > MAX_NAME_LENGTH) {
    errors.push(`name negali būti ilgesnis nei ${MAX_NAME_LENGTH} simbolių`);
  }

  // email: optional, must be valid format if provided
  if (email != null) {
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      errors.push('email formatas neteisingas');
    }
  }

  // phone: optional, must match phone pattern if provided
  if (phone != null) {
    if (typeof phone !== 'string' || !PHONE_REGEX.test(phone.trim())) {
      errors.push('phone formatas neteisingas (pvz. +370 600 00000)');
    }
  }

  validateTextOrArray(experience, 'experience', errors);
  validateTextOrArray(education, 'education', errors);
  validateTextOrArray(skills, 'skills', errors);

  return errors;
}

module.exports = { validateCvInput };
