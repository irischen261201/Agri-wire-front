package tw.agriwire.quote;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(QuoteWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
