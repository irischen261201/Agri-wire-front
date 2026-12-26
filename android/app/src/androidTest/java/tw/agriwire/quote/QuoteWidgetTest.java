package tw.agriwire.quote;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class QuoteWidgetTest {

    private static final String TIMELINE =
        "[{\"from\":\"2026-12-26\",\"title\":\"再 1 天就要報價\",\"body\":\"報價前，先看會不會賠。\",\"count\":2}," +
        "{\"from\":\"2026-12-28\",\"title\":\"目前沒有新消息\",\"body\":\"下次報價日 1 月 27 日\",\"count\":0}]";

    private final Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();

    private static Date at(String time) throws Exception {
        return new SimpleDateFormat("yyyy-MM-dd HH:mm Z", Locale.US).parse(time + " +0800");
    }

    @Test
    public void picksTheEntryForTodayInTaipei() throws Exception {
        assertNull(QuoteWidget.current(TIMELINE, at("2026-12-25 23:59")));
        assertEquals(2, QuoteWidget.current(TIMELINE, at("2026-12-26 00:01")).getInt("count"));
        assertEquals(2, QuoteWidget.current(TIMELINE, at("2026-12-27 23:59")).getInt("count"));
        assertEquals(0, QuoteWidget.current(TIMELINE, at("2026-12-28 00:01")).getInt("count"));
        assertNull(QuoteWidget.current("not json", new Date()));
    }

    @Test
    public void showsNoticesAndGoesQuiet() throws Exception {
        QuoteWidget.save(context, TIMELINE);
        View busy = draw("widget-notice.png", at("2026-12-26 12:00"));
        assertEquals("再 1 天就要報價", ((TextView) busy.findViewById(R.id.widget_title)).getText().toString());
        assertEquals(View.VISIBLE, busy.findViewById(R.id.widget_count).getVisibility());

        View quiet = draw("widget-quiet.png", at("2026-12-28 12:00"));
        assertEquals("下次報價日 1 月 27 日", ((TextView) quiet.findViewById(R.id.widget_body)).getText().toString());
        assertEquals(View.GONE, quiet.findViewById(R.id.widget_count).getVisibility());
    }

    /** 照 4x2 格的大小畫出來並存檔，方便用眼睛檢查 */
    private View draw(String name, Date now) throws Exception {
        View[] result = new View[1];
        InstrumentationRegistry.getInstrumentation().runOnMainSync(() -> result[0] = QuoteWidget.render(context, now).apply(context, new FrameLayout(context)));
        View view = result[0];
        float density = context.getResources().getDisplayMetrics().density;
        int width = Math.round(320 * density);
        int height = Math.round(150 * density);
        view.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY));
        view.layout(0, 0, width, height);
        Bitmap bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888);
        view.draw(new Canvas(bitmap));
        try (FileOutputStream out = new FileOutputStream(new File(context.getFilesDir(), name))) {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        }
        return view;
    }
}
