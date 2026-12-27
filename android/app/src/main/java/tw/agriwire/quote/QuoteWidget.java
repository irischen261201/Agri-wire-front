package tw.agriwire.quote;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 桌面小工具：有消息時顯示標題和則數，沒有消息時只顯示下次報價日。 */
public class QuoteWidget extends AppWidgetProvider {

    private static final String STORE = "quote_widget";
    private static final String TIMELINE = "timeline";

    static void save(Context context, String timeline) {
        context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString(TIMELINE, timeline).apply();
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        manager.updateAppWidget(new ComponentName(context, QuoteWidget.class), render(context, new Date()));
        FloatingService.contentChanged();
    }

    /** 今天要顯示的內容 */
    static JSONObject current(Context context, Date now) {
        return current(context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(TIMELINE, "[]"), now);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, render(context, new Date()));
    }

    /** 取今天（臺北日期）適用的那一筆；內容由 src/data/plan.ts 產生。 */
    static JSONObject current(String timeline, Date now) {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        format.setTimeZone(TimeZone.getTimeZone("Asia/Taipei"));
        String today = format.format(now);
        JSONObject found = null;
        try {
            JSONArray items = new JSONArray(timeline);
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.getJSONObject(i);
                if (item.getString("from").compareTo(today) > 0) break;
                found = item;
            }
        } catch (JSONException e) {
            return null;
        }
        return found;
    }

    static RemoteViews render(Context context, Date now) {
        JSONObject state = current(context, now);
        int count = state == null ? 0 : state.optInt("count");

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.quote_widget);
        views.setTextViewText(R.id.widget_title, state == null ? context.getString(R.string.widget_empty_title) : state.optString("title"));
        views.setTextViewText(R.id.widget_body, state == null ? context.getString(R.string.widget_empty_body) : state.optString("body"));
        views.setTextViewText(R.id.widget_count, String.valueOf(count));
        views.setViewVisibility(R.id.widget_count, count > 0 ? View.VISIBLE : View.GONE);
        views.setOnClickPendingIntent(R.id.widget_message, open(context, count > 0 ? "notices" : "reminder"));
        views.setOnClickPendingIntent(R.id.widget_check, open(context, "quote-check"));
        views.setOnClickPendingIntent(R.id.widget_setting, open(context, "reminder"));
        return views;
    }

    private static PendingIntent open(Context context, String page) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("agriwire://" + page), context, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
