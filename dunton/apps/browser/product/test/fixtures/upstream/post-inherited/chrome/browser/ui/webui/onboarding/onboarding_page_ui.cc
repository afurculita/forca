// Copyright 2025 The Helium Authors
// You can use, redistribute, and/or modify this source code under
// the terms of the GPL-3.0 license that can be found in the LICENSE file.

#include "chrome/browser/ui/webui/onboarding/onboarding_page_ui.h"

#include "chrome/browser/profiles/profile.h"
#include "chrome/browser/ui/webui/onboarding/onboarding_handler.h"
#include "chrome/browser/ui/webui/settings/brave_import_data_handler.h"
#include "chrome/browser/ui/webui/settings/search_engines_handler.h"
#include "chrome/browser/ui/webui/settings/settings_default_browser_handler.h"
#include "chrome/common/webui_url_constants.h"
#include "components/helium_onboarding/helium_onboarding_localized_strings.h"
#include "components/helium_onboarding/resources/grit/helium_onboarding_generated.h"
#include "components/helium_onboarding/resources/grit/helium_onboarding_generated_map.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui_controller.h"
#include "content/public/browser/web_ui_data_source.h"
#include "ui/webui/webui_util.h"

HeliumOnboardingPage::HeliumOnboardingPage(content::WebUI* web_ui)
    : WebUIController(web_ui) {
  content::BrowserContext* browser_context =
      web_ui->GetWebContents()->GetBrowserContext();
  Profile* profile = Profile::FromBrowserContext(browser_context);
  content::WebUIDataSource* source =
      content::WebUIDataSource::CreateAndAdd(profile, chrome::kHeliumSetupHost);

  webui::SetupWebUIDataSource(source, kHeliumOnboardingGenerated,
                              IDR_HELIUM_ONBOARDING_INDEX_HTML);
  source->AddLocalizedStrings(helium_onboarding::kLocalizedStrings);
  source->UseStringsJs();

  // TODO: remove this call once the following issue/s are resolved:
  // https://github.com/sveltejs/svelte/issues/10826
  // https://github.com/sveltejs/svelte/issues/14438
  source->DisableTrustedTypesCSP();

  web_ui->AddMessageHandler(
      std::make_unique<OnboardingMessageHandler>(browser_context));
  web_ui->AddMessageHandler(
      std::make_unique<settings::SearchEnginesHandler>(profile));
  web_ui->AddMessageHandler(
      std::make_unique<settings::DefaultBrowserHandler>());
  web_ui->AddMessageHandler(
      std::make_unique<settings::BraveImportDataHandler>());
}

HeliumOnboardingPage::~HeliumOnboardingPage() = default;
