// Forca fork: moves and joins Forca's own floating windows on the Mac (fleet/plans/media-player.md).
// Electron gives no handle to Chromium's picture-in-picture window, but it is an NSWindow in this
// process, so it can be found by its window number. Positions use Electron's screen points: the
// top left of the main screen is 0,0 and y grows down.
#import <AppKit/AppKit.h>
#include <node_api.h>

static NSWindow *findWindow(int64_t number) {
  for (NSWindow *window in NSApp.windows) {
    if (window.windowNumber == number) {
      return window;
    }
  }
  return nil;
}

static napi_value boolValue(napi_env env, bool value) {
  napi_value result;
  napi_get_boolean(env, value, &result);
  return result;
}

static bool readNumbers(napi_env env, napi_callback_info info, size_t count, double *out) {
  size_t argc = 5;
  napi_value argv[5];
  if (count > 5 || napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok ||
      argc < count) {
    return false;
  }
  for (size_t i = 0; i < count; i++) {
    if (napi_get_value_double(env, argv[i], &out[i]) != napi_ok) {
      return false;
    }
  }
  return true;
}

// setFrame(windowNumber, x, y, width, height): true when the window was found and moved.
static napi_value setFrame(napi_env env, napi_callback_info info) {
  double args[5];
  if (!NSThread.isMainThread || !readNumbers(env, info, 5, args) || args[3] < 1 || args[4] < 1) {
    return boolValue(env, false);
  }
  NSWindow *window = findWindow((int64_t)args[0]);
  NSScreen *main = NSScreen.screens.firstObject;
  if (window == nil || main == nil) {
    return boolValue(env, false);
  }
  CGFloat top = NSMaxY(main.frame);
  NSRect frame = NSMakeRect(args[1], top - args[2] - args[4], args[3], args[4]);
  [window setFrame:frame display:YES animate:NO];
  return boolValue(env, true);
}

// join(parentNumber, childNumber): the child moves with the parent while the parent is dragged.
static napi_value join(napi_env env, napi_callback_info info) {
  double args[2];
  if (!NSThread.isMainThread || !readNumbers(env, info, 2, args)) {
    return boolValue(env, false);
  }
  NSWindow *parent = findWindow((int64_t)args[0]);
  NSWindow *child = findWindow((int64_t)args[1]);
  if (parent == nil || child == nil || parent == child) {
    return boolValue(env, false);
  }
  if (child.parentWindow != parent) {
    [child.parentWindow removeChildWindow:child];
    [parent addChildWindow:child ordered:NSWindowAbove];
  }
  return boolValue(env, true);
}

// unjoin(childNumber): the child moves on its own again.
static napi_value unjoin(napi_env env, napi_callback_info info) {
  double args[1];
  if (!NSThread.isMainThread || !readNumbers(env, info, 1, args)) {
    return boolValue(env, false);
  }
  NSWindow *child = findWindow((int64_t)args[0]);
  if (child == nil) {
    return boolValue(env, false);
  }
  [child.parentWindow removeChildWindow:child];
  return boolValue(env, true);
}

// mouseDown(): true while a mouse button is held, so a snap never fights a drag in progress.
static napi_value mouseDown(napi_env env, napi_callback_info info) {
  (void)info;
  return boolValue(env, NSEvent.pressedMouseButtons != 0);
}

static napi_value init(napi_env env, napi_value exports) {
  napi_property_descriptor properties[] = {
      {"setFrame", NULL, setFrame, NULL, NULL, NULL, napi_default, NULL},
      {"join", NULL, join, NULL, NULL, NULL, napi_default, NULL},
      {"unjoin", NULL, unjoin, NULL, NULL, NULL, napi_default, NULL},
      {"mouseDown", NULL, mouseDown, NULL, NULL, NULL, napi_default, NULL},
  };
  napi_define_properties(env, exports, 4, properties);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, init)
