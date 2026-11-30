package com.arborium.moatwarden;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Phones are portrait only; tablets (smallest width 600 dp or more) may rotate.
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) {
            setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        }

        // Back button: ask the game to close its top sheet or dialog first.
        // window.__mwBack() returns true when it closed something; otherwise
        // the system default runs (the app goes to the background).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge() != null ? getBridge().getWebView() : null;
                if (web == null) { fallBack(this); return; }
                web.evaluateJavascript("(window.__mwBack && window.__mwBack()) ? 'closed' : 'none'", value -> {
                    if (value == null || !value.contains("closed")) fallBack(this);
                });
            }
        });
    }

    private void fallBack(OnBackPressedCallback cb) {
        cb.setEnabled(false);
        getOnBackPressedDispatcher().onBackPressed();
        cb.setEnabled(true);
    }
}
