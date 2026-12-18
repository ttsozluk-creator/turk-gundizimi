package com.turkgundizimi.uygulama;

import android.content.Context;
import android.content.Intent;
import android.media.AudioManager;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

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
}
