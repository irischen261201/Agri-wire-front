package tw.agriwire.quote;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.content.res.Configuration;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowManager;
import android.widget.TextView;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import java.util.Date;
import org.json.JSONObject;

/** 離開 App 後浮在畫面上的圖示。可拖動，點開是計算機；使用者在 App、面板或通知都能關閉。 */
public class FloatingService extends Service {

    private static final String STORE = "floating";
    private static final String ENABLED = "enabled";
    private static final String CHANNEL = "floating";
    private static final String ACTION_OFF = "tw.agriwire.quote.FLOATING_OFF";
    private static final int NOTIFICATION = 7001;

    private static FloatingService instance;
    private static boolean appVisible;

    private final Calculator calculator = new Calculator();
    private WindowManager windows;
    private View bubble;
    private WindowManager.LayoutParams bubbleParams;
    private View panel;

    private static SharedPreferences store(Context context) {
        return context.getSharedPreferences(STORE, MODE_PRIVATE);
    }

    static boolean isEnabled(Context context) {
        return store(context).getBoolean(ENABLED, false);
    }

    static void setEnabled(Context context, boolean enabled) {
        store(context).edit().putBoolean(ENABLED, enabled).apply();
        if (enabled) startIfEnabled(context);
        else context.stopService(new Intent(context, FloatingService.class));
    }

    static void startIfEnabled(Context context) {
        if (!isEnabled(context) || !Settings.canDrawOverlays(context)) return;
        try {
            ContextCompat.startForegroundService(context, new Intent(context, FloatingService.class));
        } catch (RuntimeException e) {
            // 系統不允許在背景啟動時，下次打開 App 會再啟動
            Log.w("FloatingService", "start refused", e);
        }
    }

    /** App 在畫面上時收起圖示，離開後才出現 */
    static void setAppVisible(boolean visible) {
        appVisible = visible;
        if (instance != null) instance.refresh();
    }

    /** 提醒內容更新後，同步圖示上的數字 */
    static void contentChanged() {
        if (instance != null) instance.refresh();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        windows = (WindowManager) getSystemService(WINDOW_SERVICE);
        int type = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0;
        ServiceCompat.startForeground(this, NOTIFICATION, notification(), type);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_OFF.equals(intent.getAction())) {
            setEnabled(this, false);
            return START_NOT_STICKY;
        }
        if (!isEnabled(this) || !Settings.canDrawOverlays(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        refresh();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        closePanel();
        removeBubble();
        instance = null;
        super.onDestroy();
    }

    @Override
    public void onConfigurationChanged(Configuration config) {
        super.onConfigurationChanged(config);
        // 轉向後螢幕大小不同，重新放到邊緣
        if (bubble != null) snapToEdge();
    }

    private Notification notification() {
        getSystemService(NotificationManager.class)
            .createNotificationChannel(new NotificationChannel(CHANNEL, getString(R.string.floating_channel), NotificationManager.IMPORTANCE_MIN));
        PendingIntent off = PendingIntent.getService(this, 0, new Intent(this, FloatingService.class).setAction(ACTION_OFF), PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_quote)
            .setContentTitle(getString(R.string.floating_running))
            .setContentIntent(PendingIntent.getActivity(this, 1, page("reminder"), PendingIntent.FLAG_IMMUTABLE))
            .addAction(0, getString(R.string.floating_off), off)
            .setOngoing(true)
            .build();
    }

    private Intent page(String name) {
        return new Intent(Intent.ACTION_VIEW, Uri.parse("agriwire://" + name), this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private Point screen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            Rect bounds = windows.getMaximumWindowMetrics().getBounds();
            return new Point(bounds.width(), bounds.height());
        }
        DisplayMetrics metrics = new DisplayMetrics();
        windows.getDefaultDisplay().getRealMetrics(metrics);
        return new Point(metrics.widthPixels, metrics.heightPixels);
    }

    private WindowManager.LayoutParams params(int width, int height, String title) {
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            width,
            height,
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
            PixelFormat.TRANSLUCENT
        );
        params.setTitle(title);
        return params;
    }

    private void refresh() {
        if (appVisible) {
            closePanel();
            removeBubble();
            return;
        }
        if (panel != null) return;
        if (bubble == null) showBubble();
        if (bubble == null) return;
        JSONObject state = QuoteWidget.current(this, new Date());
        int count = state == null ? 0 : state.optInt("count");
        TextView badge = bubble.findViewById(R.id.bubble_count);
        badge.setText(String.valueOf(count));
        badge.setVisibility(count > 0 ? View.VISIBLE : View.GONE);
    }

    private boolean add(View view, WindowManager.LayoutParams params) {
        try {
            windows.addView(view, params);
            return true;
        } catch (RuntimeException e) {
            // 使用者在系統設定收回了權限
            Log.w("FloatingService", "overlay refused", e);
            stopSelf();
            return false;
        }
    }

    private void showBubble() {
        View view = LayoutInflater.from(this).inflate(R.layout.floating_bubble, null);
        if (bubbleParams == null) {
            bubbleParams = params(dp(64), dp(64), "agriwire-bubble");
            bubbleParams.gravity = Gravity.TOP | Gravity.START;
            Point screen = screen();
            bubbleParams.x = screen.x - bubbleParams.width;
            bubbleParams.y = screen.y * 2 / 5;
        }
        view.setOnTouchListener(new Drag());
        view.setOnClickListener((v) -> openPanel());
        if (add(view, bubbleParams)) bubble = view;
    }

    private void removeBubble() {
        if (bubble != null) windows.removeView(bubble);
        bubble = null;
    }

    private void snapToEdge() {
        Point screen = screen();
        bubbleParams.x = bubbleParams.x + bubbleParams.width / 2 < screen.x / 2 ? 0 : screen.x - bubbleParams.width;
        bubbleParams.y = Math.max(dp(40), Math.min(bubbleParams.y, screen.y - bubbleParams.height - dp(64)));
        windows.updateViewLayout(bubble, bubbleParams);
    }

    private void openPanel() {
        removeBubble();
        View view = new CalculatorPanel(this, calculator).view;
        view.findViewById(R.id.panel_close).setOnClickListener((v) -> collapse());
        view.findViewById(R.id.panel_open_app).setOnClickListener((v) -> {
            collapse();
            startActivity(page("quote-check"));
        });
        view.findViewById(R.id.panel_off).setOnClickListener((v) -> setEnabled(this, false));
        view.setOnTouchListener((v, event) -> {
            if (event.getAction() != MotionEvent.ACTION_OUTSIDE) return false;
            collapse();
            return true;
        });
        int width = Math.min(dp(320), screen().x - dp(24));
        WindowManager.LayoutParams params = params(width, WindowManager.LayoutParams.WRAP_CONTENT, "agriwire-panel");
        params.gravity = Gravity.CENTER;
        if (add(view, params)) panel = view;
    }

    private void closePanel() {
        if (panel != null) windows.removeView(panel);
        panel = null;
    }

    private void collapse() {
        closePanel();
        refresh();
    }

    /** 拖動圖示；移動很小時當作點一下 */
    private class Drag implements View.OnTouchListener {

        private final int slop = ViewConfiguration.get(FloatingService.this).getScaledTouchSlop();
        private float downX;
        private float downY;
        private int startX;
        private int startY;
        private boolean moved;

        @Override
        public boolean onTouch(View view, MotionEvent event) {
            float dx = event.getRawX() - downX;
            float dy = event.getRawY() - downY;
            switch (event.getAction()) {
                case MotionEvent.ACTION_DOWN:
                    downX = event.getRawX();
                    downY = event.getRawY();
                    startX = bubbleParams.x;
                    startY = bubbleParams.y;
                    moved = false;
                    return true;
                case MotionEvent.ACTION_MOVE:
                    if (!moved && Math.hypot(dx, dy) < slop) return true;
                    moved = true;
                    bubbleParams.x = startX + Math.round(dx);
                    bubbleParams.y = startY + Math.round(dy);
                    windows.updateViewLayout(view, bubbleParams);
                    return true;
                case MotionEvent.ACTION_UP:
                    if (moved) snapToEdge();
                    else view.performClick();
                    return true;
                case MotionEvent.ACTION_CANCEL:
                    if (moved) snapToEdge();
                    return true;
                default:
                    return false;
            }
        }
    }
}
