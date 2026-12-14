#include "components/helium_onboarding/native/dunton_policy_navigation.h"

#include <array>
#include <memory>
#include <optional>
#include <string_view>

#include "base/functional/bind.h"
#include "content/public/browser/page_navigator.h"
#include "content/public/browser/render_frame_host.h"
#include "content/public/browser/web_contents.h"
#include "content/public/browser/web_ui.h"
#include "content/public/browser/web_ui_message_handler.h"
#include "ui/base/page_transition_types.h"
#include "ui/base/window_open_disposition.h"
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
  std::string_view target_url;
  std::string_view internal_url;
};

constexpr std::array<PolicyNavigationEdge, 6> kPolicyNavigationEdges = {{
    {"chrome://setup", "dunton://policy/privacy",
     "chrome://dunton-policy/privacy"},
    {"chrome://dunton-policy", "dunton://policy/privacy",
     "chrome://dunton-policy/privacy"},
    {"chrome://dunton-policy", "dunton://policy/terms",
     "chrome://dunton-policy/terms"},
    {"chrome://dunton-policy", "dunton://support", "chrome://support/"},
    {"chrome://support", "dunton://policy/privacy",
     "chrome://dunton-policy/privacy"},
    {"chrome://support", "dunton://policy/terms",
     "chrome://dunton-policy/terms"},
}};

class DuntonPolicyNavigationHandler final
    : public content::WebUIMessageHandler {
 public:
  void RegisterMessages() override {
    web_ui()->RegisterMessageCallback(
        "navigateDuntonPolicy",
        base::BindRepeating(
            &DuntonPolicyNavigationHandler::HandleNavigateDuntonPolicy,
            base::Unretained(this)));
  }

 private:
  void HandleNavigateDuntonPolicy(const base::ListValue& args) {
    content::WebContents* web_contents = web_ui()->GetWebContents();
    content::RenderFrameHost* main_frame =
        web_contents ? web_contents->GetPrimaryMainFrame() : nullptr;
    const std::optional<content::OpenURLParams> params =
        BuildDuntonPolicyNavigation(
            args, main_frame ? main_frame->GetLastCommittedURL() : GURL(),
            main_frame != nullptr,
            main_frame && main_frame->HasTransientUserActivation());
    if (!params) {
      return;
    }
    web_contents->OpenURL(*params, /*navigation_handle_callback=*/{});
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

std::optional<GURL> ResolveDuntonPolicyNavigation(
    const url::Origin& source_origin,
    const GURL& target_url) {
  for (const auto& edge : kPolicyNavigationEdges) {
    if (source_origin == url::Origin::Create(GURL(edge.source_origin)) &&
        target_url == GURL(edge.target_url)) {
      return GURL(edge.internal_url);
    }
  }
  return std::nullopt;
}

std::optional<content::OpenURLParams> BuildDuntonPolicyNavigation(
    const base::ListValue& args,
    const GURL& committed_url,
    bool has_primary_main_frame,
    bool has_transient_user_activation) {
  if (args.size() != 1 || !args[0].is_string() || !has_primary_main_frame ||
      !has_transient_user_activation) {
    return std::nullopt;
  }

  const std::optional<GURL> destination = ResolveDuntonPolicyNavigation(
      url::Origin::Create(committed_url), GURL(args[0].GetString()));
  if (!destination) {
    return std::nullopt;
  }

  return content::OpenURLParams(
      *destination, content::Referrer(), WindowOpenDisposition::CURRENT_TAB,
      ui::PAGE_TRANSITION_LINK, /*is_renderer_initiated=*/false);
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

void AddDuntonPolicyNavigationHandler(content::WebUI* web_ui) {
  web_ui->AddMessageHandler(
      std::make_unique<DuntonPolicyNavigationHandler>());
}

}  // namespace dunton
