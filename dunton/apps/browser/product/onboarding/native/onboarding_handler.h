#ifndef CHROME_BROWSER_UI_WEBUI_ONBOARDING_ONBOARDING_HANDLER_H_
#define CHROME_BROWSER_UI_WEBUI_ONBOARDING_ONBOARDING_HANDLER_H_

#include "content/public/browser/web_ui_message_handler.h"

class DuntonOnboardingHandler : public content::WebUIMessageHandler {
 public:
  DuntonOnboardingHandler() = default;
  DuntonOnboardingHandler(const DuntonOnboardingHandler&) = delete;
  DuntonOnboardingHandler& operator=(const DuntonOnboardingHandler&) = delete;
  ~DuntonOnboardingHandler() override = default;

  void RegisterMessages() override;

 private:
  void HandleState(const base::ListValue& args);
};

#endif  // CHROME_BROWSER_UI_WEBUI_ONBOARDING_ONBOARDING_HANDLER_H_
