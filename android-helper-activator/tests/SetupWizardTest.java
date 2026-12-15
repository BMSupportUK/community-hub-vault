package uk.bmsupport.helperactivator;

public final class SetupWizardTest {
    private static void check(boolean value, String rule) { if (!value) throw new AssertionError(rule); }
    public static void main(String[] args) {
        SetupWizard wizard = new SetupWizard();
        wizard.debuggingConfirmed();
        check(wizard.step == SetupWizard.Step.CHOOSE, "Device choice cannot be skipped");
        wizard.choose("amazon");
        check(wizard.step == SetupWizard.Step.DEBUGGING && "amazon".equals(wizard.device), "Choice opens debugging instructions");
        wizard.completed(true);
        check(wizard.step == SetupWizard.Step.DEBUGGING && !wizard.ready, "Unverified activation cannot skip connect");
        wizard.debuggingConfirmed();
        check(wizard.step == SetupWizard.Step.CONNECT, "Explicit debugging confirmation opens connect");
        wizard.completed(false);
        check(wizard.step == SetupWizard.Step.CONNECT && !wizard.ready, "Failed verification stays on connect");
        wizard.completed(true);
        check(wizard.step == SetupWizard.Step.DONE && wizard.ready, "Verified activation alone finishes");
        wizard.reset();
        check(wizard.step == SetupWizard.Step.CHOOSE && wizard.device == null && !wizard.ready, "Another Device starts cleanly");
        wizard.choose("android"); wizard.back();
        check(wizard.step == SetupWizard.Step.CHOOSE && wizard.device == null, "Back from instructions returns to choice");
        wizard.choose("android"); wizard.debuggingConfirmed(); wizard.back();
        check(wizard.step == SetupWizard.Step.DEBUGGING, "Back from connect retains Device choice");
        System.out.println("SetupWizardTest: 9 checks passed");
    }
}
