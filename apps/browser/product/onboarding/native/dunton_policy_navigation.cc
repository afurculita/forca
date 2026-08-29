#include "components/helium_onboarding/native/dunton_policy_navigation.h"

#include <array>
#include <memory>
#include <optional>
#include <string_view>
#include <utility>

#include "base/functional/bind.h"
#include "base/location.h"
#include "base/memory/weak_ptr.h"
#include "base/task/sequenced_task_runner.h"
#include "content/public/browser/navigation_handle.h"
#include "content/public/browser/navigation_throttle.h"
#include "content/public/browser/navigation_throttle_registry.h"
#include "content/public/browser/page_navigator.h"
#include "content/public/browser/web_contents.h"
#include "url/gurl.h"
#include "url/origin.h"

namespace dunton {
namespace {

struct PolicyRoute {
  std::string_view public_url;
  std::string_view internal_url;
};

constexpr std::array<PolicyRoute, 3> kPolicyRoutes = {{
    {"dunton://policy/privacy", "chrome://dunton-policy/privacy"},
    {"dunton://policy/terms", "chrome://dunton-policy/terms"},
    {"dunton://support", "chrome://support/"},
}};

struct PolicyNavigationEdge {
  std::string_view source_origin;
  std::string_view destination_host;
};

constexpr std::array<PolicyNavigationEdge, 4> kPolicyNavigationEdges = {{
    {"chrome://setup", "policy"},
    {"chrome://dunton-policy", "policy"},
    {"chrome://dunton-policy", "support"},
    {"chrome://support", "policy"},
}};

class DuntonPolicyNavigationThrottle final
    : public content::NavigationThrottle {
 public:
  explicit DuntonPolicyNavigationThrottle(
      content::NavigationThrottleRegistry& registry)
      : content::NavigationThrottle(registry) {}

  ThrottleCheckResult WillStartRequest() override {
    content::NavigationHandle& handle = *navigation_handle();
    const std::optional<url::Origin>& initiator = handle.GetInitiatorOrigin();
    if (ShouldReissueDuntonPolicyNavigation(
            handle.GetURL(), handle.IsRendererInitiated(),
            handle.IsInPrimaryMainFrame(), handle.HasUserGesture(),
            initiator ? &*initiator : nullptr)) {
      content::OpenURLParams params =
          content::OpenURLParams::FromNavigationHandle(&handle);
      params.is_renderer_initiated = false;
      content::WebContents* web_contents = handle.GetWebContents();
      base::SequencedTaskRunner::GetCurrentDefault()->PostTask(
          FROM_HERE,
          base::BindOnce(
              [](base::WeakPtr<content::WebContents> web_contents,
                 const content::OpenURLParams& params) {
                if (web_contents) {
                  web_contents->OpenURL(
                      params, /*navigation_handle_callback=*/{});
                }
              },
              web_contents->GetWeakPtr(), std::move(params)));
    }
    return content::NavigationThrottle::CANCEL_AND_IGNORE;
  }

  const char* GetNameForLogging() override {
    return "DuntonPolicyNavigationThrottle";
  }
};

}  // namespace

bool IsDuntonReservedHostURL(const GURL& url) {
  return url.SchemeIs("dunton") &&
         (url.host() == "policy" || url.host() == "support");
}

bool IsDuntonPublicPolicyURL(const GURL& url) {
  for (const auto& route : kPolicyRoutes) {
    if (url == GURL(route.public_url)) {
      return true;
    }
  }
  return false;
}

bool ShouldReissueDuntonPolicyNavigation(
    const GURL& url,
    bool is_renderer_initiated,
    bool is_in_primary_main_frame,
    bool has_user_gesture,
    const url::Origin* initiator_origin) {
  if (!(is_renderer_initiated && is_in_primary_main_frame &&
        has_user_gesture && initiator_origin &&
        !initiator_origin->opaque() && IsDuntonPublicPolicyURL(url))) {
    return false;
  }
  for (const auto& edge : kPolicyNavigationEdges) {
    if (*initiator_origin == url::Origin::Create(GURL(edge.source_origin)) &&
        url.host() == edge.destination_host) {
      return true;
    }
  }
  return false;
}

bool RewriteDuntonPolicyURL(GURL* url, content::BrowserContext*) {
  for (const auto& route : kPolicyRoutes) {
    if (*url == GURL(route.public_url)) {
      *url = GURL(route.internal_url);
      return true;
    }
  }
  return false;
}

bool ReverseDuntonPolicyURL(GURL* url, content::BrowserContext*) {
  for (const auto& route : kPolicyRoutes) {
    if (*url == GURL(route.internal_url)) {
      *url = GURL(route.public_url);
      return true;
    }
  }
  return false;
}

void AddDuntonPolicyNavigationThrottle(
    content::NavigationThrottleRegistry& registry) {
  content::NavigationHandle& handle = registry.GetNavigationHandle();
  if (!IsDuntonReservedHostURL(handle.GetURL())) {
    return;
  }
  registry.AddThrottle(
      std::make_unique<DuntonPolicyNavigationThrottle>(registry));
}

}  // namespace dunton
