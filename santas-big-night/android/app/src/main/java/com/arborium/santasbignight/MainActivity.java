package com.arborium.santasbignight;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /* Back button: the page closes its top card or pauses the game (window.santaBack).
       Only when it says it has nothing to close (the bare title screen) does the app go
       to the background; it is never finished in the middle of a night. */
    private static final String BACK_JS =
        "(function(){try{return !!(window.santaBack&&window.santaBack())}catch(e){return false}})()";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) {
            web.setOverScrollMode(View.OVER_SCROLL_NEVER); // no edge glow or stretch
            web.getSettings().setTextZoom(100);            // the screens are laid out to fit; same size as on iPhone
        }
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
