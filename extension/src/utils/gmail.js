/**
 * Builds a Gmail compose URL with pre-filled subject and body.
 * Opens in a new Chrome tab.
 */
export function openGmail(subject, body) {
  const params = new URLSearchParams({
    view: 'cm',
    su: subject,
    body: body,
  });
  const url = `https://mail.google.com/mail/?${params.toString()}`;

  if (typeof chrome !== 'undefined' && chrome.tabs) {
    chrome.tabs.create({ url });
  } else {
    window.open(url, '_blank');
  }
}
