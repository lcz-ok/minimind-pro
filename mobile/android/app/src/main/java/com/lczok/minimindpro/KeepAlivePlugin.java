package com.lczok.minimindpro;

import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 打开各手机厂商的后台运行、自启动与电池优化设置。 */
@CapacitorPlugin(name = "KeepAlive")
public class KeepAlivePlugin extends Plugin {
    @PluginMethod
    public void getStatus(PluginCall call) {
        call.resolve(status(false));
    }

    @PluginMethod
    public void requestBatteryOptimization(PluginCall call) {
        if (batteryOptimizationIgnored()) {
            call.resolve(status(false));
            return;
        }
        boolean opened = false;
        try {
            Intent intent = new Intent(
                Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                Uri.parse("package:" + getContext().getPackageName())
            );
            getActivity().startActivity(intent);
            opened = true;
        } catch (ActivityNotFoundException | SecurityException ignored) {
            opened = openBatterySettings();
        }
        call.resolve(status(opened));
    }

    @PluginMethod
    public void openAutoStart(PluginCall call) {
        boolean opened = false;
        String[][] activities = {
            {"com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity"},
            {"com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
            {"com.hihonor.systemmanager", "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity"},
            {"com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity"},
            {"com.coloros.safecenter", "com.coloros.safecenter.startupapp.StartupAppListActivity"},
            {"com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity"},
            {"com.oneplus.security", "com.oneplus.security.chainlaunch.ChainLaunchAppListActivity"},
            {"com.meizu.safe", "com.meizu.safe.permission.SmartBGActivity"}
        };
        for (String[] item : activities) {
            try {
                Intent intent = new Intent();
                intent.setComponent(new ComponentName(item[0], item[1]));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                opened = true;
                break;
            } catch (ActivityNotFoundException | SecurityException ignored) {
                // 尝试下一个厂商入口。
            }
        }
        if (!opened) {
            opened = openAppDetails();
        }
        call.resolve(status(opened));
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        call.resolve(status(openAppDetails()));
    }

    @PluginMethod
    public void hasTermux(PluginCall call) {
        boolean installed = false;
        try {
            getContext().getPackageManager().getPackageInfo("com.termux", 0);
            installed = true;
        } catch (Exception ignored) {
            installed = false;
        }
        JSObject result = new JSObject();
        result.put("installed", installed);
        call.resolve(result);
    }

    @PluginMethod
    public void openExternal(PluginCall call) {
        String url = call.getString("url");
        JSObject result = new JSObject();
        boolean opened = false;
        if (url != null && (url.startsWith("https://") || url.startsWith("http://"))) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
                opened = true;
            } catch (ActivityNotFoundException | SecurityException ignored) {
                opened = false;
            }
        }
        result.put("opened", opened);
        call.resolve(result);
    }

    private boolean openBatterySettings() {
        try {
            getActivity().startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            return true;
        } catch (ActivityNotFoundException | SecurityException ignored) {
            return openAppDetails();
        }
    }

    private boolean openAppDetails() {
        try {
            Intent intent = new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + getContext().getPackageName())
            );
            getActivity().startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException ignored) {
            return false;
        }
    }

    private boolean batteryOptimizationIgnored() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return true;
        }
        PowerManager manager = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        return manager != null && manager.isIgnoringBatteryOptimizations(getContext().getPackageName());
    }

    private JSObject status(boolean opened) {
        JSObject result = new JSObject();
        result.put("opened", opened);
        result.put("batteryOptimizationIgnored", batteryOptimizationIgnored());
        result.put("manufacturer", Build.MANUFACTURER);
        result.put("model", Build.MODEL);
        return result;
    }
}
