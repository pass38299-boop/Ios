package app.liquios.launcher;

import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.os.BatteryManager;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.InputStreamReader;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

import rikka.shizuku.Shizuku;

@CapacitorPlugin(name = "ShizukuBridge")
public class ShizukuBridgePlugin extends Plugin {
    private static final int SHIZUKU_PERMISSION_REQUEST_CODE = 2701;
    private static final String SHIZUKU_PKG = "moe.shizuku.privileged.api";
    private PluginCall pendingPermissionCall;

    private final Shizuku.OnRequestPermissionResultListener permissionListener =
        (requestCode, grantResult) -> {
            if (requestCode == SHIZUKU_PERMISSION_REQUEST_CODE && pendingPermissionCall != null) {
                boolean granted = grantResult == PackageManager.PERMISSION_GRANTED;
                JSObject result = new JSObject();
                result.put("granted", granted);
                pendingPermissionCall.resolve(result);
                pendingPermissionCall = null;
            }
        };

    @Override
    public void load() {
        super.load();
        try {
            Shizuku.addRequestPermissionResultListener(permissionListener);
        } catch (Throwable ignored) {
            // Binder listener can attach safely once Shizuku starts
        }
    }

    @Override
    protected void handleOnDestroy() {
        try {
            Shizuku.removeRequestPermissionResultListener(permissionListener);
        } catch (Throwable ignored) {
        }
        super.handleOnDestroy();
    }

    private boolean isShizukuInstalled() {
        try {
            getContext().getPackageManager().getPackageInfo(SHIZUKU_PKG, 0);
            return true;
        } catch (Throwable t) {
            return false;
        }
    }

    private boolean isShizukuRunning() {
        try {
            return Shizuku.pingBinder();
        } catch (Throwable t) {
            return false;
        }
    }

    private boolean hasShizukuPermission() {
        try {
            if (!isShizukuRunning()) return false;
            return Shizuku.checkSelfPermission() == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    private boolean isDefaultHomeLauncher() {
        try {
            Intent intent = new Intent(Intent.ACTION_MAIN);
            intent.addCategory(Intent.CATEGORY_HOME);
            ResolveInfo info = getContext().getPackageManager()
                .resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY);
            if (info == null || info.activityInfo == null) return false;
            return getContext().getPackageName().equals(info.activityInfo.packageName);
        } catch (Throwable t) {
            return false;
        }
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        JSObject res = new JSObject();
        boolean installed = isShizukuInstalled();
        boolean running = isShizukuRunning();
        boolean granted = running && hasShizukuPermission();

        res.put("isNative", true);
        res.put("shizukuInstalled", installed);
        res.put("shizukuRunning", running);
        res.put("permissionGranted", granted);
        res.put("isDefaultLauncher", isDefaultHomeLauncher());
        res.put("packageName", getContext().getPackageName());
        res.put("deviceModel", Build.MANUFACTURER + " " + Build.MODEL);
        res.put("androidVersion", Build.VERSION.RELEASE);
        res.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(res);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (!isShizukuRunning()) {
            JSObject res = new JSObject();
            res.put("granted", false);
            res.put("reason", isShizukuInstalled() ? "not_running" : "not_installed");
            call.resolve(res);
            return;
        }

        if (hasShizukuPermission()) {
            JSObject res = new JSObject();
            res.put("granted", true);
            call.resolve(res);
            return;
        }

        try {
            pendingPermissionCall = call;
            Shizuku.requestPermission(SHIZUKU_PERMISSION_REQUEST_CODE);
        } catch (Throwable t) {
            pendingPermissionCall = null;
            call.reject("Failed to request Shizuku permission: " + t.getMessage());
        }
    }

    @PluginMethod
    public void openShizukuApp(PluginCall call) {
        try {
            Intent launch = getContext().getPackageManager().getLaunchIntentForPackage(SHIZUKU_PKG);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(launch);
                JSObject res = new JSObject();
                res.put("opened", true);
                call.resolve(res);
            } else {
                JSObject res = new JSObject();
                res.put("opened", false);
                call.resolve(res);
            }
        } catch (Throwable t) {
            call.reject("Could not open Shizuku: " + t.getMessage());
        }
    }

    @PluginMethod
    public void execCommand(PluginCall call) {
        String command = call.getString("command", "");
        if (command == null || command.trim().isEmpty()) {
            call.reject("Command is empty");
            return;
        }

        if (!isShizukuRunning()) {
            call.reject("Shizuku service is not running. Start Shizuku via Wireless Debugging first.");
            return;
        }
        if (!hasShizukuPermission()) {
            call.reject("Shizuku permission not granted yet. Tap Grant Shizuku Permission first.");
            return;
        }

        new Thread(() -> {
            try {
                Method newProcessMethod = Shizuku.class.getDeclaredMethod(
                    "newProcess",
                    String[].class,
                    String[].class,
                    String.class
                );
                newProcessMethod.setAccessible(true);
                Process process = (Process) newProcessMethod.invoke(
                    null,
                    new String[]{"sh", "-c", command},
                    null,
                    null
                );

                StringBuilder stdout = new StringBuilder();
                StringBuilder stderr = new StringBuilder();

                try (BufferedReader outReader = new BufferedReader(
                    new InputStreamReader(process.getInputStream()))) {
                    String line;
                    while ((line = outReader.readLine()) != null) {
                        if (stdout.length() > 0) stdout.append("\n");
                        stdout.append(line);
                    }
                }
                try (BufferedReader errReader = new BufferedReader(
                    new InputStreamReader(process.getErrorStream()))) {
                    String line;
                    while ((line = errReader.readLine()) != null) {
                        if (stderr.length() > 0) stderr.append("\n");
                        stderr.append(line);
                    }
                }

                int exitCode = process.waitFor();
                JSObject res = new JSObject();
                res.put("exitCode", exitCode);
                res.put("stdout", stdout.toString());
                res.put("stderr", stderr.toString());
                call.resolve(res);
            } catch (Throwable t) {
                call.reject("Shizuku exec failed: " + t.getMessage());
            }
        }).start();
    }

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        new Thread(() -> {
            try {
                PackageManager pm = getContext().getPackageManager();
                Intent mainIntent = new Intent(Intent.ACTION_MAIN, null);
                mainIntent.addCategory(Intent.CATEGORY_LAUNCHER);

                List<ResolveInfo> resolved = pm.queryIntentActivities(mainIntent, 0);
                String selfPkg = getContext().getPackageName();

                List<JSObject> items = new ArrayList<>();
                for (ResolveInfo ri : resolved) {
                    if (ri.activityInfo == null) continue;
                    String pkg = ri.activityInfo.packageName;
                    if (pkg.equals(selfPkg)) continue;

                    CharSequence labelSeq = ri.loadLabel(pm);
                    String label = labelSeq != null ? labelSeq.toString() : pkg;

                    JSObject obj = new JSObject();
                    obj.put("packageName", pkg);
                    obj.put("label", label);
                    obj.put("isSystem", (ri.activityInfo.applicationInfo.flags & ApplicationInfo.FLAG_SYSTEM) != 0);

                    try {
                        Drawable icon = ri.loadIcon(pm);
                        String base64 = drawableToBase64(icon, 96);
                        if (base64 != null) {
                            obj.put("iconDataUrl", "data:image/png;base64," + base64);
                        }
                    } catch (Throwable ignored) {
                    }
                    items.add(obj);
                }

                Collections.sort(items, Comparator.comparing(o -> o.getString("label", "").toLowerCase()));

                JSArray arr = new JSArray();
                for (JSObject o : items) {
                    arr.put(o);
                }
                JSObject res = new JSObject();
                res.put("apps", arr);
                call.resolve(res);
            } catch (Throwable t) {
                call.reject("Failed to list installed apps: " + t.getMessage());
            }
        }).start();
    }

    private String drawableToBase64(Drawable drawable, int targetSize) {
        Bitmap bitmap;
        if (drawable instanceof BitmapDrawable && ((BitmapDrawable) drawable).getBitmap() != null) {
            Bitmap src = ((BitmapDrawable) drawable).getBitmap();
            bitmap = Bitmap.createScaledBitmap(src, targetSize, targetSize, true);
        } else {
            bitmap = Bitmap.createBitmap(targetSize, targetSize, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bitmap);
            drawable.setBounds(0, 0, canvas.getWidth(), canvas.getHeight());
            drawable.draw(canvas);
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bitmap.compress(Bitmap.CompressFormat.PNG, 85, out);
        return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        String pkg = call.getString("packageName", "");
        if (pkg == null || pkg.isEmpty()) {
            call.reject("Missing packageName");
            return;
        }
        try {
            Intent intent = getContext().getPackageManager().getLaunchIntentForPackage(pkg);
            if (intent == null) {
                call.reject("App cannot be launched: " + pkg);
                return;
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject res = new JSObject();
            res.put("launched", true);
            call.resolve(res);
        } catch (Throwable t) {
            call.reject("Failed to launch app: " + t.getMessage());
        }
    }

    @PluginMethod
    public void openDefaultHomePicker(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_HOME_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Throwable t) {
            try {
                Intent fallback = new Intent(Settings.ACTION_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
                JSObject res = new JSObject();
                res.put("opened", true);
                call.resolve(res);
            } catch (Throwable err) {
                call.reject("Could not open Home Settings: " + err.getMessage());
            }
        }
    }

    @PluginMethod
    public void openSystemSettings(PluginCall call) {
        String panel = call.getString("panel", "settings");
        String action = Settings.ACTION_SETTINGS;
        if ("wifi".equals(panel)) action = Settings.ACTION_WIFI_SETTINGS;
        else if ("bluetooth".equals(panel)) action = Settings.ACTION_BLUETOOTH_SETTINGS;
        else if ("display".equals(panel)) action = Settings.ACTION_DISPLAY_SETTINGS;
        else if ("developer".equals(panel)) action = Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS;

        try {
            Intent intent = new Intent(action);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject res = new JSObject();
            res.put("opened", true);
            call.resolve(res);
        } catch (Throwable t) {
            call.reject("Could not open settings panel: " + t.getMessage());
        }
    }

    @PluginMethod
    public void getBatteryStatus(PluginCall call) {
        try {
            Context ctx = getContext();
            Intent status = ctx.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            int level = status != null ? status.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) : -1;
            int scale = status != null ? status.getIntExtra(BatteryManager.EXTRA_SCALE, 100) : 100;
            int chargeStatus = status != null ? status.getIntExtra(BatteryManager.EXTRA_STATUS, -1) : -1;
            boolean charging = chargeStatus == BatteryManager.BATTERY_STATUS_CHARGING
                || chargeStatus == BatteryManager.BATTERY_STATUS_FULL;
            int pct = (level >= 0 && scale > 0) ? Math.round((level * 100f) / scale) : -1;

            JSObject res = new JSObject();
            res.put("percent", pct);
            res.put("charging", charging);
            call.resolve(res);
        } catch (Throwable t) {
            JSObject res = new JSObject();
            res.put("percent", -1);
            res.put("charging", false);
            call.resolve(res);
        }
    }
}
