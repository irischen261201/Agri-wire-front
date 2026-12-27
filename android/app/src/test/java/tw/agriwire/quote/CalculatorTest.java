package tw.agriwire.quote;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class CalculatorTest {

    private static Calculator type(String keys) {
        Calculator calculator = new Calculator();
        keys.codePoints().forEach((c) -> calculator.press(new String(Character.toChars(c))));
        return calculator;
    }

    private static String result(String keys) {
        return Calculator.show(type(keys).value(), 6);
    }

    @Test
    public void calculates() {
        assertEquals("0", result(""));
        assertEquals("14", result("2+3×4"));
        assertEquals("0.3", result("0.1+0.2"));
        assertEquals("3.333333", result("10÷3"));
        assertEquals("30", result("10÷3×9"));
        assertEquals("-2", result("3−5"));
        assertEquals("12", result("12+"));
        assertEquals("1,234,567", result("1234567"));
    }

    @Test
    public void handlesOddInput() {
        assertEquals("5", type("005").text());
        assertEquals("0.5", type(".5").text());
        assertEquals("1.25", type("1.2.5").text());
        assertEquals("8×2", type("8+×2").text());
        assertEquals("", type("+").text());
        assertEquals("1", type("12⌫").text());
        assertEquals("", type("12C").text());
        assertNull(type("5÷0").value());
        assertEquals("5÷0", type("5÷0=").text());
    }

    @Test
    public void continuesAfterEquals() {
        assertEquals("7", type("2+3=7").text());
        assertEquals("5×2", type("2+3=×2").text());
        assertEquals("−2+6", type("3−5=+6").text());
        assertEquals("4", result("3−5=+6"));
    }

    @Test
    public void convertsWeights() {
        Calculator calculator = type("1");
        assertEquals("1.667", Calculator.show(calculator.in(Calculator.Unit.CATTY), 3));
        assertEquals("26.667", Calculator.show(calculator.in(Calculator.Unit.TAEL), 3));
        calculator.unit = Calculator.Unit.CATTY;
        assertEquals("0.6", Calculator.show(calculator.in(Calculator.Unit.KG), 3));
        assertEquals("16", Calculator.show(calculator.in(Calculator.Unit.TAEL), 3));
        calculator.unit = Calculator.Unit.TAEL;
        assertEquals("0.038", Calculator.show(calculator.in(Calculator.Unit.KG), 3));
    }

    @Test
    public void keepsWeightsReadable() {
        assertEquals("12,345.679", Calculator.showWeight(type("12345.6789").value()));
        assertEquals("1,234,568", Calculator.showWeight(type("1234567.8").value()));
        assertEquals("數字太大", Calculator.showWeight(type("9999999999").value()));
        assertEquals("–", Calculator.showWeight(type("1÷0").value()));
    }
}
