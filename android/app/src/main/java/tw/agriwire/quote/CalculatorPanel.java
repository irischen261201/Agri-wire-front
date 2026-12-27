package tw.agriwire.quote;

import android.content.Context;
import android.view.HapticFeedbackConstants;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;

/** 點懸浮圖示後打開的面板：計算機，下面同時顯示公斤、台斤、兩。 */
class CalculatorPanel {

    private static final int[] UNIT_ROWS = { R.id.unit_kg, R.id.unit_catty, R.id.unit_tael };
    private static final int[] UNIT_NAMES = { R.string.unit_kg, R.string.unit_catty, R.string.unit_tael };

    final View view;
    private final Calculator calculator;

    CalculatorPanel(Context context, Calculator calculator) {
        this.calculator = calculator;
        view = LayoutInflater.from(context).inflate(R.layout.floating_panel, null);
        bindKeys((ViewGroup) view.findViewById(R.id.panel_keys));
        Calculator.Unit[] units = Calculator.Unit.values();
        for (int i = 0; i < units.length; i++) {
            Calculator.Unit unit = units[i];
            view.findViewById(UNIT_ROWS[i]).setOnClickListener((v) -> {
                calculator.unit = unit;
                refresh();
            });
        }
        refresh();
    }

    private void bindKeys(ViewGroup group) {
        for (int i = 0; i < group.getChildCount(); i++) {
            View child = group.getChildAt(i);
            if (child instanceof ViewGroup) {
                bindKeys((ViewGroup) child);
            } else {
                child.setOnClickListener((v) -> {
                    v.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP);
                    calculator.press(((TextView) v).getText().toString());
                    refresh();
                });
            }
        }
    }

    private void refresh() {
        Context context = view.getContext();
        String text = calculator.text();
        ((TextView) view.findViewById(R.id.panel_expression)).setText(text.isEmpty() ? "0" : text);
        ((TextView) view.findViewById(R.id.panel_result)).setText("= " + Calculator.show(calculator.value(), 6));
        Calculator.Unit[] units = Calculator.Unit.values();
        for (int i = 0; i < units.length; i++) {
            TextView row = view.findViewById(UNIT_ROWS[i]);
            boolean selected = units[i] == calculator.unit;
            row.setText(Calculator.showWeight(calculator.in(units[i])) + "\n" + context.getString(UNIT_NAMES[i]));
            row.setSelected(selected);
            row.setTextColor(context.getColor(selected ? android.R.color.white : R.color.widget_ink));
        }
    }
}
