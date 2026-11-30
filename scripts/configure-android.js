import fs from 'fs';
import path from 'path';

// 1. Configure Android Manifest Permissions & AdMob APPLICATION_ID
const manifestPath = path.resolve('android/app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifestPath)) {
  let xml = fs.readFileSync(manifestPath, 'utf8');
  const perms = [
    'android.permission.INTERNET',
    'com.google.android.gms.permission.AD_ID',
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

  const rawEnvAppId = (process.env.VITE_ADMOB_APP_ID || '').trim();
  const adMobAppId = /^ca-app-pub-\d{16}~\d{10}$/.test(rawEnvAppId)
    ? rawEnvAppId
    : 'ca-app-pub-3940256099942544~3347511713';

  if (xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
    xml = xml.replace(
      /(android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"[\s\S]*?android:value=")[^"]*(")/,
      `$1${adMobAppId}$2`
    );
  } else {
    xml = xml.replace(
      '</application>',
      `        <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="${adMobAppId}" />\n    </application>`
    );
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log(`✓ Android Manifest permissions & AdMob App ID (${adMobAppId}) verified`);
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

// 4. Configure SocialLogin provider flags in gradle.properties
const gradlePropsPath = path.resolve('android/gradle.properties');
if (fs.existsSync(gradlePropsPath)) {
  let props = fs.readFileSync(gradlePropsPath, 'utf8');
  const flags = [
    'socialLogin.google.include=true',
    'socialLogin.facebook.include=false',
    'socialLogin.apple.include=false',
    'socialLogin.twitter.include=false',
  ];
  for (const f of flags) {
    const key = f.split('=')[0];
    if (!props.includes(key)) {
      props += `\n${f}`;
    }
  }
  fs.writeFileSync(gradlePropsPath, props, 'utf8');
  console.log('✓ SocialLogin provider settings configured in gradle.properties');
}

// 5. Safely set compileOptions inside the `android { ... }` block in android/app/build.gradle
const appGradlePath = path.resolve('android/app/build.gradle');
if (fs.existsSync(appGradlePath)) {
  let appGradle = fs.readFileSync(appGradlePath, 'utf8');

  const compileOptionsBlock = `    compileOptions {
        sourceCompatibility JavaVersion.VERSION_21
        targetCompatibility JavaVersion.VERSION_21
    }`;

  if (/compileOptions\s*\{[\s\S]*?\}/.test(appGradle)) {
    appGradle = appGradle.replace(/compileOptions\s*\{[\s\S]*?\}/, compileOptionsBlock);
  } else {
    const androidStart = appGradle.search(/\bandroid\s*\{/);
    if (androidStart !== -1) {
      let depth = 0;
      let endIndex = -1;
      for (let i = androidStart; i < appGradle.length; i++) {
        if (appGradle[i] === '{') depth++;
        else if (appGradle[i] === '}') {
          depth--;
          if (depth === 0) {
            endIndex = i;
            break;
          }
        }
      }
      if (endIndex !== -1) {
        appGradle =
          appGradle.slice(0, endIndex) +
          `\n${compileOptionsBlock}\n` +
          appGradle.slice(endIndex);
      }
    }
  }

  fs.writeFileSync(appGradlePath, appGradle, 'utf8');
  console.log('✓ Java 21 compileOptions placed inside android block in android/app/build.gradle');
}

// 6. Update Android Gradle Plugin (AGP) to 8.9.1 in android/build.gradle
const rootGradlePath = path.resolve('android/build.gradle');
if (fs.existsSync(rootGradlePath)) {
  let rootGradle = fs.readFileSync(rootGradlePath, 'utf8');
  rootGradle = rootGradle.replace(
    /com\.android\.tools\.build:gradle:[0-9.]+/g,
    'com.android.tools.build:gradle:8.9.1'
  );
  rootGradle = rootGradle.replace(
    /(id\s+['"]com\.android\.application['"]\s+version\s+['"])[0-9.]+(['"])/g,
    '$18.9.1$2'
  );
  rootGradle = rootGradle.replace(
    /(id\s+['"]com\.android\.library['"]\s+version\s+['"])[0-9.]+(['"])/g,
    '$18.9.1$2'
  );
  fs.writeFileSync(rootGradlePath, rootGradle, 'utf8');
  console.log('✓ Android Gradle Plugin updated to 8.9.1 in android/build.gradle');
}

// 7. Update compileSdkVersion and targetSdkVersion to 36 in android/variables.gradle & android/app/build.gradle
const variablesGradlePath = path.resolve('android/variables.gradle');
if (fs.existsSync(variablesGradlePath)) {
  let varsGradle = fs.readFileSync(variablesGradlePath, 'utf8');
  varsGradle = varsGradle.replace(/compileSdkVersion\s*=\s*\d+/g, 'compileSdkVersion = 36');
  varsGradle = varsGradle.replace(/targetSdkVersion\s*=\s*\d+/g, 'targetSdkVersion = 36');
  fs.writeFileSync(variablesGradlePath, varsGradle, 'utf8');
  console.log('✓ compileSdkVersion & targetSdkVersion set to 36 in android/variables.gradle');
}

if (fs.existsSync(appGradlePath)) {
  let updatedAppGradle = fs.readFileSync(appGradlePath, 'utf8');
  updatedAppGradle = updatedAppGradle.replace(/compileSdk\s*=?\s*\d+/g, 'compileSdk 36');
  updatedAppGradle = updatedAppGradle.replace(/targetSdk\s*=?\s*\d+/g, 'targetSdk 36');
  fs.writeFileSync(appGradlePath, updatedAppGradle, 'utf8');
  console.log('✓ compileSdk & targetSdk set to 36 in android/app/build.gradle');
}
