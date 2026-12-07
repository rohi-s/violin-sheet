package com.violin.sheet;

/** Second launcher icon: opens straight into the Capture companion. Same storage as the main app. */
public class CaptureActivity extends MainActivity {
    @Override
    protected String startPath() { return "/capture.html"; }
}
