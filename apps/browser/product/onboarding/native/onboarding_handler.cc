#include "chrome/browser/ui/webui/onboarding/onboarding_handler.h"

#include "base/functional/bind.h"
#include "chrome/browser/profiles/profile.h"
#include "components/helium_services/pref_names.h"
#include "components/prefs/pref_service.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui.h"

void DuntonOnboardingHandler::RegisterMessages() {
  web_ui()->RegisterMessageCallback(
      "setDuntonOnboardingState",
      base::BindRepeating(&DuntonOnboardingHandler::HandleState,
                          base::Unretained(this)));
}

void DuntonOnboardingHandler::HandleState(const base::ListValue& args) {
  if (args.size() != 1 || !args[0].is_string())
    return;
  const std::string& state = args[0].GetString();
  if (state != "dismissed" && state != "complete")
    return;
  Profile* profile = Profile::FromBrowserContext(
      web_ui()->GetWebContents()->GetBrowserContext());
  profile->GetPrefs()->SetBoolean(prefs::kHeliumDidOnboarding, true);
  web_ui()->GetWebContents()->ClosePage();
}
