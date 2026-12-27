package tw.agriwire.quote;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 手機重新開機或 App 更新後，恢復原本開著的懸浮圖示。 */
public class FloatingStarter extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) FloatingService.startIfEnabled(context);
    }
}
