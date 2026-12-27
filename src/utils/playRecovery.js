// Recovery links route to actionable account sections, not the old settings dead end.
// Energy is checked first: the server's out-of-turns message also mentions "upgrade".
export function getPlayRecovery(error = '') {
  if (/insufficient.?(?:energy|turn)|(?:energy|turns?).*(?:exhausted|depleted)|out of.*turn/i.test(error)) return { section: 'store', label: 'Get More Turns' };
  if (/subscription|supporter|upgrade|premium.*required/i.test(error)) return { section: 'subscriptions', label: 'Choose / Renew Plan' };
  if (/api.?key|byok/i.test(error)) return { section: 'byok', label: 'Manage BYOK Keys' };
  if (/unauthori[sz]ed|sign.?in|session.*expired|auth.*required/i.test(error)) return { section: 'subscriptions', label: 'Sign In / Choose a Plan' };
  return null;
}

/** What the player reads. Being out of turns is not a fault, and the server offers an ad even where none can be shown. */
export function playErrorText(error = '', adsOffered = false) {
  if (/^out of turns/i.test(error)) return { title: 'You are out of turns', text: `${adsOffered ? 'Watch an ad or get' : 'Get'} more turns, then try again.` };
  return { title: 'An Error Obstructed the Saga:', text: adsOffered ? error : error.replace(/ watch an ad, or top up\./i, ' or top up.') };
}
