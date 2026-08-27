#include "chrome/browser/ui/webui/onboarding/onboarding_page_ui.h"

#include "chrome/browser/profiles/profile.h"
#include "chrome/browser/ui/webui/onboarding/onboarding_handler.h"
#include "components/helium_onboarding/helium_onboarding_localized_strings.h"
#include "components/helium_onboarding/resources/grit/helium_onboarding_generated.h"
#include "components/helium_onboarding/resources/grit/helium_onboarding_generated_map.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui_data_source.h"
#include "ui/webui/webui_util.h"

DuntonOnboardingPage::DuntonOnboardingPage(content::WebUI* web_ui)
    : WebUIController(web_ui) {
  Profile* profile = Profile::FromBrowserContext(
      web_ui->GetWebContents()->GetBrowserContext());
  auto* source = content::WebUIDataSource::CreateAndAdd(
      profile, chrome::kHeliumSetupHost);
  webui::SetupWebUIDataSource(source, kHeliumOnboardingGenerated,
                              IDR_HELIUM_ONBOARDING_INDEX_HTML);
  source->AddLocalizedStrings(helium_onboarding::kLocalizedStrings);
  source->UseStringsJs();
  web_ui->AddMessageHandler(std::make_unique<DuntonOnboardingHandler>());
}

DuntonOnboardingPage::~DuntonOnboardingPage() = default;

DuntonPolicyPage::DuntonPolicyPage(content::WebUI* web_ui)
    : WebUIController(web_ui) {
  Profile* profile = Profile::FromBrowserContext(
      web_ui->GetWebContents()->GetBrowserContext());
  const std::string host = web_ui->GetWebContents()->GetVisibleURL().host();
  auto* source = content::WebUIDataSource::CreateAndAdd(profile, host);
  source->AddResourcePath("privacy", IDR_DUNTON_POLICY_PRIVACY_HTML);
  source->AddResourcePath("terms", IDR_DUNTON_POLICY_TERMS_HTML);
  source->AddResourcePath("support", IDR_DUNTON_POLICY_SUPPORT_HTML);
  source->SetDefaultResource(host == chrome::kDuntonSupportHost
                                 ? IDR_DUNTON_POLICY_SUPPORT_HTML
                                 : IDR_DUNTON_POLICY_PRIVACY_HTML);
}

DuntonPolicyPage::~DuntonPolicyPage() = default;
