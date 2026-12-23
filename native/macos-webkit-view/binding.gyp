{
  "targets": [
    {
      "target_name": "forca_webkit_view",
      "sources": ["webkit-view.m"],
      "xcode_settings": {
        "CLANG_ENABLE_OBJC_ARC": "YES",
        "MACOSX_DEPLOYMENT_TARGET": "14.0",
        "OTHER_LDFLAGS": ["-framework AppKit", "-framework WebKit"]
      }
    }
  ]
}
