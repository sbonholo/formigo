package com.arborium.app;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /* Back button: the page closes the capture screen or an open card, then returns to the map
       (window.arboriumBack). When it has nothing to close, the app goes to the background. */
    private static final String BACK_JS =
        "(function(){try{return !!(window.arboriumBack&&window.arboriumBack())}catch(e){return false}})()";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Phones are locked to portrait; tablets (600dp and wider) are free to rotate.
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        }
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web != null) {
            web.setOverScrollMode(View.OVER_SCROLL_NEVER); // no edge glow or stretch
            web.getSettings().setTextZoom(100);            // the screens handle their own sizes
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
