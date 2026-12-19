{
  "targets": [
    {
      "target_name": "forca_floating_window",
      "sources": ["floating-window.m"],
      "xcode_settings": {
        "CLANG_ENABLE_OBJC_ARC": "YES",
        "MACOSX_DEPLOYMENT_TARGET": "11.0",
        "OTHER_LDFLAGS": ["-framework AppKit"]
      }
    }
  ]
}
