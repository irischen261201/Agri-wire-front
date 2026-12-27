package tw.agriwire.quote;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 網頁把未來一年的小工具內容交過來，存在手機裡。 */
@CapacitorPlugin(name = "QuoteWidget")
public class QuoteWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String timeline = call.getString("timeline");
        if (timeline == null) {
            call.reject("timeline is required");
            return;
        }
        QuoteWidget.save(getContext(), timeline);
        call.resolve();
    }

    /** supported：手機桌面能不能由 App 直接放小工具；placed：已經放了沒 */
    @PluginMethod
    public void status(PluginCall call) {
        AppWidgetManager manager = AppWidgetManager.getInstance(getContext());
        call.resolve(
            new JSObject()
                .put("supported", manager.isRequestPinAppWidgetSupported())
                .put("placed", manager.getAppWidgetIds(widget()).length > 0)
        );
    }

    /** 由系統跳出「加到主畫面」的確認 */
    @PluginMethod
    public void pin(PluginCall call) {
        if (AppWidgetManager.getInstance(getContext()).requestPinAppWidget(widget(), null, null)) call.resolve();
        else call.reject("launcher does not support pinning");
    }

    private ComponentName widget() {
        return new ComponentName(getContext(), QuoteWidget.class);
    }
}
