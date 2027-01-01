export function micErrorMessage(err) {
  const name = err?.name || 'UnknownError';
  const guidance = {
    NotAllowedError: 'Allow microphone access in your browser site settings. On macOS, also check System Settings > Privacy & Security > Microphone for your browser; on Windows, check Settings > Privacy > Microphone.',
    SecurityError: 'Allow microphone access in your browser site settings. On macOS, also check System Settings > Privacy & Security > Microphone for your browser; on Windows, check Settings > Privacy > Microphone.',
    NotFoundError: 'No microphone was found. Connect or enable a microphone, then try again.',
    NotReadableError: 'The microphone could not be read. Close other apps or tabs using it, then try again.',
    OverconstrainedError: 'The microphone does not support the requested audio settings. Check the device and try again.',
    TypeError: 'The microphone request could not be used. Check that the page is open on localhost or HTTPS, then try again.'
  };
  return `${name}: ${guidance[name] || 'Check your microphone connection and browser permissions, then try again.'}`;
}
