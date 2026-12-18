package com.turkgundizimi.uygulama;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Rational;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import java.util.ArrayList;
import java.util.List;

public class MainActivity extends AppCompatActivity {

    private WebView webView;
    private boolean pipModundaydi = false;
    private ValueCallback<Uri[]> dosyaSecimGeriCagirim;

    private final BroadcastReceiver konumAlici = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            double lat = intent.getDoubleExtra("lat", 0);
            double lng = intent.getDoubleExtra("lng", 0);
            double ele = intent.getDoubleExtra("ele", 0);
            float hiz = intent.getFloatExtra("hiz", 0);
            float yon = intent.getFloatExtra("yon", 0);
            String js = "window.androidKonumGuncelle && window.androidKonumGuncelle("
                + lat + "," + lng + "," + ele + "," + hiz + "," + yon + ");";
            if (webView != null) {
                webView.post(() -> webView.evaluateJavascript(js, null));
            }
        }
    };

    private final ActivityResultLauncher<Uri> klasorSecici =
        registerForActivityResult(new ActivityResultContracts.OpenDocumentTree(), uri -> {
            if (uri != null) {
                try {
                    getContentResolver().takePersistableUriPermission(
                        uri,
                        Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    );
                } catch (Exception ignored) {}
                String guvenliYol = uri.toString().replace("'", "");
                webView.post(() -> webView.evaluateJavascript(
                    "if(window._androidKayitYeriSecildi){window._androidKayitYeriSecildi('" + guvenliYol + "');}",
                    null
                ));
            }
        });

    private final ActivityResultLauncher<Intent> dosyaSecici =
        registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (dosyaSecimGeriCagirim == null) return;
            Uri[] sonuclar = null;
            if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                Uri dataUri = result.getData().getData();
                if (dataUri != null) {
                    sonuclar = new Uri[]{ dataUri };
                }
            }
            dosyaSecimGeriCagirim.onReceiveValue(sonuclar);
            dosyaSecimGeriCagirim = null;
        });

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        gerekliIzinleriIste();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings ayarlar = webView.getSettings();
        ayarlar.setJavaScriptEnabled(true);
        ayarlar.setDomStorageEnabled(true);
        ayarlar.setDatabaseEnabled(true);
        ayarlar.setGeolocationEnabled(true);
        ayarlar.setMediaPlaybackRequiresUserGesture(false);
        ayarlar.setAllowFileAccess(true);
        ayarlar.setAllowFileAccessFromFileURLs(true);
        ayarlar.setAllowUniversalAccessFromFileURLs(true);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, true, false);
            }

            @Override
            public boolean onShowFileChooser(WebView wv, ValueCallback<Uri[]> filePathCallback, FileChooserParams params) {
                if (dosyaSecimGeriCagirim != null) {
                    dosyaSecimGeriCagirim.onReceiveValue(null);
                }
                dosyaSecimGeriCagirim = filePathCallback;
                try {
                    Intent i = params.createIntent();
                    dosyaSecici.launch(i);
                    return true;
                } catch (Exception e) {
                    dosyaSecimGeriCagirim = null;
                    return false;
                }
            }
        });

        webView.addJavascriptInterface(new AndroidKopru(this, webView), "AndroidKopru");
        webView.loadUrl("file:///android_asset/www/index.html");

        IntentFilter filtre = new IntentFilter("com.turkgundizimi.KONUM_GUNCELLE");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(konumAlici, filtre, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(konumAlici, filtre);
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (webView != null) {
                    webView.evaluateJavascript(
                        "(function(){return window.androidGeriTusu ? window.androidGeriTusu() : 'CIK';})()",
                        deger -> {
                            if (deger != null && deger.contains("CIK")) {
                                finish();
                            }
                        }
                    );
                } else {
                    finish();
                }
            }
        });
    }

    private void gerekliIzinleriIste() {
        List<String> eksik = new ArrayList<>();
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED) {
            eksik.add(Manifest.permission.ACCESS_FINE_LOCATION);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            eksik.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        if (!eksik.isEmpty()) {
            ActivityCompat.requestPermissions(this, eksik.toArray(new String[0]), 101);
        }
    }

    @Override
    protected void onDestroy() {
        try { unregisterReceiver(konumAlici); } catch (Exception ignored) {}
        super.onDestroy();
    }

    public void kayitKlasoruSeciminiAc() {
        klasorSecici.launch(null);
    }

    public void kucukPencereyeGec() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            PictureInPictureParams params = new PictureInPictureParams.Builder()
                .setAspectRatio(new Rational(16, 9))
                .build();
            enterPictureInPictureMode(params);
        }
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        if (isInPictureInPictureMode) {
            pipModundaydi = true;
        } else if (pipModundaydi) {
            pipModundaydi = false;
            webView.post(() -> webView.evaluateJavascript("window.androidAnaEkranaDon && window.androidAnaEkranaDon();", null));
        }
    }
}
