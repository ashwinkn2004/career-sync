/**
 * Builds a Gmail compose URL with pre-filled to, subject, and body.
 * Opens in a new Chrome tab.
 * @param {string} subject
 * @param {string} body
 * @param {string} [to] - Optional recipient email address
 */
export function openGmail(subject, body, to = '') {
  const params = new URLSearchParams({
    view: 'cm',
    su: subject,
    body: body,
  });
  if (to && to.trim()) {
    params.set('to', to.trim());
  }
  const url = `https://mail.google.com/mail/?${params.toString()}`;

  if (typeof chrome !== 'undefined' && chrome.tabs) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank');
  }
}
