let pendingOnboardingState = 'dismissed';

function closeOnboarding() {
  document.dispatchEvent(new CustomEvent('dunton-onboarding-close', {
    detail: { focus: 'browser-host' },
  }));
  chrome.send('setDuntonOnboardingState', [pendingOnboardingState]);
}

document.querySelector('[data-onboarding-action="start-browsing"]')?.addEventListener('click', () => {
  pendingOnboardingState = 'complete';
  localStorage.setItem('dunton.onboarding.state', 'complete');
  closeOnboarding();
});

document.querySelector('[data-onboarding-action="dismiss"]')?.addEventListener('click', () => {
  pendingOnboardingState = 'dismissed';
  localStorage.setItem('dunton.onboarding.state', 'dismissed');
  closeOnboarding();
});

const duntonPolicyUrls = new Set([
  'dunton://policy/privacy',
  'dunton://policy/terms',
  'dunton://support',
]);

document.addEventListener('click', (event) => {
  if (!event.isTrusted || event.button !== 0) return;

  const anchor = event.target.closest('a');
  if (!anchor) return;

  const href = anchor.getAttribute('href');
  if (!duntonPolicyUrls.has(href)) return;

  event.preventDefault();
  chrome.send('navigateDuntonPolicy', [href]);
});
