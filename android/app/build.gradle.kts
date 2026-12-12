// Asmau for Android. Built by .github/workflows/android.yml; android/README.md explains it.
plugins {
    id("com.android.application")
}

// Every build GitHub makes gets the next number, so each upload to a store is newer than the last.
val build = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
// The app's version is the site release it is built with (version.json, e.g. 2026.11.103): the same number in every
// store and on the site's footer. Only the build number (versionCode) differs, and only ever goes up.
val siteVersion = Regex("\"version\"\\s*:\\s*\"([0-9.]+)\"").find(rootProject.file("../version.json").readText())!!.groupValues[1]
val keystore = System.getenv("ASMAU_KEYSTORE")   // the release key, only on GitHub (a secret) or the owner's machine

android {
    namespace = "org.asmau.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "org.asmau.app"            // never change (android/README.md)
        minSdk = 24
        targetSdk = 36
        versionCode = build
        versionName = siteVersion
    }

    signingConfigs {
        if (keystore != null) {
            create("release") {
                storeFile = file(keystore)
                storePassword = System.getenv("ASMAU_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("ASMAU_KEY_ALIAS") ?: "asmau"
                keyPassword = System.getenv("ASMAU_KEY_PASSWORD") ?: System.getenv("ASMAU_KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (keystore != null) signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // The icons come straight from the brand kit (brand/kit/android), never copied by hand.
    sourceSets["main"].res.srcDir(layout.buildDirectory.dir("brand-res"))
}

val brandIcons by tasks.registering(Copy::class) {
    val kit = rootDir.resolve("../brand/kit/android")
    into(layout.buildDirectory.dir("brand-res/mipmap-xxxhdpi"))
    from(kit.resolve("adaptive")) {
        include("background-432.png", "foreground-432.png", "monochrome-432.png")
        rename("(.*)-432.png", "ic_launcher_$1.png")
    }
    from(kit) {
        include("play-512.png")
        rename { "ic_launcher.png" }
    }
}
tasks.named("preBuild") { dependsOn(brandIcons) }
