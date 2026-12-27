package tw.agriwire.quote;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** 懸浮工具的計算機與重量換算（不含畫面）。 */
class Calculator {

    /** 1 台斤＝16 兩＝0.6 公斤 */
    enum Unit {
        KG("1000"),
        CATTY("600"),
        TAEL("37.5");

        final BigDecimal grams;

        Unit(String grams) {
            this.grams = new BigDecimal(grams);
        }
    }

    private static final String OPERATORS = "+−×÷";
    private static final int MAX_LENGTH = 40;
    private static final int MAX_DIGITS = 10;

    private String text = "";
    private boolean finished = false;
    Unit unit = Unit.KG;

    String text() {
        return text;
    }

    void press(String key) {
        if (key.equals("C")) {
            text = "";
            finished = false;
        } else if (key.equals("⌫")) {
            if (!text.isEmpty()) text = text.substring(0, text.length() - 1);
            finished = false;
        } else if (key.equals("=")) {
            BigDecimal value = value();
            if (value == null || text.isEmpty()) return;
            text = plain(value, 6).replace('-', '−');
            finished = true;
        } else if (OPERATORS.contains(key)) {
            if (text.isEmpty() || text.equals("−")) return;
            if (endsWithOperator()) text = text.substring(0, text.length() - 1);
            if (text.length() < MAX_LENGTH) text += key;
            finished = false;
        } else {
            if (finished) text = "";
            finished = false;
            append(key);
        }
    }

    private void append(String key) {
        if (text.length() >= MAX_LENGTH) return;
        int start = text.length();
        while (start > 0 && OPERATORS.indexOf(text.charAt(start - 1)) < 0) start--;
        String number = text.substring(start);
        if (key.equals(".")) {
            if (number.contains(".")) return;
            text += number.isEmpty() ? "0." : ".";
            return;
        }
        if (number.replace(".", "").length() >= MAX_DIGITS) return;
        if (number.equals("0")) text = text.substring(0, start);
        text += key;
    }

    private boolean endsWithOperator() {
        return !text.isEmpty() && OPERATORS.indexOf(text.charAt(text.length() - 1)) >= 0;
    }

    /** 先乘除後加減。結尾多出的運算符號不計；除以 0 回傳 null。 */
    BigDecimal value() {
        String source = endsWithOperator() ? text.substring(0, text.length() - 1) : text;
        if (source.isEmpty()) return BigDecimal.ZERO;
        List<BigDecimal> terms = new ArrayList<>();
        int i = 0;
        char operator = '+';
        while (i < source.length()) {
            boolean negative = i == 0 && source.charAt(0) == '−';
            int end = negative ? 1 : i;
            while (end < source.length() && OPERATORS.indexOf(source.charAt(end)) < 0) end++;
            BigDecimal number = new BigDecimal(source.substring(negative ? 1 : i, end));
            if (negative) number = number.negate();
            int last = terms.size() - 1;
            switch (operator) {
                case '×':
                    terms.set(last, terms.get(last).multiply(number));
                    break;
                case '÷':
                    if (number.signum() == 0) return null;
                    terms.set(last, terms.get(last).divide(number, MathContext.DECIMAL64));
                    break;
                case '−':
                    terms.add(number.negate());
                    break;
                default:
                    terms.add(number);
            }
            if (end < source.length()) operator = source.charAt(end);
            i = end + 1;
        }
        BigDecimal sum = BigDecimal.ZERO;
        for (BigDecimal term : terms) sum = sum.add(term);
        return sum;
    }

    /** 目前的結果換成指定單位 */
    BigDecimal in(Unit target) {
        BigDecimal value = value();
        return value == null ? null : value.multiply(unit.grams).divide(target.grams, MathContext.DECIMAL64);
    }

    private static String plain(BigDecimal value, int decimals) {
        BigDecimal rounded = value.setScale(decimals, RoundingMode.HALF_UP);
        return rounded.signum() == 0 ? "0" : rounded.stripTrailingZeros().toPlainString();
    }

    /** 換算格子很窄：十萬以上不顯示小數，放不下時直說，避免只看到前幾位 */
    static String showWeight(BigDecimal value) {
        if (value == null) return "–";
        BigDecimal size = value.abs();
        if (size.compareTo(new BigDecimal("999999999")) > 0) return "數字太大";
        return show(value, size.compareTo(new BigDecimal("100000")) >= 0 ? 0 : 3);
    }

    /** 顯示用：加千分位 */
    static String show(BigDecimal value, int decimals) {
        if (value == null) return "不能除以 0";
        DecimalFormat format = new DecimalFormat("#,##0", DecimalFormatSymbols.getInstance(Locale.US));
        format.setMaximumFractionDigits(decimals);
        format.setRoundingMode(RoundingMode.HALF_UP);
        return format.format(new BigDecimal(plain(value, decimals)));
    }
}
