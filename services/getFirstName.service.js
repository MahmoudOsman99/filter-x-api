// getFirstName.service.js
/**
 * Extracts the first name from a full name string.
 * @param {string} fullName - The full name of the user.
 * @returns {string} - The first name extracted from the full name.
 */


exports.getFirstName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  const names = fullName.trim().split(' ');
  return names.length > 0 ? names[0] : '';
};