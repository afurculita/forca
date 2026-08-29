#ifndef COMPONENTS_HELIUM_ONBOARDING_NATIVE_DUNTON_POLICY_NAVIGATION_H_
#define COMPONENTS_HELIUM_ONBOARDING_NATIVE_DUNTON_POLICY_NAVIGATION_H_

class GURL;

namespace content {
class BrowserContext;
class NavigationThrottleRegistry;
}  // namespace content

namespace url {
class Origin;
}  // namespace url

namespace dunton {

bool IsDuntonReservedHostURL(const GURL& url);
bool IsDuntonPublicPolicyURL(const GURL& url);
bool ShouldReissueDuntonPolicyNavigation(
    const GURL& url,
    bool is_renderer_initiated,
    bool is_in_primary_main_frame,
    bool has_user_gesture,
    const url::Origin* initiator_origin);
bool RewriteDuntonPolicyURL(GURL* url,
                            content::BrowserContext* browser_context);
bool ReverseDuntonPolicyURL(GURL* url,
                            content::BrowserContext* browser_context);
void AddDuntonPolicyNavigationThrottle(
    content::NavigationThrottleRegistry& registry);

}  // namespace dunton

#endif  // COMPONENTS_HELIUM_ONBOARDING_NATIVE_DUNTON_POLICY_NAVIGATION_H_
