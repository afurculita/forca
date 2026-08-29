#include "components/helium_onboarding/native/dunton_policy_navigation.h"

#include <array>

#include "testing/gtest/include/gtest/gtest.h"
#include "url/gurl.h"
#include "url/origin.h"

namespace dunton {
namespace {

constexpr char kPrivacyUrl[] = "dunton://policy/privacy";

TEST(DuntonPolicyNavigationTest, UnownedOriginAndGestureRejected) {
  const url::Origin origin = url::Origin::Create(GURL("https://example.com"));
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL(kPrivacyUrl), true, true, true, &origin));
}

TEST(DuntonPolicyNavigationTest, OwnedOriginsRequireGesture) {
  const url::Origin origin = url::Origin::Create(GURL("chrome://setup"));
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL(kPrivacyUrl), true, true, false, &origin));
}

TEST(DuntonPolicyNavigationTest, MissingAndOpaqueInitiatorsRejected) {
  const url::Origin opaque_origin;
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL(kPrivacyUrl), true, true, true, nullptr));
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL(kPrivacyUrl), true, true, true, &opaque_origin));
}

TEST(DuntonPolicyNavigationTest, AllowedNavigationEdgesAccepted) {
  constexpr std::array<std::array<const char*, 2>, 4> kAllowedEdges = {{
      {"chrome://setup", "dunton://policy/privacy"},
      {"chrome://dunton-policy", "dunton://policy/terms"},
      {"chrome://dunton-policy", "dunton://support"},
      {"chrome://support", "dunton://policy/privacy"},
  }};
  for (const auto& edge : kAllowedEdges) {
    const url::Origin origin = url::Origin::Create(GURL(edge[0]));
    EXPECT_TRUE(ShouldReissueDuntonPolicyNavigation(
        GURL(edge[1]), true, true, true, &origin));
  }
}

TEST(DuntonPolicyNavigationTest, ForbiddenNavigationEdgesRejected) {
  constexpr std::array<std::array<const char*, 2>, 2> kForbiddenEdges = {{
      {"chrome://setup", "dunton://support"},
      {"chrome://support", "dunton://support"},
  }};
  for (const auto& edge : kForbiddenEdges) {
    const url::Origin origin = url::Origin::Create(GURL(edge[0]));
    EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
        GURL(edge[1]), true, true, true, &origin));
  }
}

TEST(DuntonPolicyNavigationTest, ReservedHostsIncludeEveryMalformedRemainder) {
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
    EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
        url, true, true, true, &setup));
  }
  EXPECT_FALSE(IsDuntonReservedHostURL(GURL("dunton://settings/anything")));
  EXPECT_FALSE(IsDuntonReservedHostURL(GURL("https://policy/privacy")));
}

TEST(DuntonPolicyNavigationTest, RouteAndNavigationFactsAreExact) {
  const url::Origin origin = url::Origin::Create(GURL("chrome://setup"));
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL("dunton://policy/privacy?query"), true, true, true, &origin));
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL(kPrivacyUrl), false, true, true, &origin));
  EXPECT_FALSE(ShouldReissueDuntonPolicyNavigation(
      GURL(kPrivacyUrl), true, false, true, &origin));
}

TEST(DuntonPolicyNavigationTest, URLHandlersAreExactAndReversible) {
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
