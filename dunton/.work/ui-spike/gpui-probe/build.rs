// Spike only: builds the Objective-C++ CEF shim and links CEF's C++ wrapper.
// The CEF framework itself is loaded at runtime (CefScopedLibraryLoader).
const CEF: &str = concat!(
    env!("HOME"),
    "/chromium-build/cef-std/cef_binary_156.0.26+g8ea0c73+chromium-156.0.8078.88_macosarm64"
);

fn main() {
    println!("cargo:rerun-if-changed=native/probe_cef.mm");
    cc::Build::new()
        .cpp(true)
        .file("native/probe_cef.mm")
        .include(CEF)
        .flag("-std=c++20")
        .flag("-fobjc-arc")
        .flag("-fno-rtti")
        .flag("-fno-exceptions")
        .flag("-mmacosx-version-min=13.0")
        .define("NDEBUG", None)
        .warnings(false)
        .compile("probe_cef");
    println!("cargo:rustc-link-search=native={CEF}/build/libcef_dll_wrapper");
    println!("cargo:rustc-link-lib=static=cef_dll_wrapper");
    println!("cargo:rustc-link-lib=c++");
    println!("cargo:rustc-link-lib=framework=Cocoa");
}
