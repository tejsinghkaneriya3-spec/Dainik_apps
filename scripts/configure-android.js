import fs from 'fs';
import path from 'path';

// 1. Configure Android Manifest Permissions
const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const perms = [
    'android.permission.INTERNET',
    'android.permission.RECORD_AUDIO',
    'android.permission.CAMERA',
    'android.permission.POST_NOTIFICATIONS',
    'android.permission.MODIFY_AUDIO_SETTINGS',
  ];
  for (const p of perms) {
    if (!xml.includes(p)) {
      xml = xml.replace('<application', `    <uses-permission android:name="${p}" />\n    <application`);
    }
  }
  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('✓ Android Manifest permissions verified');
}

// 2. Configure MainActivity for @capgo/capacitor-social-login
const mainActivityPath = path.resolve('android/app/src/main/java/com/dainik/app/MainActivity.java');
if (fs.existsSync(mainActivityPath)) {
  const updatedMainActivity = `package com.dainik.app;

import android.content.Intent;
import android.util.Log;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginHandle;
import ee.forgr.capacitor.social.login.GoogleProvider;
import ee.forgr.capacitor.social.login.ModifiedMainActivityForSocialLoginPlugin;
import ee.forgr.capacitor.social.login.SocialLoginPlugin;

public class MainActivity extends BridgeActivity implements ModifiedMainActivityForSocialLoginPlugin {
    @Override
    public void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode >= GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MIN && requestCode < GoogleProvider.REQUEST_AUTHORIZE_GOOGLE_MAX) {
            PluginHandle pluginHandle = getBridge().getPlugin("SocialLogin");
            if (pluginHandle == null) {
                Log.i("Google Activity Result", "SocialLogin handle is null");
                return;
            }
            Plugin plugin = pluginHandle.getInstance();
            if (!(plugin instanceof SocialLoginPlugin)) {
                Log.i("Google Activity Result", "SocialLogin plugin instance mismatch");
                return;
            }
            ((SocialLoginPlugin) plugin).handleGoogleLoginIntent(requestCode, data);
        }
    }

    @Override
    public void IHaveModifiedTheMainActivityForTheUseWithSocialLoginPlugin() {}
}
`;
  fs.writeFileSync(mainActivityPath, updatedMainActivity, 'utf8');
  console.log('✓ MainActivity.java configured for SocialLogin plugin');
}

// 3. Configure mipmap icons
const resDir = path.resolve('android/app/src/main/res');
if (fs.existsSync(resDir)) {
  const dirs = fs.readdirSync(resDir).filter((d) => d.startsWith('mipmap-'));
  const iconSrc = path.resolve('public/pwa-512x512.png');
  const roundSrc = path.resolve('public/pwa-maskable-512x512.png');

  for (const d of dirs) {
    const targetDir = path.join(resDir, d);
    if (fs.existsSync(iconSrc)) {
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_foreground.png'));
    }
    if (fs.existsSync(roundSrc)) {
      fs.copyFileSync(roundSrc, path.join(targetDir, 'ic_launcher_round.png'));
    }
  }
  console.log('✓ App icons updated across mipmap folders');
}
