package com.violin.sheet;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * Hosts the Violin Sheet web app (served by the home hub) in a WebView and
 * supplies what a bare WebView lacks: mic permission, camera/gallery pickers,
 * saving downloads, printing, clipboard, back navigation, external links.
 */
public class MainActivity extends Activity {
    private static final int REQ_FILE = 41;
    private static final int REQ_MIC = 42;

    // Package-private on purpose: the helpers below are static nested classes
    // (d8 from build-tools 34 crashes on JDK 21+ inner-class metadata).
    WebView web;
    String base;
    ValueCallback<Uri[]> fileCallback;
    Uri cameraUri;
    PermissionRequest pendingPermission;

    /** Page to open; the Capture launcher overrides this. */
    protected String startPath() { return "/"; }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        base = getString(R.string.app_url);
        getWindow().setStatusBarColor(Color.parseColor("#0b1020"));
        getWindow().setNavigationBarColor(Color.parseColor("#0b1020"));

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0b1020"));
        setContentView(web);

        WebSettings ws = web.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(true);
        ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ws.setTextZoom(100);
        ws.setUserAgentString(ws.getUserAgentString() + " ViolinSheetApp/1.0");
        CookieManager.getInstance().setAcceptCookie(true);

        web.addJavascriptInterface(new Bridge(this), "ViolinApp");
        web.setWebViewClient(new Client(this));
        web.setWebChromeClient(new Chrome(this));

        if (state != null) web.restoreState(state);
        else web.loadUrl(base + startPath());
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    // Small shims so the web app's normal calls work inside the WebView.
    private static final String SHIMS =
        "(function(){if(window.__violinShims)return;window.__violinShims=1;" +
        "window.print=function(){ViolinApp.print(document.title||'Violin Sheet')};" +
        "try{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:function(t){ViolinApp.copy(String(t));return Promise.resolve();}}});}catch(e){}" +
        // Screen wake lock → FLAG_KEEP_SCREEN_ON (a WebView has no wake lock of its own).
        "try{Object.defineProperty(navigator,'wakeLock',{configurable:true,value:{request:function(){ViolinApp.keepAwake(true);" +
        "var s={released:false,type:'screen',release:function(){if(!s.released){s.released=true;ViolinApp.keepAwake(false);}return Promise.resolve();}," +
        "addEventListener:function(){},removeEventListener:function(){}};return Promise.resolve(s);}}});}catch(e){}" +
        "var click=HTMLAnchorElement.prototype.click;" +
        "HTMLAnchorElement.prototype.click=function(){var a=this;" +
        "if(a.download&&a.href&&a.href.indexOf('blob:')===0){fetch(a.href).then(function(r){return r.blob();}).then(function(b){" +
        "var fr=new FileReader();fr.onload=function(){ViolinApp.saveFile(String(fr.result).split(',')[1]||'',b.type||'application/octet-stream',a.download);};fr.readAsDataURL(b);});return;}" +
        "return click.call(a);};})();";

    static final class Client extends WebViewClient {
        final MainActivity a;
        Client(MainActivity a) { this.a = a; }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (u.toString().startsWith(a.base)) return false;
            // Everything else (YouTube, IMSLP, resources) opens in the browser.
            try { a.startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* nothing to open it */ }
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            view.evaluateJavascript(SHIMS, null);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
            if (!req.isForMainFrame()) return;
            String html = "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'>" +
                "<style>body{background:#0b1020;color:#eef1fb;font-family:sans-serif;padding:32px 24px;line-height:1.5}" +
                "h2{font-family:serif}button{margin-top:18px;padding:12px 22px;border:0;border-radius:12px;background:#f5a524;color:#1a1203;font-weight:700;font-size:16px}</style></head>" +
                "<body><h2>&#127931; Can't reach your Violin Sheet hub</h2>" +
                "<p>Make sure the <b>Tailscale</b> app is connected, then try again.</p>" +
                "<p style='opacity:.6;font-size:13px'>" + err.getDescription() + "</p>" +
                "<button onclick='ViolinApp.reload()'>Try again</button></body></html>";
            view.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        }
    }

    static final class Chrome extends WebChromeClient {
        final MainActivity a;
        Chrome(MainActivity a) { this.a = a; }

        @Override
        public void onPermissionRequest(final PermissionRequest request) {
            a.runOnUiThread(() -> {
                boolean wantsMic = false;
                for (String r : request.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) wantsMic = true;
                if (!wantsMic) { request.deny(); return; }
                if (a.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    request.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
                } else {
                    a.pendingPermission = request;
                    a.requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, REQ_MIC);
                }
            });
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (a.fileCallback != null) a.fileCallback.onReceiveValue(null);
            a.fileCallback = callback;
            a.cameraUri = null;

            boolean image = false, video = false;
            for (String t : params.getAcceptTypes()) {
                if (t == null || t.isEmpty() || t.startsWith("image")) image = true;
                if (t != null && t.startsWith("video")) video = true;
            }
            List<Intent> cams = new ArrayList<>();
            if (image) cams.add(a.cameraIntent(MediaStore.ACTION_IMAGE_CAPTURE, "jpg"));
            if (video) cams.add(a.cameraIntent(MediaStore.ACTION_VIDEO_CAPTURE, "mp4"));

            Intent intent;
            if (params.isCaptureEnabled() && cams.size() == 1) {
                intent = cams.get(0);
            } else {
                // Keep only the camera that matches the picker, so the result URI is unambiguous.
                Intent pick = params.createIntent();
                if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                intent = Intent.createChooser(pick, "Add to Violin Sheet");
                if (cams.size() == 1) intent.putExtra(Intent.EXTRA_INITIAL_INTENTS, cams.toArray(new Intent[0]));
                else a.cameraUri = null;
            }
            try {
                a.startActivityForResult(intent, REQ_FILE);
            } catch (ActivityNotFoundException e) {
                a.fileCallback.onReceiveValue(null);
                a.fileCallback = null;
                return false;
            }
            return true;
        }
    }

    /** Camera intent that writes the full-size capture to our own provider. */
    Intent cameraIntent(String action, String ext) {
        File dir = new File(getCacheDir(), "captures");
        dir.mkdirs();
        File f = new File(dir, "capture-" + System.currentTimeMillis() + "." + ext);
        Uri uri = Uri.parse("content://com.violin.sheet.captures/" + f.getName());
        cameraUri = uri;
        Intent i = new Intent(action);
        i.putExtra(MediaStore.EXTRA_OUTPUT, uri);
        i.setClipData(ClipData.newRawUri("capture", uri));
        i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return i;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQ_FILE || fileCallback == null) return;
        Uri[] result = null;
        if (resultCode == RESULT_OK) {
            if (data != null && data.getClipData() != null && data.getData() == null && data.getClipData().getItemCount() > 0
                    && !"capture".contentEquals(String.valueOf(data.getClipData().getDescription().getLabel()))) {
                ClipData clip = data.getClipData();
                result = new Uri[clip.getItemCount()];
                for (int i = 0; i < clip.getItemCount(); i++) result[i] = clip.getItemAt(i).getUri();
            } else if (data != null && data.getData() != null) {
                result = new Uri[] { data.getData() };
            } else if (cameraUri != null) {
                File f = new File(new File(getCacheDir(), "captures"), cameraUri.getLastPathSegment());
                if (f.length() > 0) result = new Uri[] { cameraUri };
            }
        }
        fileCallback.onReceiveValue(result);
        fileCallback = null;
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] perms, int[] results) {
        if (requestCode != REQ_MIC || pendingPermission == null) return;
        if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) {
            pendingPermission.grant(new String[] { PermissionRequest.RESOURCE_AUDIO_CAPTURE });
        } else {
            pendingPermission.deny();
            Toast.makeText(this, "Microphone permission is needed to record", Toast.LENGTH_LONG).show();
        }
        pendingPermission = null;
    }

    /** Called from the page's JavaScript (see SHIMS). */
    static final class Bridge {
        final MainActivity a;
        Bridge(MainActivity a) { this.a = a; }

        @JavascriptInterface
        public void print(final String title) {
            a.runOnUiThread(() -> {
                PrintManager pm = (PrintManager) a.getSystemService(PRINT_SERVICE);
                String job = title == null || title.isEmpty() ? "Violin Sheet" : title;
                pm.print(job, a.web.createPrintDocumentAdapter(job),
                    new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            });
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            a.runOnUiThread(() -> {
                if (on) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void copy(String text) {
            a.runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) a.getSystemService(CLIPBOARD_SERVICE);
                cm.setPrimaryClip(ClipData.newPlainText("Violin Sheet", text));
            });
        }

        @JavascriptInterface
        public void saveFile(String b64, String mime, String name) {
            try {
                byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Violin Sheet");
                Uri uri = a.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new IllegalStateException("no download location");
                try (OutputStream out = a.getContentResolver().openOutputStream(uri)) { out.write(bytes); }
                a.runOnUiThread(() -> Toast.makeText(a, "Saved to Downloads/Violin Sheet/" + name, Toast.LENGTH_LONG).show());
            } catch (Exception e) {
                a.runOnUiThread(() -> Toast.makeText(a, "Couldn't save: " + e.getMessage(), Toast.LENGTH_LONG).show());
            }
        }

        @JavascriptInterface
        public void reload() {
            a.runOnUiThread(() -> a.web.loadUrl(a.base + a.startPath()));
        }
    }
}
