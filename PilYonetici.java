package com.turkgundizimi.uygulama;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;

public class PilYonetici {

    public static void pilAyarEkraniniAc(Context ctx, String marka) {
        try {
            if ("HONOR".equalsIgnoreCase(marka)) {
                Intent i = new Intent();
                i.setComponent(new ComponentName(
                    "com.huawei.systemmanager",
                    "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"
                ));
                ctx.startActivity(i);
                return;
            }
            if ("SAMSUNG".equalsIgnoreCase(marka)) {
                Intent i = new Intent();
                i.setComponent(new ComponentName(
                    "com.samsung.android.lool",
                    "com.samsung.android.sm.battery.ui.BatteryActivity"
                ));
                ctx.startActivity(i);
                return;
            }
        } catch (Exception ignored) {
        }
        try {
            Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            i.setData(Uri.parse("package:" + ctx.getPackageName()));
            ctx.startActivity(i);
        } catch (Exception e) {
            Intent genel = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            ctx.startActivity(genel);
        }
    }
}
