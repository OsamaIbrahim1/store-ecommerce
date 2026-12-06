export const apiCode = (error) => error?.apiCode || error?.response?.data?.code;

// Message to show in a toast.
export function friendlyError(error, fallback = 'Something went wrong') {
  const message = error?.response?.data?.message || error?.message || fallback;
  if (apiCode(error) === 'OUT_OF_STOCK') return `${message}. Please adjust your cart and try again.`;
  return message;
}

// 429 from the login endpoint: either the account is locked (ACCOUNT_LOCKED) or the IP is rate limited.
export function parseLockout(error) {
  if (error?.response?.status !== 429) return null;
  const header = error.response.headers?.['retry-after'];
  const seconds = parseInt(header, 10);
  return {
    locked: apiCode(error) === 'ACCOUNT_LOCKED',
    seconds: Number.isFinite(seconds) && seconds > 0 ? seconds : 60,
    message: error.response.data?.message || 'Too many attempts, try again later',
  };
}

export function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
