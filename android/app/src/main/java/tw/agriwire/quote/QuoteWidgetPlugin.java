package tw.agriwire.quote;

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
}
