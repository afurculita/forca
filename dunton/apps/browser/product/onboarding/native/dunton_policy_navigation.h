#ifndef COMPONENTS_HELIUM_ONBOARDING_NATIVE_DUNTON_POLICY_NAVIGATION_H_
#define COMPONENTS_HELIUM_ONBOARDING_NATIVE_DUNTON_POLICY_NAVIGATION_H_

#include <optional>

#include "base/values.h"
#include "content/public/browser/page_navigator.h"

class GURL;

namespace content {
class BrowserContext;
class WebUI;
}  // namespace content

namespace url {
class Origin;
}  // namespace url

namespace dunton {

bool IsDuntonReservedHostURL(const GURL& url);
bool IsDuntonPublicPolicyURL(const GURL& url);
std::optional<GURL> ResolveDuntonPolicyNavigation(
    const url::Origin& source_origin,
    const GURL& target_url);
std::optional<content::OpenURLParams> BuildDuntonPolicyNavigation(
    const base::ListValue& args,
    const GURL& committed_url,
    bool has_primary_main_frame,
    bool has_transient_user_activation);
bool RewriteDuntonPolicyURL(GURL* url,
                            content::BrowserContext* browser_context);
bool ReverseDuntonPolicyURL(GURL* url,
                            content::BrowserContext* browser_context);
void AddDuntonPolicyNavigationHandler(content::WebUI* web_ui);

}  // namespace dunton

#endif  // COMPONENTS_HELIUM_ONBOARDING_NATIVE_DUNTON_POLICY_NAVIGATION_H_
