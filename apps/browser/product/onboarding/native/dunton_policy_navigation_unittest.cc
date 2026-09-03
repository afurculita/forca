#include "components/helium_onboarding/native/dunton_policy_navigation.h"

#include <array>
#include <optional>
#include <string>

#include "base/values.h"
#include "content/public/browser/page_navigator.h"
#include "testing/gtest/include/gtest/gtest.h"
#include "ui/base/page_transition_types.h"
#include "ui/base/window_open_disposition.h"
#include "url/gurl.h"
#include "url/origin.h"
#include "url/url_util.h"

namespace dunton {
namespace {

constexpr char kPrivacyUrl[] = "dunton://policy/privacy";

base::ListValue PolicyNavigationArgs(const std::string& target_url) {
  base::ListValue args;
  args.Append(target_url);
  return args;
}

class DuntonPolicyNavigationTest : public testing::Test {
 protected:
  DuntonPolicyNavigationTest() {
    url::AddStandardScheme("chrome", url::SCHEME_WITH_HOST);
  }

 private:
  url::ScopedSchemeRegistryForTests scoped_scheme_registry_;
};

TEST_F(DuntonPolicyNavigationTest, RejectsUntrustedNavigationRequests) {
  base::ListValue no_arguments;
  base::ListValue non_string_arguments;
  non_string_arguments.Append(1);
  base::ListValue multiple_arguments = PolicyNavigationArgs(kPrivacyUrl);
  multiple_arguments.Append(kPrivacyUrl);
  const base::ListValue valid_arguments = PolicyNavigationArgs(kPrivacyUrl);

  for (const base::ListValue* args :
       {&no_arguments, &non_string_arguments, &multiple_arguments}) {
    EXPECT_FALSE(BuildDuntonPolicyNavigation(*args, GURL("chrome://setup"),
                                             true, true));
  }
  EXPECT_FALSE(BuildDuntonPolicyNavigation(valid_arguments,
                                           GURL("chrome://setup"), false,
                                           true));
  EXPECT_FALSE(BuildDuntonPolicyNavigation(valid_arguments,
                                           GURL("chrome://setup"), true,
                                           false));
  EXPECT_FALSE(BuildDuntonPolicyNavigation(valid_arguments,
                                           GURL("https://example.com"), true,
                                           true));
  EXPECT_FALSE(BuildDuntonPolicyNavigation(
      PolicyNavigationArgs("dunton://policy/terms"), GURL("chrome://setup"),
      true, true));
}

TEST_F(DuntonPolicyNavigationTest, BuildsBrowserOwnedNavigationParameters) {
  const base::ListValue args = PolicyNavigationArgs(kPrivacyUrl);
  ASSERT_TRUE(args[0].is_string());
  const std::optional<content::OpenURLParams> params =
      BuildDuntonPolicyNavigation(args, GURL("chrome://setup"), true, true);

  ASSERT_TRUE(params);
  EXPECT_EQ(GURL("chrome://dunton-policy/privacy"), params->url);
  EXPECT_EQ(WindowOpenDisposition::CURRENT_TAB, params->disposition);
  EXPECT_TRUE(ui::PageTransitionCoreTypeIs(params->transition,
                                           ui::PAGE_TRANSITION_LINK));
  EXPECT_FALSE(params->is_renderer_initiated);
}

TEST_F(DuntonPolicyNavigationTest, ResolvesSetupAndEveryRenderedPolicyLink) {
  constexpr std::array<std::array<const char*, 3>, 6> kAllowedEdges = {{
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
  for (const auto& edge : kAllowedEdges) {
    const url::Origin origin = url::Origin::Create(GURL(edge[0]));
    const std::optional<GURL> destination =
        ResolveDuntonPolicyNavigation(origin, GURL(edge[1]));
    ASSERT_TRUE(destination);
    EXPECT_EQ(GURL(edge[2]), *destination);
  }
}

TEST_F(DuntonPolicyNavigationTest,
       RejectsForbiddenAndMalformedNavigationEdges) {
  constexpr std::array<std::array<const char*, 2>, 10> kRejectedEdges = {{
      {"https://example.com", "dunton://policy/privacy"},
      {"chrome://setup", "dunton://policy/terms"},
      {"chrome://setup", "dunton://support"},
      {"chrome://support", "dunton://support"},
      {"chrome://setup", "dunton://policy/unknown"},
      {"chrome://setup", "dunton://policy/privacy?query"},
      {"chrome://setup", "dunton://policy/privacy#fragment"},
      {"chrome://setup", "dunton://policy:8443/privacy"},
      {"chrome://dunton-policy", "dunton://support/anything"},
      {"chrome://dunton-policy", "dunton://support?query"},
  }};
  for (const auto& edge : kRejectedEdges) {
    EXPECT_FALSE(ResolveDuntonPolicyNavigation(
        url::Origin::Create(GURL(edge[0])), GURL(edge[1])));
  }
  EXPECT_FALSE(ResolveDuntonPolicyNavigation(url::Origin(), GURL(kPrivacyUrl)));
}

TEST_F(DuntonPolicyNavigationTest,
       ReservedHostsIncludeEveryMalformedRemainder) {
  constexpr std::array<const char*, 8> kMalformedReservedUrls = {
      "dunton://policy/unknown",
      "dunton://policy/privacy?query", "dunton://policy/privacy#fragment",
      "dunton://policy:8443/privacy",
      "dunton://support/anything", "dunton://support?query",
      "dunton://support#fragment", "dunton://support:8443/"};
  const url::Origin setup = url::Origin::Create(GURL("chrome://setup"));
  for (const char* reserved_url : kMalformedReservedUrls) {
    GURL url(reserved_url);
    EXPECT_TRUE(IsDuntonReservedHostURL(url));
    EXPECT_FALSE(RewriteDuntonPolicyURL(&url, nullptr));
    EXPECT_FALSE(ResolveDuntonPolicyNavigation(setup, url));
  }
  EXPECT_FALSE(IsDuntonReservedHostURL(GURL("dunton://settings/anything")));
  EXPECT_FALSE(IsDuntonReservedHostURL(GURL("https://policy/privacy")));
}

TEST_F(DuntonPolicyNavigationTest, RouteAndResolverFactsAreExact) {
  const url::Origin origin = url::Origin::Create(GURL("chrome://setup"));
  EXPECT_FALSE(ResolveDuntonPolicyNavigation(
      origin, GURL("dunton://policy/privacy?query")));
  EXPECT_FALSE(ResolveDuntonPolicyNavigation(
      origin, GURL("dunton://policy/privacy#fragment")));
}

TEST_F(DuntonPolicyNavigationTest, URLHandlersAreExactAndReversible) {
  constexpr std::array<std::array<const char*, 2>, 3> kRoutes = {{
      {"dunton://policy/privacy", "chrome://dunton-policy/privacy"},
      {"dunton://policy/terms", "chrome://dunton-policy/terms"},
      {"dunton://support", "chrome://support/"},
  }};
  for (const auto& route : kRoutes) {
    GURL url(route[0]);
    EXPECT_TRUE(RewriteDuntonPolicyURL(&url, nullptr));
    EXPECT_EQ(GURL(route[1]), url);
    EXPECT_TRUE(ReverseDuntonPolicyURL(&url, nullptr));
    EXPECT_EQ(GURL(route[0]), url);
  }

  GURL unknown("dunton://policy/unknown");
  EXPECT_FALSE(RewriteDuntonPolicyURL(&unknown, nullptr));
  GURL query("dunton://policy/privacy?query");
  EXPECT_FALSE(RewriteDuntonPolicyURL(&query, nullptr));
  GURL fragment("chrome://dunton-policy/privacy#fragment");
  EXPECT_FALSE(ReverseDuntonPolicyURL(&fragment, nullptr));
}

}  // namespace
}  // namespace dunton
