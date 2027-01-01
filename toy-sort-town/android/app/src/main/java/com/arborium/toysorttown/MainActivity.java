package com.arborium.toysorttown;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /* Back button: the page closes its top card or goes back to the town (window.toyBack).
       Only when it has nothing to close does the app go to the background. */
    private static final String BACK_JS =
        "(function(){try{return !!(window.toyBack&&window.toyBack())}catch(e){return false}})()";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Phones are held upright; tablets turn any way.
        boolean phone = getResources().getConfiguration().smallestScreenWidthDp < 600;
        setRequestedOrientation(phone ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_FULL_USER);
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
