package com.arborium.zerogravityracing;

import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /* Back button: the page closes its open panel, pauses or resumes the race (window.zgBack).
       Only when it says it has nothing to close (the menu) does the app go to the background;
       it is never finished mid-race. */
    private static final String BACK_JS =
        "(function(){try{return !!(window.zgBack&&window.zgBack())}catch(e){return false}})()";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView wv = getBridge() != null ? getBridge().getWebView() : null;
                if (wv == null) { moveTaskToBack(true); return; }
                wv.evaluateJavascript(BACK_JS, v -> { if (!"true".equals(v)) moveTaskToBack(true); });
            }
        });
    }
}
