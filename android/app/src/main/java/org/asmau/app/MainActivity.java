package org.asmau.app;

// Asmau for Android (Amazon Appstore first, then Google Play and Huawei): the website in a WebView.
// android/README.md says why a WebView and what may never change (the package name, the address).

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

public class MainActivity extends Activity {
    // Never change: the address is where a family's things are kept (scripts/KEEPING.md).
    // ?app=android puts the site in app mode (no donation links); the site remembers it (shared/gate.js).
    static final String START_URL = "https://asmau.org/index.html?app=android";
    static final String HOST = "asmau.org";
    static final String NAVY = "#0c1530";
    static final int MIC = 7;

    WebView web;
    FrameLayout root;
    View fullView;
    WebChromeClient.CustomViewCallback fullCallback;
    PermissionRequest pendingMic;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor(NAVY));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor(NAVY));
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        hideBars();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);           // localStorage: the family code, the child's place, voice, language
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        String ver = "";
        try { ver = "/" + getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { }
        s.setUserAgentString(s.getUserAgentString() + " AsmauApp/android" + ver);   // the site shows "App <version>"
        CookieManager.getInstance().setAcceptCookie(true);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (ours(u)) return false;
                leave(u);
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                // Only when the page itself cannot load (first start without internet). Games already opened
                // work offline: the site's service worker serves them.
                if (!r.isForMainFrame()) return;
                v.loadDataWithBaseURL(null,
                    "<html><head><meta name='viewport' content='width=device-width,initial-scale=1'></head>"
                    + "<body style='margin:0;background:" + NAVY + ";color:#fdf6e8;font:22px sans-serif;"
                    + "display:flex;align-items:center;justify-content:center;height:100vh;text-align:center'>"
                    + "<div>Asmau needs the internet the first time.<br><br>"
                    + "<button style='font:700 22px sans-serif;padding:14px 30px;border:0;border-radius:16px;"
                    + "background:#f5a524;color:#2b1a05' onclick=\"location.href='" + START_URL + "'\">"
                    + "Try again</button></div></body></html>",
                    "text/html", "utf-8", null);
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest req) {
                // Only the microphone, only for our own pages: a parent recording the story in their own voice.
                boolean mic = false;
                for (String res : req.getResources())
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) mic = true;
                if (!mic || !ours(req.getOrigin())) { req.deny(); return; }
                if (Build.VERSION.SDK_INT < 23
                        || checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    req.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    pendingMic = req;
                    requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, MIC);
                }
            }

            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) {
                fullView = view;
                fullCallback = cb;
                root.addView(view, new FrameLayout.LayoutParams(-1, -1));
            }

            @Override
            public void onHideCustomView() {
                if (fullView != null) { root.removeView(fullView); fullView = null; }
                if (fullCallback != null) { fullCallback.onCustomViewHidden(); fullCallback = null; }
            }
        });

        if (state != null) web.restoreState(state);
        else web.loadUrl(START_URL);
    }

    static boolean ours(Uri u) {
        if (u == null) return false;
        String h = u.getHost();
        return "https".equals(u.getScheme()) && h != null && (h.equals(HOST) || h.endsWith("." + HOST));
    }

    // A link that leaves Asmau. The site has already asked a grown-up (shared/gate.js), so open it outside the app,
    // in the device's browser or mail app. Never inside the app.
    void leave(Uri u) {
        String sch = u.getScheme();
        if (!"https".equals(sch) && !"http".equals(sch) && !"mailto".equals(sch)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "There is no app on this device to open that link.", Toast.LENGTH_LONG).show();
        }
    }

    @SuppressWarnings("deprecation")
    void hideBars() {
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        w.getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) hideBars(); }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code != MIC || pendingMic == null) return;
        if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED)
            pendingMic.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else pendingMic.deny();
        pendingMic = null;
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (fullView != null) { web.getWebChromeClient().onHideCustomView(); return; }
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
