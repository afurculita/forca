// Forca fork: Apple's WebKit view inside a Forca window, for streaming sites that need FairPlay
// (fleet/plans/essential-sites.md, "Streaming sites in WebKit", step 9). Chromium in Electron has no
// Widevine; WebKit has FairPlay on every Mac. The view sits over a tab's area in the window's
// content view. Frames use the window's content coordinates: top left is 0,0 and y grows down.
#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>
#include <node_api.h>
#include <objc/message.h>

static NSMutableDictionary<NSNumber *, WKWebView *> *views;
static int64_t nextId = 1;

static napi_value undefinedValue(napi_env env) {
  napi_value result;
  napi_get_undefined(env, &result);
  return result;
}

static napi_value boolValue(napi_env env, bool value) {
  napi_value result;
  napi_get_boolean(env, value, &result);
  return result;
}

static NSString *readString(napi_env env, napi_value value) {
  size_t length = 0;
  if (napi_get_value_string_utf8(env, value, NULL, 0, &length) != napi_ok) {
    return nil;
  }
  char *buffer = malloc(length + 1);
  napi_get_value_string_utf8(env, value, buffer, length + 1, &length);
  NSString *text = [[NSString alloc] initWithBytes:buffer length:length encoding:NSUTF8StringEncoding];
  free(buffer);
  return text;
}

static WKWebView *readView(napi_env env, napi_value value) {
  int64_t viewId = 0;
  if (napi_get_value_int64(env, value, &viewId) != napi_ok) {
    return nil;
  }
  return views[@(viewId)];
}

// Safari's own version, so sites treat the view as Safari (no app name added).
static NSString *safariSuffix(void) {
  NSDictionary *info =
      [NSDictionary dictionaryWithContentsOfFile:@"/Applications/Safari.app/Contents/Info.plist"];
  NSString *version = info[@"CFBundleShortVersionString"];
  return [NSString stringWithFormat:@"Version/%@ Safari/605.1.15", version ?: @"18.0"];
}

static void placeView(WKWebView *view, double x, double y, double width, double height) {
  NSView *parent = view.superview;
  if (!parent) {
    return;
  }
  double top = parent.isFlipped ? y : parent.bounds.size.height - y - height;
  view.frame = NSMakeRect(x, top, width, height);
}

// create(contentViewHandle: Buffer, storeId: string): a view id, or 0 when the window is gone.
static napi_value create(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value argv[2];
  napi_value result;
  void *data = NULL;
  size_t length = 0;
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 2 ||
      napi_get_buffer_info(env, argv[0], &data, &length) != napi_ok ||
      length < sizeof(void *)) {
    napi_create_int64(env, 0, &result);
    return result;
  }
  NSView *parent = (__bridge NSView *)(*(void **)data);
  NSString *storeId = readString(env, argv[1]);
  WKWebViewConfiguration *config = [[WKWebViewConfiguration alloc] init];
  NSUUID *storeUuid = storeId ? [[NSUUID alloc] initWithUUIDString:storeId] : nil;
  config.websiteDataStore = storeUuid ? [WKWebsiteDataStore dataStoreForIdentifier:storeUuid]
                                      : [WKWebsiteDataStore defaultDataStore];
  config.applicationNameForUserAgent = safariSuffix();
  config.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
  config.allowsAirPlayForMediaPlayback = YES;
  config.preferences.elementFullscreenEnabled = YES;
  config.upgradeKnownHostsToHTTPS = YES;
  WKWebView *view = [[WKWebView alloc] initWithFrame:NSZeroRect configuration:config];
  view.allowsBackForwardNavigationGestures = YES;
  // A tab under a Forca menu or behind another window still plays, as a Chromium tab does.
  SEL occlusion = NSSelectorFromString(@"_setWindowOcclusionDetectionEnabled:");
  if ([view respondsToSelector:occlusion]) {
    ((void (*)(id, SEL, BOOL))objc_msgSend)(view, occlusion, NO);
  }
  [parent addSubview:view positioned:NSWindowAbove relativeTo:nil];
  views = views ?: [NSMutableDictionary dictionary];
  int64_t viewId = nextId++;
  views[@(viewId)] = view;
  napi_create_int64(env, viewId, &result);
  return result;
}

// setFrame(id, x, y, width, height)
static napi_value setFrame(napi_env env, napi_callback_info info) {
  size_t argc = 5;
  napi_value argv[5];
  double box[4];
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 5) {
    return boolValue(env, false);
  }
  WKWebView *view = readView(env, argv[0]);
  for (size_t i = 0; i < 4; i++) {
    if (napi_get_value_double(env, argv[i + 1], &box[i]) != napi_ok) {
      return boolValue(env, false);
    }
  }
  if (!view) {
    return boolValue(env, false);
  }
  placeView(view, box[0], box[1], box[2], box[3]);
  return boolValue(env, true);
}

// load(id, url)
static napi_value load(napi_env env, napi_callback_info info) {
  size_t argc = 2;
  napi_value argv[2];
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 2) {
    return boolValue(env, false);
  }
  WKWebView *view = readView(env, argv[0]);
  NSURL *url = [NSURL URLWithString:readString(env, argv[1]) ?: @""];
  if (!view || !url || !([url.scheme isEqualToString:@"https"] || [url.scheme isEqualToString:@"http"])) {
    return boolValue(env, false);
  }
  [view loadRequest:[NSURLRequest requestWithURL:url]];
  return boolValue(env, true);
}

static void callWithResult(napi_env env, napi_value callback, void *context, void *data) {
  NSString *text = (__bridge_transfer NSString *)data;
  if (!env || !callback) {
    return;
  }
  napi_value argv[1];
  napi_create_string_utf8(env, text.UTF8String, NAPI_AUTO_LENGTH, &argv[0]);
  napi_call_function(env, undefinedValue(env), callback, 1, argv, NULL);
}

// evaluate(id, script, callback(resultJson)): runs an async-capable script in the page's own world;
// the callback gets JSON of the value, or {"error": "..."}.
static napi_value evaluate(napi_env env, napi_callback_info info) {
  size_t argc = 3;
  napi_value argv[3];
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 3) {
    return boolValue(env, false);
  }
  WKWebView *view = readView(env, argv[0]);
  NSString *script = readString(env, argv[1]);
  napi_value name;
  napi_create_string_utf8(env, "forcaWebkitEvaluate", NAPI_AUTO_LENGTH, &name);
  napi_threadsafe_function done;
  if (!view || !script ||
      napi_create_threadsafe_function(env, argv[2], NULL, name, 0, 1, NULL, NULL, NULL,
                                      callWithResult, &done) != napi_ok) {
    return boolValue(env, false);
  }
  NSString *body = [NSString stringWithFormat:@"return JSON.stringify(await (%@))", script];
  [view callAsyncJavaScript:body
                  arguments:nil
                    inFrame:nil
             inContentWorld:WKContentWorld.pageWorld
          completionHandler:^(id value, NSError *error) {
            NSString *text = error
                ? [NSString stringWithFormat:@"{\"error\":%@}",
                                             [[NSString alloc]
                                                 initWithData:[NSJSONSerialization
                                                                  dataWithJSONObject:@[
                                                                    error.localizedDescription
                                                                  ]
                                                                             options:0
                                                                               error:nil]
                                                     encoding:NSUTF8StringEncoding]]
                : ([value isKindOfClass:[NSString class]] ? value : @"null");
            napi_call_threadsafe_function(done, (__bridge_retained void *)text, napi_tsfn_blocking);
            napi_release_threadsafe_function(done, napi_tsfn_release);
          }];
  return boolValue(env, true);
}

// destroy(id)
static napi_value destroy(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 1) {
    return boolValue(env, false);
  }
  WKWebView *view = readView(env, argv[0]);
  if (!view) {
    return boolValue(env, false);
  }
  [view removeFromSuperview];
  int64_t viewId = 0;
  napi_get_value_int64(env, argv[0], &viewId);
  [views removeObjectForKey:@(viewId)];
  return boolValue(env, true);
}

static napi_value init(napi_env env, napi_value exports) {
  napi_property_descriptor properties[] = {
      {"create", NULL, create, NULL, NULL, NULL, napi_default, NULL},
      {"setFrame", NULL, setFrame, NULL, NULL, NULL, napi_default, NULL},
      {"load", NULL, load, NULL, NULL, NULL, napi_default, NULL},
      {"evaluate", NULL, evaluate, NULL, NULL, NULL, napi_default, NULL},
      {"destroy", NULL, destroy, NULL, NULL, NULL, napi_default, NULL},
  };
  napi_define_properties(env, exports, 5, properties);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, init)
