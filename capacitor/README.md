# LondonSpeak äpipoe paketid (Capacitor)
Äpp laadib live-veebi (server.url), nii et uuendused jõuavad kohale ilma poe uuenduseta.
Vaja: Mac + Xcode (iOS), Android Studio, Apple Developer konto (99 $/a), Google Play konto (25 $ ühekordne).

    npm init -y && npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
    mkdir www && echo '<meta http-equiv="refresh" content="0;url=https://snb.ee/londonspeak/">' > www/index.html
    cp capacitor.config.json . && npx cap add ios && npx cap add android
    npx cap open ios      # Xcode: lisa Info.plist NSMicrophoneUsageDescription ja NSSpeechRecognitionUsageDescription
    npx cap open android  # lisa AndroidManifest RECORD_AUDIO luba
