package com.turkgundizimi.uygulama;

import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class AndroidKopru {
    private final MainActivity etkinlik;
    private final WebView webView;

    public AndroidKopru(MainActivity etkinlik, WebView webView) {
        this.etkinlik = etkinlik;
        this.webView = webView;
    }

    @JavascriptInterface
    public void sistemiTamSesYap() {
        AudioManager am = (AudioManager) etkinlik.getSystemService(Context.AUDIO_SERVICE);
        if (am != null) {
            int enYuksek = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
            int mevcut = am.getStreamVolume(AudioManager.STREAM_MUSIC);
            if (mevcut == 0) {
                am.setStreamVolume(AudioManager.STREAM_MUSIC, enYuksek, 0);
            }
        }
    }

    @JavascriptInterface
    public void kucukPencereAc() {
        etkinlik.runOnUiThread(etkinlik::kucukPencereyeGec);
    }

    @JavascriptInterface
    public void kayitKlasoruSec() {
        etkinlik.runOnUiThread(etkinlik::kayitKlasoruSeciminiAc);
    }

    @JavascriptInterface
    public void arkaPlanKonumBaslat() {
        Intent i = new Intent(etkinlik, GocebeKonumHizmeti.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            etkinlik.startForegroundService(i);
        } else {
            etkinlik.startService(i);
        }
    }

    @JavascriptInterface
    public void arkaPlanKonumDurdur() {
        Intent i = new Intent(etkinlik, GocebeKonumHizmeti.class);
        etkinlik.stopService(i);
    }

    @JavascriptInterface
    public void pilAyariniAc(String marka) {
        etkinlik.runOnUiThread(() -> PilYonetici.pilAyarEkraniniAc(etkinlik, marka));
    }

    @JavascriptInterface
    public boolean dosyaKaydet(String dosyaAdi, String base64Veri, String mime) {
        try {
            byte[] baytlar = Base64.decode(base64Veri, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.Downloads.DISPLAY_NAME, dosyaAdi);
                cv.put(MediaStore.Downloads.MIME_TYPE, mime != null ? mime : "application/octet-stream");
                cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/TurkGundizimi");
                Uri uri = etkinlik.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri != null) {
                    try (OutputStream os = etkinlik.getContentResolver().openOutputStream(uri)) {
                        if (os != null) os.write(baytlar);
                    }
                    return true;
                }
            } else {
                File klasor = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "TurkGundizimi");
                if (!klasor.exists()) klasor.mkdirs();
                File f = new File(klasor, dosyaAdi);
                try (FileOutputStream fos = new FileOutputStream(f)) {
                    fos.write(baytlar);
                }
                return true;
            }
        } catch (Exception ignored) {
        }
        return false;
    }
}
