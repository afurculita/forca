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
