package com.arborium.studrush;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /* Back button: the page closes its top card, pauses or resumes the run (window.studRushBack).
       Only when it says it has nothing to do (title or game-over screen) does the app go to the
       background; it is never finished in the middle of a run. */
    private static final String BACK_JS =
        "(function(){try{return !!(window.studRushBack&&window.studRushBack())}catch(e){return false}})()";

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
