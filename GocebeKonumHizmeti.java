package com.turkgundizimi.uygulama;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.IBinder;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

public class GocebeKonumHizmeti extends Service implements LocationListener {
    private static final String KANAL_ID = "turk_gundizimi_gocebe";
    private LocationManager konumYonetici;

    @Override
    public void onCreate() {
        super.onCreate();
        bildirimKanaliKur();
        Notification bildirim = new Notification.Builder(this, KANAL_ID)
            .setContentTitle("TÜRK GÜNDİZİMİ • KKS GÖÇEBE")
            .setContentText("EKRAN KAPALIYKEN KONUM VE EĞİM KAYDEDİLİYOR")
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(1042, bildirim, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(1042, bildirim);
        }

        konumYonetici = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        try {
            if (konumYonetici != null) {
                konumYonetici.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2500L, 3f, this);
            }
        } catch (SecurityException ignored) {
        }
    }

    private void bildirimKanaliKur() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel kanal = new NotificationChannel(
                KANAL_ID, "Türk Gündizimi Konum Kaydı", NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(kanal);
        }
    }

    @Override
    public void onLocationChanged(@NonNull Location loc) {
        Intent yayin = new Intent("com.turkgundizimi.KONUM_GUNCELLE");
        yayin.setPackage(getPackageName());
        yayin.putExtra("lat", loc.getLatitude());
        yayin.putExtra("lng", loc.getLongitude());
        yayin.putExtra("ele", loc.getAltitude());
        yayin.putExtra("hiz", loc.getSpeed() * 3.6f);
        yayin.putExtra("yon", loc.getBearing());
        sendBroadcast(yayin);
    }

    @Override
    public void onDestroy() {
        if (konumYonetici != null) {
            konumYonetici.removeUpdates(this);
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
