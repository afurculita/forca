#ifndef CHROME_BROWSER_UI_WEBUI_ONBOARDING_ONBOARDING_PAGE_UI_H_
#define CHROME_BROWSER_UI_WEBUI_ONBOARDING_ONBOARDING_PAGE_UI_H_

#include "chrome/common/webui_url_constants.h"
#include "content/public/browser/web_ui_controller.h"
#include "content/public/browser/webui_config.h"

class DuntonOnboardingPage;
class DuntonPolicyPage;

class HeliumOnboardingPageConfig
    : public content::DefaultWebUIConfig<DuntonOnboardingPage> {
 public:
  HeliumOnboardingPageConfig()
      : DefaultWebUIConfig(content::kChromeUIScheme, chrome::kHeliumSetupHost) {}
};

class DuntonPolicyPageConfig
    : public content::DefaultWebUIConfig<DuntonPolicyPage> {
 public:
  DuntonPolicyPageConfig()
      : DefaultWebUIConfig(content::kChromeUIScheme, chrome::kDuntonPolicyHost) {}
};

class DuntonSupportPageConfig
    : public content::DefaultWebUIConfig<DuntonPolicyPage> {
 public:
  DuntonSupportPageConfig()
      : DefaultWebUIConfig(content::kChromeUIScheme, chrome::kDuntonSupportHost) {}
};

class DuntonOnboardingPage : public content::WebUIController {
 public:
  explicit DuntonOnboardingPage(content::WebUI* web_ui);
  ~DuntonOnboardingPage() override;
};

class DuntonPolicyPage : public content::WebUIController {
 public:
  explicit DuntonPolicyPage(content::WebUI* web_ui);
  ~DuntonPolicyPage() override;
};

#endif  // CHROME_BROWSER_UI_WEBUI_ONBOARDING_ONBOARDING_PAGE_UI_H_
