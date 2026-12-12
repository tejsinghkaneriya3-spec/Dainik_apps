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

  if (!xml.includes('<queries>')) {
    const queriesBlock = `    <queries>
        <package android:name="com.google.android.gms" />
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
    </queries>\n`;
    xml = xml.replace('</manifest>', `${queriesBlock}</manifest>`);
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log(`✓ Android Manifest permissions, Play Services queries & AdMob App ID (${adMobAppId}) verified`);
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

// 3. Configure mipmap PNG icons, adaptive background color & strings.xml app name
const resDir = path.resolve('android/app/src/main/res');
if (fs.existsSync(resDir)) {
  const anydpiDir = path.join(resDir, 'mipmap-anydpi-v26');
  if (fs.existsSync(anydpiDir)) {
    for (const stalePng of ['ic_launcher.png', 'ic_launcher_foreground.png', 'ic_launcher_round.png']) {
      const p = path.join(anydpiDir, stalePng);
      if (fs.existsSync(p)) {
        fs.unlinkSync(p);
      }
    }
  }

  const densityMipmapDirs = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
  const iconSrc = path.resolve('public/pwa-512x512.png');
  const maskableSrc = path.resolve('public/pwa-maskable-512x512.png');

  for (const d of densityMipmapDirs) {
    const targetDir = path.join(resDir, d);
    if (!fs.existsSync(targetDir)) continue;
    if (fs.existsSync(iconSrc)) {
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher.png'));
    }
    if (fs.existsSync(maskableSrc)) {
      fs.copyFileSync(maskableSrc, path.join(targetDir, 'ic_launcher_foreground.png'));
      fs.copyFileSync(maskableSrc, path.join(targetDir, 'ic_launcher_round.png'));
    } else if (fs.existsSync(iconSrc)) {
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_foreground.png'));
      fs.copyFileSync(iconSrc, path.join(targetDir, 'ic_launcher_round.png'));
    }
  }

  const valuesDir = path.join(resDir, 'values');
  if (fs.existsSync(valuesDir)) {
    const stringsPath = path.join(valuesDir, 'strings.xml');
    if (fs.existsSync(stringsPath)) {
      let stringsXml = fs.readFileSync(stringsPath, 'utf8');
      stringsXml = stringsXml.replace(
        /<string name="app_name">[^<]*<\/string>/,
        '<string name="app_name">Dainik हिसाब किताब</string>'
      );
      stringsXml = stringsXml.replace(
        /<string name="title_activity_main">[^<]*<\/string>/,
        '<string name="title_activity_main">Dainik हिसाब किताब</string>'
      );
      fs.writeFileSync(stringsPath, stringsXml, 'utf8');
    }

    const bgColorXml = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#081C7A</color>\n</resources>\n`;
    const icLauncherBgPath = path.join(valuesDir, 'ic_launcher_background.xml');
    if (fs.existsSync(icLauncherBgPath)) {
      fs.writeFileSync(icLauncherBgPath, bgColorXml, 'utf8');
    }
  }
  console.log('✓ App icons, adaptive background, and "Dainik हिसाब किताब" strings updated for Android');
}

// 4. Configure SocialLogin provider flags & JVM memory in gradle.properties
const gradlePropsPath = path.resolve('android/gradle.properties');
if (fs.existsSync(gradlePropsPath)) {
  let props = fs.readFileSync(gradlePropsPath, 'utf8');
  if (/org\.gradle\.jvmargs=/.test(props)) {
    props = props.replace(
      /org\.gradle\.jvmargs=.*/,
      'org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8'
    );
  } else {
    props += '\norg.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8';
  }
  const flags = [
    'socialLogin.google.include=true',
    'socialLogin.facebook.include=false',
    'socialLogin.apple.include=false',
    'socialLogin.twitter.include=false',
  ];
  for (const f of flags) {
    const [key, val] = f.split('=');
    const keyRegex = new RegExp(`^${key.replace(/\./g, '\\.')}=.*$`, 'm');
    if (keyRegex.test(props)) {
      props = props.replace(keyRegex, `${key}=${val}`);
    } else {
      props += `\n${key}=${val}`;
    }
  }
  fs.writeFileSync(gradlePropsPath, props, 'utf8');
  console.log('✓ SocialLogin provider settings & Gradle heap configured in gradle.properties');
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

// 6. Update AGP to 8.9.1 & enforce Java 21 across all submodules safely via plugins.withId in android/build.gradle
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

  // Replace any older afterEvaluate subprojects block or append safe plugins.withId configuration
  rootGradle = rootGradle.replace(/subprojects\s*\{[\s\S]*?\n\}\s*\n?/g, '');

  const subprojectsBlock = `subprojects {
    plugins.withId('com.android.library') {
        android {
            if (namespace == null) {
                namespace project.group.toString()
            }
            compileOptions {
                sourceCompatibility JavaVersion.VERSION_21
                targetCompatibility JavaVersion.VERSION_21
            }
        }
    }
    plugins.withId('com.android.application') {
        android {
            compileOptions {
                sourceCompatibility JavaVersion.VERSION_21
                targetCompatibility JavaVersion.VERSION_21
            }
        }
    }
    plugins.withId('kotlin-android') {
        tasks.configureEach { task ->
            if (task.class.name.contains('KotlinCompile')) {
                task.kotlinOptions {
                    jvmTarget = '21'
                }
            }
        }
    }
}
`;

  if (!rootGradle.includes('plugins.withId(\'com.android.library\')')) {
    rootGradle = rootGradle.replace(
      /task clean\(type: Delete\)/,
      `${subprojectsBlock}\ntask clean(type: Delete)`
    );
  }

  fs.writeFileSync(rootGradlePath, rootGradle, 'utf8');
  console.log('✓ AGP 8.9.1 & safe Java 21 subproject configuration applied in android/build.gradle');
}

// 7. Ensure Gradle wrapper >= 8.11.1 (required by AGP 8.9.1)
const wrapperPropsPath = path.resolve('android/gradle/wrapper/gradle-wrapper.properties');
if (fs.existsSync(wrapperPropsPath)) {
  let wrapperProps = fs.readFileSync(wrapperPropsPath, 'utf8');
  wrapperProps = wrapperProps.replace(
    /gradle-[0-9.]+-(?:all|bin)\.zip/,
    'gradle-8.11.1-all.zip'
  );
  fs.writeFileSync(wrapperPropsPath, wrapperProps, 'utf8');
  console.log('✓ Gradle wrapper verified at 8.11.1 for AGP 8.9.1');
}

// 8. Update compileSdkVersion and targetSdkVersion to 36 in android/variables.gradle & android/app/build.gradle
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
  const runNumber = parseInt(process.env.GITHUB_RUN_NUMBER || '2', 10);
  const nextVersionCode = Number.isFinite(runNumber) && runNumber >= 2 ? runNumber : 2;
  updatedAppGradle = updatedAppGradle.replace(/versionCode\s+\d+/, `versionCode ${nextVersionCode}`);
  updatedAppGradle = updatedAppGradle.replace(
    /versionName\s+["'][^"']+["']/,
    `versionName "1.0.${nextVersionCode}"`
  );
  fs.writeFileSync(appGradlePath, updatedAppGradle, 'utf8');
  console.log(`✓ compileSdk 36, targetSdk 36, versionCode ${nextVersionCode} configured in android/app/build.gradle`);
}

// 9. Harden @capgo/capacitor-social-login GoogleProvider.java for reliable Firebase idToken login on Android
const googleProviderPath = path.resolve(
  'node_modules/@capgo/capacitor-social-login/android/src/main/java/ee/forgr/capacitor/social/login/GoogleProvider.java'
);
if (fs.existsSync(googleProviderPath)) {
  let gp = fs.readFileSync(googleProviderPath, 'utf8');
  let patched = false;

  // 9a. Explicitly pass filterByAuthorizedAccounts and autoSelectEnabled (Google builder defaults filterByAuthorizedAccounts to true!)
  const oldBottomFlags = `            if (filterByAuthorizedAccounts) {
                googleIdOptionBuilder.setFilterByAuthorizedAccounts(true);
            }

            if (autoSelectEnabled) {
                googleIdOptionBuilder.setAutoSelectEnabled(true);
            }`;
  const newBottomFlags = `            googleIdOptionBuilder.setFilterByAuthorizedAccounts(filterByAuthorizedAccounts);
            googleIdOptionBuilder.setAutoSelectEnabled(autoSelectEnabled);`;
  if (gp.includes(oldBottomFlags)) {
    gp = gp.replace(oldBottomFlags, newBottomFlags);
    patched = true;
  }

  // 9b. Pass Activity (not generic Context) to CredentialManager & Identity.getAuthorizationClient
  if (gp.includes('credentialManager.getCredentialAsync(\n            context,')) {
    gp = gp.replace(
      'credentialManager.getCredentialAsync(\n            context,',
      'credentialManager.getCredentialAsync(\n            activity,'
    );
    patched = true;
  }
  if (gp.includes('Identity.getAuthorizationClient(context)')) {
    gp = gp.replace(
      'Identity.getAuthorizationClient(context)',
      'Identity.getAuthorizationClient(activity)'
    );
    patched = true;
  }

  // 9c. Fast-path ONLINE mode with default scopes directly from GoogleIdTokenCredential (Firebase Auth only needs idToken)
  const oldAuthStart = `                    GoogleIdTokenCredential googleIdTokenCredential = GoogleIdTokenCredential.createFrom(credential.getData());
                    ListenableFuture<AuthorizationResult> future = getAuthorizationResult(forceRefreshToken);`;
  const newAuthStart = `                    GoogleIdTokenCredential googleIdTokenCredential = GoogleIdTokenCredential.createFrom(credential.getData());
                    String extractedIdToken = googleIdTokenCredential.getIdToken();
                    boolean hasCustomScopes = this.scopes != null && this.scopes.length > 3;
                    if (GoogleProvider.this.mode == GoogleProviderLoginType.ONLINE && !hasCustomScopes && extractedIdToken != null && !extractedIdToken.isEmpty()) {
                        JSObject accessTokenObj = new JSObject();
                        accessTokenObj.put("token", "");
                        resultObj.put("accessToken", accessTokenObj);
                        resultObj.put("profile", user);
                        resultObj.put("idToken", extractedIdToken);
                        resultObj.put("responseType", "online");
                        response.put("result", resultObj);
                        persistState(extractedIdToken, "");
                        call.resolve(response);
                        return;
                    }
                    ListenableFuture<AuthorizationResult> future = getAuthorizationResult(forceRefreshToken);`;
  if (gp.includes(oldAuthStart)) {
    gp = gp.replace(oldAuthStart, newAuthStart);
    patched = true;
  }

  // 9d. Also preserve valid idToken if secondary getAuthorizationClient returns null accessToken or throws
  const oldNullAccessToken = `                                        } else {
                                            call.reject("Failed to get access token");
                                        }`;
  const newNullAccessToken = `                                        } else if (googleIdTokenCredential.getIdToken() != null && !googleIdTokenCredential.getIdToken().isEmpty()) {
                                            JSObject accessTokenObj = new JSObject();
                                            accessTokenObj.put("token", "");
                                            resultObj.put("accessToken", accessTokenObj);
                                            resultObj.put("profile", user);
                                            resultObj.put("idToken", googleIdTokenCredential.getIdToken());
                                            resultObj.put("responseType", "online");
                                            response.put("result", resultObj);
                                            persistState(googleIdTokenCredential.getIdToken(), "");
                                            call.resolve(response);
                                        } else {
                                            call.reject("Failed to get access token");
                                        }`;
  if (gp.includes(oldNullAccessToken)) {
    gp = gp.replace(oldNullAccessToken, newNullAccessToken);
    patched = true;
  }

  const oldCatch = `                                } catch (Exception e) {
                                    call.reject("Error retrieving access token: " + e.getMessage());
                                }`;
  const newCatch = `                                } catch (Exception e) {
                                    Log.w(LOG_TAG, "Secondary access token failed, returning idToken for Firebase Auth: " + e.getMessage());
                                    if (GoogleProvider.this.mode == GoogleProviderLoginType.ONLINE && googleIdTokenCredential.getIdToken() != null && !googleIdTokenCredential.getIdToken().isEmpty()) {
                                        try {
                                            JSObject accessTokenObj = new JSObject();
                                            accessTokenObj.put("token", "");
                                            resultObj.put("accessToken", accessTokenObj);
                                            resultObj.put("profile", user);
                                            resultObj.put("idToken", googleIdTokenCredential.getIdToken());
                                            resultObj.put("responseType", "online");
                                            response.put("result", resultObj);
                                            persistState(googleIdTokenCredential.getIdToken(), "");
                                            call.resolve(response);
                                            return;
                                        } catch (Exception resolveErr) {
                                            call.reject("Error retrieving access token: " + e.getMessage());
                                            return;
                                        }
                                    }
                                    call.reject("Error retrieving access token: " + e.getMessage());
                                }`;
  if (gp.includes(oldCatch)) {
    gp = gp.replace(oldCatch, newCatch);
    patched = true;
  }

  // 9e. Guard null future in handleAuthorizationIntent (e.g., Activity recreation)
  const oldFutureLookup = `        CallbackToFutureAdapter.Completer<AuthorizationResult> future = futuresList.get(futureIndex);

        try {`;
  const newFutureLookup = `        CallbackToFutureAdapter.Completer<AuthorizationResult> future = futuresList.get(futureIndex);
        if (future == null) {
            Log.w(LOG_TAG, "Authorization future is null for requestCode: " + requestCode);
            return;
        }

        try {`;
  if (gp.includes(oldFutureLookup)) {
    gp = gp.replace(oldFutureLookup, newFutureLookup);
    patched = true;
  }

  // 9f. Include CredentialManager exception class name in rejection messages for accurate diagnostics
  const oldSignInErrorEnd = `                } else {
                    call.reject("Google Sign-In failed: " + e.getMessage());
                }
            }
        } else {
            call.reject("Google Sign-In failed: " + e.getMessage());
        }`;
  const newSignInErrorEnd = `                } else {
                    call.reject("Google Sign-In failed [" + e.getClass().getSimpleName() + "]: " + e.getMessage());
                }
            }
        } else {
            call.reject("Google Sign-In failed [" + e.getClass().getSimpleName() + "]: " + e.getMessage());
        }`;
  if (gp.includes(oldSignInErrorEnd)) {
    gp = gp.replace(oldSignInErrorEnd, newSignInErrorEnd);
    patched = true;
  }

  // 9g. Ensure rawLogout always clears local GoogleProvider state even if clearCredentialStateAsync errors
  const oldLogoutError = `                @Override
                public void onError(@NonNull ClearCredentialException e) {
                    Log.e(LOG_TAG, "Failed to clear credential state", e);
                    handler.onError(e);
                }`;
  const newLogoutError = `                @Override
                public void onError(@NonNull ClearCredentialException e) {
                    Log.w(LOG_TAG, "clearCredentialStateAsync warning, clearing local state anyway", e);
                    context.getSharedPreferences(SHARED_PREFERENCE_NAME, Context.MODE_PRIVATE).edit().clear().apply();
                    GoogleProvider.this.accessToken = null;
                    GoogleProvider.this.idToken = null;
                    handler.onResult(null);
                }`;
  if (gp.includes(oldLogoutError)) {
    gp = gp.replace(oldLogoutError, newLogoutError);
    patched = true;
  }

  if (patched) {
    fs.writeFileSync(googleProviderPath, gp, 'utf8');
    console.log('✓ GoogleProvider.java patched for direct ONLINE idToken login, null-safe intents, diagnostics & logout');
  } else {
    console.log('✓ GoogleProvider.java already patched or up to date');
  }
}

