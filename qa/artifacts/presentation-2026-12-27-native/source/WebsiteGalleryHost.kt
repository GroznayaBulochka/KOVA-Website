package com.kova.budget.gallery

import android.graphics.Bitmap
import com.kova.budget.ui.Settings.seasonalPreferences
import com.kova.budget.ui.Settings.SEASONAL_ENABLED
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.*
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.getOrNull
import kotlin.math.roundToInt
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.dp
import com.kova.budget.data.AppSettings
import com.kova.budget.ui.KovaTheme
import com.kova.budget.ui.Budget.BottomNavigationSection
import com.kova.budget.ui.main.TopLevelDestination
import java.io.File
import java.util.Locale
import org.junit.*
import org.junit.rules.ExternalResource
import org.robolectric.RuntimeEnvironment

private enum class GalleryDisplay(val key: String, val qualifiers: String, val widthPx: Int, val heightPx: Int) {
    PHONE("phone", "en-rUS-w480dp-h1067dp-360dpi", 1080, 2401),
    TABLET_7("tablet-7", "en-rUS-sw600dp-w600dp-h1067dp-large-long-port-notnight-288dpi", 1080, 1920),
    TABLET_10("tablet-10", "en-rUS-sw788dp-w1400dp-h788dp-xlarge-long-land-notnight-256dpi", 2240, 1260);

    companion object {
        fun requested(): GalleryDisplay {
            val requested = System.getenv("KOVA_DAILY_GALLERY_DEVICE") ?: "phone"
            return entries.singleOrNull { it.key == requested } ?: error("Unknown gallery device: $requested")
        }
    }
}

/** Snapshot only the current native Compose app viewport; never a phone's status bar or notifications. */
abstract class WebsiteGalleryHost {
    private val display = GalleryDisplay.requested()
    // Apply display metrics before the Compose rule starts its Activity, not after layout.
    @get:Rule(order = 0) val configureDisplay: ExternalResource = object : ExternalResource() {
        override fun before() {
            if (display != GalleryDisplay.PHONE) {
                val qualifiers = if (gallerySettings.themeMode == "DARK")
                    display.qualifiers.replace("-notnight-", "-night-") else display.qualifiers
                RuntimeEnvironment.setQualifiers(qualifiers)
            }
        }
    }
    @get:Rule(order = 1) val compose = createComposeRule()
    protected var gallerySettings = AppSettings("en", "USD", true,
        themeMode = (System.getenv("KOVA_DAILY_GALLERY_THEME") ?: "DARK").uppercase(Locale.ROOT).also {
            require(it == "DARK" || it == "LIGHT") { "Use DARK or LIGHT for the daily gallery." }
        })
    private val priorLocale = Locale.getDefault()
    protected val siteBalance = 1976679L
    protected val siteAccounts = DailyGalleryData.accounts.mapIndexed { i, a ->
        if (i == 0) a.copy(balanceMinorUnits = a.balanceMinorUnits + siteBalance - DailyGalleryData.totalBalanceMinor) else a
    }
    @Before fun enterEnglish() {
        Locale.setDefault(Locale.US)
        RuntimeEnvironment.getApplication().seasonalPreferences().edit().putBoolean(SEASONAL_ENABLED, false).apply()
    }
    @After fun restoreLocale() { Locale.setDefault(priorLocale) }

    protected fun mount(selected: TopLevelDestination = TopLevelDestination.HOME, content: @Composable () -> Unit) {
        compose.setContent {
            if (display != GalleryDisplay.PHONE) {
                val config = LocalConfiguration.current
                val window = LocalWindowInfo.current.containerSize
                check(config.smallestScreenWidthDp >= 600 &&
                    (window.width > window.height) == (display == GalleryDisplay.TABLET_10)) {
                    "Tablet configuration not applied: $config"
                }
            }
            KovaTheme(gallerySettings) {
                Surface(modifier = Modifier.fillMaxSize().testTag("daily-gallery-viewport"), color = KovaTheme.colors.background) {
                    Scaffold(containerColor = KovaTheme.colors.background,
                        contentWindowInsets = WindowInsets(0, 0, 0, 0),
                        bottomBar = {
                            Box(Modifier.fillMaxWidth()) {
                                BottomNavigationSection(selectedItem = selected,
                                    destinations = listOf(TopLevelDestination.HOME, TopLevelDestination.NOTES, TopLevelDestination.SCAN, TopLevelDestination.MORE),
                                    onItemSelected = {})
                            }
                        }
                    ) { pad ->
                        Box(Modifier.fillMaxSize().padding(pad).consumeWindowInsets(pad)) { content() }
                    }
                }
            }
        }
    }

    protected fun shot(slug: String, expected: String? = null) {
        require(slug.matches(Regex("[a-z0-9-]+")))
        compose.waitForIdle()
        if (expected != null) compose.onAllNodesWithText(expected, substring = true, ignoreCase = true)
            .onFirst().assertIsDisplayed()
        val directory = System.getenv("KOVA_DAILY_GALLERY_OUTPUT") ?: return
        val img = compose.onNodeWithTag("daily-gallery-viewport").captureToImage().asAndroidBitmap()
        check(kotlin.math.abs(img.width - display.widthPx) <= 2 && kotlin.math.abs(img.height - display.heightPx) <= 2) {
            "Unexpected ${display.key} capture size: ${img.width} x ${img.height}"
        }
        val target = File(directory).apply { mkdirs() }
        val ui = org.json.JSONArray()
        compose.onAllNodes(SemanticsMatcher("all") { true }).fetchSemanticsNodes().forEach { node ->
            val rect = node.boundsInRoot
            val c = node.config
            val text = listOfNotNull(
                c.getOrNull(SemanticsProperties.TestTag),
                c.getOrNull(SemanticsProperties.ContentDescription)?.joinToString(" "),
                c.getOrNull(SemanticsProperties.Text)?.joinToString(" ") { it.text }
            ).joinToString(" | ")
            if (!rect.isEmpty && text.isNotEmpty()) ui.put(org.json.JSONObject()
                .put("label",text).put("action", SemanticsActions.OnClick in c || SemanticsActions.OnLongClick in c)
                .put("bounds",org.json.JSONArray(listOf(rect.left,rect.top,rect.right,rect.bottom).map { it.roundToInt() })))
        }
        File(target, "$slug.json").writeText(ui.toString(1))
        File(target, "$slug.png").outputStream().use { check(img.compress(Bitmap.CompressFormat.PNG, 100, it)) }
    }
}
