package tw.agriwire.quote;

import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

/** App 內「桌面懸浮工具」開關。 */
@CapacitorPlugin(name = "FloatingTool")
public class FloatingToolPlugin extends Plugin {

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(state());
    }

    /** 還沒有「顯示在其他應用程式上層」權限時，先打開系統設定頁 */
    @PluginMethod
    public void enable(PluginCall call) {
        if (Settings.canDrawOverlays(getContext())) {
            FloatingService.setEnabled(getContext(), true);
            call.resolve(state());
            return;
        }
        Uri app = Uri.parse("package:" + getContext().getPackageName());
        startActivityForResult(call, new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, app), "permissionResult");
    }

    @ActivityCallback
    private void permissionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (Settings.canDrawOverlays(getContext())) FloatingService.setEnabled(getContext(), true);
        call.resolve(state());
    }

    @PluginMethod
    public void disable(PluginCall call) {
        FloatingService.setEnabled(getContext(), false);
        call.resolve(state());
    }

    private JSObject state() {
        boolean allowed = Settings.canDrawOverlays(getContext());
        return new JSObject().put("allowed", allowed).put("on", allowed && FloatingService.isEnabled(getContext()));
    }
}
