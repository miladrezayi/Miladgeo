from pathlib import Path
import sys

HTML_PATH = Path("app/src/main/assets/index.html")
JAVA_PATH = Path("app/src/main/java/com/miladgeo/app/MainActivity.java")
GRADLE_PATH = Path("app/build.gradle")


def replace_once(source: str, old: str, new: str, label: str) -> str:
    count = source.count(old)
    if count != 1:
        raise SystemExit(f"{label}: expected exactly one matching block, found {count}")
    return source.replace(old, new, 1)


def insert_before_once(source: str, marker: str, addition: str, label: str) -> str:
    count = source.count(marker)
    if count != 1:
        raise SystemExit(f"{label}: expected exactly one insertion marker, found {count}")
    index = source.index(marker)
    line_start = source.rfind("\n", 0, index) + 1
    return source[:line_start] + addition.rstrip() + "\n\n" + source[line_start:]


def patch_html() -> None:
    if not HTML_PATH.is_file():
        raise SystemExit(f"Missing Android HTML asset: {HTML_PATH}")
    html = HTML_PATH.read_text(encoding="utf-8")

    old_load = (
        "function loadDataUrl(url,name){var im=new Image();im.onload=function(){"
        "Promise.resolve(setSource(im,name)).catch(function(e){enableExports(false);"
        "say('پردازش تصویر ناموفق بود: '+(e.message||e))})};im.onerror=function(){"
        "say('خواندن تصویر ناموفق بود. یک تصویر JPG یا PNG دیگر انتخاب کن.')};im.src=url}"
    )
    new_load = old_load + r"""
window.m10CamLoadNative=function(dataUrl,name){
  if(typeof dataUrl!=='string'||dataUrl.indexOf('data:image/')!==0){
    say('تصویر دریافت‌شده معتبر نیست.');return false;
  }
  say('تصویر دریافت شد؛ اسکن و بهبود خودکار شروع شد...');
  loadDataUrl(dataUrl,name||'MiladGeo-photo.jpg');
  return false;
};
window.m10CamNativeError=function(message){
  say(message||'عملیات دوربین یا گالری انجام نشد.');
  return false;
};"""
    html = replace_once(html, old_load, new_load, "Menu 10 native image callback")

    old_camera = (
        "window.m10CamOpenCamera=function(){var f=el('m10CamCameraFile');if(!f){"
        "say('ورودی دوربین پیدا نشد.');return false}try{f.value='';f.click();"
        "say('دوربین گوشی را باز کن و از کاغذ عکس بگیر؛ بعد از تأیید، اسکن خودکار شروع می‌شود.')}"
        "catch(e){say('بازکردن دوربین ممکن نشد؛ مجوز فایل/دوربین مرورگر را بررسی کن.')}return false};"
    )
    new_camera = r"""window.m10CamOpenCamera=function(){
  if(window.AndroidBridge&&typeof window.AndroidBridge.openMenu10Camera==='function'){
    try{window.AndroidBridge.openMenu10Camera();say('دوربین اصلی گوشی در حال باز شدن است...');}
    catch(e){say('ارتباط با دوربین گوشی برقرار نشد: '+(e.message||e));}
    return false;
  }
  var f=el('m10CamCameraFile');
  if(!f){say('ورودی دوربین پیدا نشد.');return false}
  try{f.value='';f.click();say('دوربین گوشی را باز کن و از کاغذ عکس بگیر؛ بعد از تأیید، اسکن خودکار شروع می‌شود.')}
  catch(e){say('بازکردن دوربین ممکن نشد؛ مجوز فایل/دوربین مرورگر را بررسی کن.')}
  return false;
};"""
    html = replace_once(html, old_camera, new_camera, "Menu 10 camera action")

    old_gallery = (
        "window.m10CamOpenGallery=function(){var f=el('m10CamFile');if(!f){"
        "say('ورودی گالری پیدا نشد.');return false}try{f.value='';f.click();"
        "say('یک عکس از گالری انتخاب کن؛ عکس بلافاصله اسکن می‌شود.')}"
        "catch(e){say('بازکردن گالری ممکن نشد؛ مجوز دسترسی به عکس‌ها را بررسی کن.')}return false};"
    )
    new_gallery = r"""window.m10CamOpenGallery=function(){
  if(window.AndroidBridge&&typeof window.AndroidBridge.openMenu10Gallery==='function'){
    try{window.AndroidBridge.openMenu10Gallery();say('گالری تصاویر گوشی در حال باز شدن است...');}
    catch(e){say('ارتباط با گالری گوشی برقرار نشد: '+(e.message||e));}
    return false;
  }
  var f=el('m10CamFile');
  if(!f){say('ورودی گالری پیدا نشد.');return false}
  try{f.value='';f.click();say('یک عکس از گالری انتخاب کن؛ عکس بلافاصله اسکن می‌شود.')}
  catch(e){say('بازکردن گالری ممکن نشد؛ مجوز دسترسی به عکس‌ها را بررسی کن.')}
  return false;
};"""
    html = replace_once(html, old_gallery, new_gallery, "Menu 10 gallery action")

    for required in (
        "window.AndroidBridge.openMenu10Camera()",
        "window.AndroidBridge.openMenu10Gallery()",
        "window.m10CamLoadNative=function",
        'id="m10CamCameraFile"',
        'id="m10CamFile"',
    ):
        if required not in html:
            raise SystemExit(f"Menu 10 HTML patch validation failed: {required}")
    HTML_PATH.write_text(html, encoding="utf-8")
    print("Menu 10 HTML camera/gallery actions now use the native Android bridge.")


def patch_java() -> None:
    if not JAVA_PATH.is_file():
        raise SystemExit(f"Missing Android MainActivity: {JAVA_PATH}")
    java = JAVA_PATH.read_text(encoding="utf-8")

    java = replace_once(
        java,
        "import android.graphics.Canvas;",
        "import android.graphics.Canvas;\n          import android.graphics.Bitmap;\n          import android.graphics.BitmapFactory;",
        "Android bitmap imports",
    )

    java = replace_once(
        java,
        "private static final int CONTACT_PICK_REQUEST = 1012;",
        """private static final int CONTACT_PICK_REQUEST = 1012;
              private static final int M10_CAMERA_PERMISSION_REQUEST = 1013;
              private static final int M10_CAMERA_CAPTURE_REQUEST = 1014;
              private static final int M10_GALLERY_PICK_REQUEST = 1015;
              private Uri pendingM10CameraUri;
              private String pendingM10CameraPath;""",
        "Menu 10 request codes",
    )

    java = replace_once(
        java,
        "private boolean torchState = false;",
        """private boolean torchState = false;

                  @JavascriptInterface
                  public void openMenu10Camera() {
                      runOnUiThread(() -> launchMenu10Camera());
                  }

                  @JavascriptInterface
                  public void openMenu10Gallery() {
                      runOnUiThread(() -> launchMenu10Gallery());
                  }""",
        "Menu 10 AndroidBridge methods",
    )

    helpers = r"""
              private void launchMenu10Camera() {
                  try {
                      if (android.os.Build.VERSION.SDK_INT >= 23
                              && checkSelfPermission(Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
                          requestPermissions(new String[]{Manifest.permission.CAMERA}, M10_CAMERA_PERMISSION_REQUEST);
                          return;
                      }
                      File dir = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
                      if (dir == null) dir = getCacheDir();
                      if (!dir.exists() && !dir.mkdirs()) throw new java.io.IOException("Cannot create camera folder");
                      File photo = File.createTempFile("miladgeo_menu10_", ".jpg", dir);
                      pendingM10CameraPath = photo.getAbsolutePath();
                      pendingM10CameraUri = FileProvider.getUriForFile(
                              MainActivity.this, getPackageName() + ".fileprovider", photo);
                      Intent intent = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE);
                      intent.putExtra(android.provider.MediaStore.EXTRA_OUTPUT, pendingM10CameraUri);
                      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                      startActivityForResult(intent, M10_CAMERA_CAPTURE_REQUEST);
                  } catch (Exception e) {
                      pendingM10CameraUri = null;
                      pendingM10CameraPath = null;
                      notifyMenu10ImageError("باز کردن دوربین ناموفق بود: " + e.getMessage());
                  }
              }

              private void launchMenu10Gallery() {
                  try {
                      Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                      intent.addCategory(Intent.CATEGORY_OPENABLE);
                      intent.setType("image/*");
                      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                      startActivityForResult(intent, M10_GALLERY_PICK_REQUEST);
                  } catch (Exception e) {
                      notifyMenu10ImageError("باز کردن گالری ناموفق بود: " + e.getMessage());
                  }
              }

              private void notifyMenu10ImageError(String message) {
                  final String js = "window.m10CamNativeError&&window.m10CamNativeError("
                          + JSONObject.quote(message == null ? "عملیات تصویر ناموفق بود." : message) + ");";
                  runOnUiThread(() -> {
                      if (webView != null) webView.evaluateJavascript(js, null);
                      else android.widget.Toast.makeText(MainActivity.this, message, android.widget.Toast.LENGTH_LONG).show();
                  });
              }

              private void sendMenu10ImageToWebView(Uri uri, String fileName) {
                  if (uri == null) {
                      notifyMenu10ImageError("تصویری برای پردازش دریافت نشد.");
                      return;
                  }
                  new Thread(() -> {
                      Bitmap bitmap = null;
                      try {
                          BitmapFactory.Options bounds = new BitmapFactory.Options();
                          bounds.inJustDecodeBounds = true;
                          try (InputStream input = getContentResolver().openInputStream(uri)) {
                              if (input == null) throw new java.io.IOException("Cannot open selected image");
                              BitmapFactory.decodeStream(input, null, bounds);
                          }
                          if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
                              throw new java.io.IOException("Selected file is not a readable image");
                          }

                          int sample = 1;
                          while (bounds.outWidth / sample > 2048 || bounds.outHeight / sample > 2048) {
                              sample *= 2;
                          }
                          BitmapFactory.Options options = new BitmapFactory.Options();
                          options.inSampleSize = sample;
                          options.inPreferredConfig = Bitmap.Config.ARGB_8888;
                          try (InputStream input = getContentResolver().openInputStream(uri)) {
                              if (input == null) throw new java.io.IOException("Cannot reopen selected image");
                              bitmap = BitmapFactory.decodeStream(input, null, options);
                          }
                          if (bitmap == null) throw new java.io.IOException("Image decoding failed");

                          ByteArrayOutputStream output = new ByteArrayOutputStream();
                          if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 88, output)) {
                              throw new java.io.IOException("Image compression failed");
                          }
                          String dataUrl = "data:image/jpeg;base64,"
                                  + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
                          final String safeName = (fileName == null || fileName.trim().isEmpty())
                                  ? "MiladGeo-photo.jpg" : fileName;
                          final String js = "window.m10CamLoadNative&&window.m10CamLoadNative("
                                  + JSONObject.quote(dataUrl) + "," + JSONObject.quote(safeName) + ");";
                          runOnUiThread(() -> {
                              if (webView != null) webView.evaluateJavascript(js, null);
                              else android.widget.Toast.makeText(MainActivity.this,
                                      "صفحهٔ اسکنر در دسترس نیست.", android.widget.Toast.LENGTH_LONG).show();
                          });
                      } catch (Exception e) {
                          notifyMenu10ImageError("خواندن تصویر ناموفق بود: " + e.getMessage());
                      } finally {
                          if (bitmap != null && !bitmap.isRecycled()) bitmap.recycle();
                      }
                  }, "MiladGeo-Menu10-Image").start();
              }
"""
    java = insert_before_once(
        java,
        "protected void onActivityResult(int requestCode, int resultCode, Intent data)",
        helpers,
        "Menu 10 native picker methods",
    )

    activity_results = r"""                  if (requestCode == M10_CAMERA_CAPTURE_REQUEST) {
                      Uri imageUri = pendingM10CameraUri;
                      if (resultCode == RESULT_OK && imageUri != null) {
                          sendMenu10ImageToWebView(imageUri, "camera-map.jpg");
                      } else {
                          if (pendingM10CameraPath != null) {
                              try { new File(pendingM10CameraPath).delete(); } catch (Exception ignored) {}
                          }
                          notifyMenu10ImageError("عکس‌برداری لغو شد.");
                      }
                      pendingM10CameraUri = null;
                      pendingM10CameraPath = null;
                      return;
                  }
                  if (requestCode == M10_GALLERY_PICK_REQUEST) {
                      Uri imageUri = (resultCode == RESULT_OK && data != null) ? data.getData() : null;
                      if (imageUri != null) sendMenu10ImageToWebView(imageUri, "gallery-map.jpg");
                      else notifyMenu10ImageError("انتخاب عکس از گالری لغو شد.");
                      return;
                  }
"""
    java = replace_once(
        java,
        "if (requestCode == CONTACT_PICK_REQUEST) {",
        activity_results + "                  if (requestCode == CONTACT_PICK_REQUEST) {",
        "Menu 10 activity results",
    )

    permission_result = r"""                  if (requestCode == M10_CAMERA_PERMISSION_REQUEST) {
                      boolean granted = android.os.Build.VERSION.SDK_INT < 23
                              || checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
                      if (granted) launchMenu10Camera();
                      else notifyMenu10ImageError("اجازهٔ دسترسی به دوربین داده نشد.");
                      return;
                  }
"""
    java = replace_once(
        java,
        "if (requestCode == CAMERA_PERMISSION_REQUEST) {",
        permission_result + "                  if (requestCode == CAMERA_PERMISSION_REQUEST) {",
        "Menu 10 camera permission result",
    )

    for required in (
        "openMenu10Camera()",
        "openMenu10Gallery()",
        "M10_CAMERA_PERMISSION_REQUEST",
        "M10_CAMERA_CAPTURE_REQUEST",
        "M10_GALLERY_PICK_REQUEST",
        "sendMenu10ImageToWebView",
        "BitmapFactory.decodeStream",
        "m10CamLoadNative",
    ):
        if required not in java:
            raise SystemExit(f"Menu 10 Java patch validation failed: {required}")

    manifest = Path("app/src/main/AndroidManifest.xml").read_text(encoding="utf-8")
    paths = Path("app/src/main/res/xml/file_paths.xml")
    if "android.permission.CAMERA" not in manifest:
        raise SystemExit("AndroidManifest is missing CAMERA permission")
    if "androidx.core.content.FileProvider" not in manifest or not paths.is_file():
        raise SystemExit("Android FileProvider configuration is missing")

    JAVA_PATH.write_text(java, encoding="utf-8")
    print("Menu 10 now uses native Android camera and gallery intents.")


def bump_version() -> None:
    if not GRADLE_PATH.is_file():
        raise SystemExit(f"Missing Gradle app config: {GRADLE_PATH}")
    gradle = GRADLE_PATH.read_text(encoding="utf-8")
    gradle = replace_once(gradle, "versionCode 310", "versionCode 311", "Android version code")
    gradle = replace_once(gradle, "versionName '2.0.135'", "versionName '2.0.136'", "Android version name")
    GRADLE_PATH.write_text(gradle, encoding="utf-8")


def main() -> None:
    patch_html()
    patch_java()
    bump_version()
    print("Validated Menu 10 native camera/gallery patch; APK version 2.0.136 (311).")


if __name__ == "__main__":
    main()
