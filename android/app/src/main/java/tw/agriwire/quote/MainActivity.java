package tw.agriwire.quote;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(QuoteWidgetPlugin.class);
        registerPlugin(FloatingToolPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    @Override
    public void onStart() {
        super.onStart();
        FloatingService.setAppVisible(true);
        FloatingService.startIfEnabled(this);
    }

    @Override
    public void onStop() {
        super.onStop();
        FloatingService.setAppVisible(false);
    }
}
