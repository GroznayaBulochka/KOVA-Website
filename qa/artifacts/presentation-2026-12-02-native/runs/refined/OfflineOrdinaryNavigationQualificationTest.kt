package com.kova.budget.qualification

import android.app.Instrumentation
import android.content.Intent
import androidx.room.withTransaction
import androidx.test.platform.app.InstrumentationRegistry
import androidx.test.uiautomator.By
import androidx.test.uiautomator.UiDevice
import androidx.test.uiautomator.Until
import com.kova.budget.MainActivity
import com.kova.budget.R
import com.kova.budget.data.*
import com.kova.budget.data.entitlement.LocalPremiumRepository
import com.kova.budget.data.local.OwnerTransactionResult
import com.kova.budget.data.local.UserDatabaseProvider
import com.kova.budget.data.repository.BudgetRepository
import com.kova.budget.data.repository.CreateTransactionResult
import com.kova.budget.data.repository.SettingsRepository
import com.kova.budget.demo.DemoDatabaseInstaller
import com.kova.budget.demo.DemoDataset
import com.kova.budget.di.SessionModule
import com.kova.budget.domain.features.KovaFeatureId
import com.kova.budget.domain.features.KovaReleaseContract
import com.kova.budget.notifications.FinancialBackgroundScheduler
import com.kova.core.session.*
import com.kova.workincome.domain.*
import dagger.Binds
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.testing.*
import dagger.hilt.components.SingletonComponent
import java.io.File
import java.time.LocalDate
import java.util.UUID
import javax.inject.Inject
import javax.inject.Named
import javax.inject.Singleton
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import org.json.JSONArray
import org.json.JSONObject
import org.junit.*
import org.junit.Assert.*

/** Ordinary MainActivity UI: no setContent, NavController injection or direct route.
 * Owner/session and explicit test-only Free/MOCK_ACTIVE licence bindings are isolated. The installed
 * guest preferences/database are never replaced. This is NOT onboarding/CRUD or
 * human TalkBack qualification, and an ActivityMonitor cannot observe all Binder IPC.
 */
@HiltAndroidTest
@UninstallModules(SessionModule::class)
class OfflineOrdinaryNavigationQualificationTest {
    @get:Rule val hilt = HiltAndroidRule(this)
    private val owner = LocalDataOwnerId("local_ui-qualification-${UUID.randomUUID()}")
    @BindValue @JvmField val resolver: LocalDataOwnerResolver = object : LocalDataOwnerResolver {
        override suspend fun currentOwnerOrNull() = owner
        override suspend fun requireCurrentOwner() = owner
        override suspend fun currentSessionId() = owner.value
    }
    @BindValue @JvmField val coordinator: UserSessionCoordinator = object : UserSessionCoordinator {
        override val sessionState = MutableStateFlow<LocalSessionState>(LocalSessionState.Active(owner, owner.value))
        override suspend fun restoreResolvedSession() = Unit
        override suspend fun switchSession(nextOwnerId: LocalDataOwnerId?) = error("No session mutation in navigation test")
        override suspend fun logout() = error("No logout in navigation test")
        override suspend fun deleteCurrentAccount(): LocalDeletionReport = error("No deletion in navigation test")
    }
    @BindValue @JvmField val observer: LocalSessionStateObserver = coordinator
    // Instrumentation-only licence source, never a public override or proof of a Play purchase.
    private val premiumFixture = NavigationPremiumFixture(InstrumentationRegistry.getInstrumentation().targetContext)
    @BindValue @JvmField val premium: LocalPremiumRepository = premiumFixture.repository
    @Module @InstallIn(SingletonComponent::class)
    abstract class SessionBindings {
        @Binds @Singleton abstract fun work(impl: AndroidLocalWorkManager): LocalWorkManager
        @Binds @Singleton abstract fun scheduler(impl: FinancialBackgroundScheduler): OwnerSessionWorkScheduler
        companion object {
            @Provides @Singleton @Named("IO") fun io(): CoroutineDispatcher = Dispatchers.IO
        }
    }
    @Inject lateinit var database: UserDatabaseProvider
    @Inject lateinit var budget: BudgetRepository
    @Inject lateinit var settings: SettingsRepository
    @Inject lateinit var createWork: CreateWorkProfileUseCase
    @Inject lateinit var workSchedules: WorkScheduleRepository
    private val instrumentation get() = InstrumentationRegistry.getInstrumentation()
    private val target get() = instrumentation.targetContext
    private val args get() = InstrumentationRegistry.getArguments()
    private val device get() = UiDevice.getInstance(instrumentation)
    private lateinit var output: File
    private lateinit var localized: android.content.Context
    private val visited = JSONArray()
    private var presentationFailureForeground: String? = null
    private var presentationSystemUiRecoveries = 0
    private var premiumMode = "FREE"
    private val websitePresentation get() = args.getString("kovaWebsitePresentation") == "FICTIONAL_SCREENSHOTS_ONLY"
    private val websiteRefinements get() = args.getString("kovaWebsiteRefinements") == "REPORTS_EXPENSE_FORM_AND_WORK_PROFILE_ONLY"
    private val starts = java.util.concurrent.CopyOnWriteArrayList<JSONObject>()
    private val monitor = object : Instrumentation.ActivityMonitor() {
        override fun onStartActivity(intent: Intent): Instrumentation.ActivityResult? {
            // Keep only routing metadata, never extras or URI query strings.
            starts.add(JSONObject().put("action", intent.action).put("component", intent.component?.flattenToShortString())
                .put("package", intent.`package`).put("scheme", intent.data?.scheme))
            return null // Observation only; don't suppress real platform behavior.
        }
    }

    @Before fun setup() = runBlocking {
        check(target.packageName == "com.kova.budget.offlinequalification")
        check(args.getString("kovaUiConsent") == "ISOLATED_SYNTHETIC_OWNER_ONLY")
        premiumMode = args.getString("kovaUiPremiumMode", "FREE")
        check(premiumMode in setOf("FREE", "MOCK_ACTIVE"))
        if (premiumMode == "MOCK_ACTIVE") {
            check(args.getString("kovaUiMockConsent") == "LOCAL_ENTITLEMENT_FIXTURE_NOT_PLAY")
            premiumFixture.activateMock()
        }
        val language = requireNotNull(args.getString("kovaUiLanguage")).also { require(it in setOf("en", "pl", "ru")) }
        val theme = requireNotNull(args.getString("kovaUiTheme")).also { require(it in setOf(THEME_MODE_LIGHT, THEME_MODE_DARK)) }
        val token = requireNotNull(args.getString("kovaUiRun")).also { require(it.matches(Regex("[a-z0-9-]{8,80}"))) }
        output = File(target.getExternalFilesDir(null), "ordinary-ui/$token-$language-$theme")
        check(!output.exists() && output.mkdirs())
        // Both public local contracts use these real financial routes. Billing
        // is allowed only by the newer build contract, never by saved settings.
        assertTrue(KovaReleaseContract.current in setOf(
            KovaReleaseContract.KOVA_PHONE_OFFLINE_FREE_V1,
            KovaReleaseContract.KOVA_PHONE_LOCAL_FREEMIUM_V1))
        assertFalse(KovaReleaseContract.current.networkEnabled)
        assertFalse(KovaReleaseContract.current.cloudAccountEnabled)
        hilt.inject()
        val localFeatures = setOf(KovaFeatureId.DASHBOARD, KovaFeatureId.ACCOUNTS, KovaFeatureId.TRANSACTIONS,
            KovaFeatureId.CATEGORIES, KovaFeatureId.BUDGETS, KovaFeatureId.GOALS, KovaFeatureId.NOTES,
            KovaFeatureId.REPORTS_BASIC, KovaFeatureId.WORK_INCOME, KovaFeatureId.TIMELINE,
            KovaFeatureId.RECURRING_PAYMENTS, KovaFeatureId.NET_WORTH, KovaFeatureId.SETTINGS,
            KovaFeatureId.TAX_CENTER, KovaFeatureId.RECEIPTS, KovaFeatureId.VAULT) + if (websitePresentation) setOf(
            KovaFeatureId.TASKS, KovaFeatureId.SHOPPING, KovaFeatureId.REPORTS_ADVANCED, KovaFeatureId.FORECAST,
            KovaFeatureId.KOVA_SCORE, KovaFeatureId.LIFE_PLANNER, KovaFeatureId.NOTIFICATIONS) else emptySet()
        saveAppSettings(target, createDefaultAppSettings().copy(languageCode = language, currencyCode = "PLN",
            onboardingComplete = true, privacyPolicyAccepted = true, termsOfServiceAccepted = true,
            themeMode = theme, appLockEnabled = false, profileName = if (websitePresentation) "Marta Nowak" else "Synthetic UI qualification",
            profileNameCustomized = true, featurePreferencesInitialized = true,
            enabledFeatureIds = localFeatures.map { it.name }.toSet(), developerModeEnabled = false,
            defaultReportPeriod = if (websitePresentation) "NINETY_DAYS" else "MONTH"), owner)
        settings.loadSettings()
        localized = target.createConfigurationContext(android.content.res.Configuration(target.resources.configuration).apply {
            setLocale(java.util.Locale.forLanguageTag(language))
        })
        if (websitePresentation) {
            check(language == "pl" && theme == THEME_MODE_DARK && premiumMode == "MOCK_ACTIVE")
            check(android.os.Build.MODEL.contains("sdk_gphone"))
            check(KovaReleaseContract.current == KovaReleaseContract.KOVA_PHONE_LOCAL_FREEMIUM_V1)
            seedWebsitePresentation()
            instrumentation.addMonitor(monitor)
            return@runBlocking
        }
        assertTrue(database.databaseFor(owner).transactionDao().getAllTransactionsSnapshot().isEmpty())
        val saved = budget.saveAccountForOwner(BudgetAccount(id = "ui-pln", name = "KOVA UI PLN",
            currencyCode = "PLN", ownerUserId = owner.value), null, owner) { true }
        assertTrue(saved is OwnerTransactionResult.Committed && saved.value != null)
        budget.insertCategory(SavedCategory(name = "Food", type = "EXPENSE"), "EXPENSE")
        val today = LocalDate.now()
        check(today.dayOfMonth >= 3) { "This current-month qualification fixture requires three elapsed days" }
        repeat(10) { index ->
            // Real Reports readiness requires >=5 transactions on >=3 days.
            // Keep canonical feature rules intact instead of bypassing the gate.
            val date = today.minusDays((index % 3).toLong())
            assertTrue(budget.insertTransactionForOwner(ExpenseCategory(name = "Food", accountId = "ui-pln",
                amountMinorUnits = if(index == 0) 100_000 else 1_000, currencyCode = "PLN",
                type = if(index == 0) "INCOME" else "EXPENSES", ownerUserId = owner.value,
                date = date, timestamp = date.atTime(12, index).atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli(),
                clientOperationId = ClientOperationId("ui-$index-${owner.value}")), owner) is CreateTransactionResult.Created)
        }
        if (premiumMode == "MOCK_ACTIVE") {
            // Tax's existing MONTHLY_REPORT_READY policy requires >=30 real
            // transactions, >=10 active days and >=30 days of history. The
            // original three-day Reports fixture cannot qualify that route.
            // Add20 real historical entries outside this month, balanced to
            // zero. Do not inject achievements, relax readiness, or change the
            // independent current-month910PLN / account910PLN oracle.
            repeat(20) { index ->
                val date = today.minusDays(35L + index)
                assertTrue(budget.insertTransactionForOwner(ExpenseCategory(name = "History fixture", accountId = "ui-pln",
                    amountMinorUnits = 1_000, currencyCode = "PLN",
                    type = if (index % 2 == 0) "INCOME" else "EXPENSES", ownerUserId = owner.value,
                    date = date, timestamp = date.atTime(12, index).atZone(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli(),
                    clientOperationId = ClientOperationId("ui-history-$index-${owner.value}")), owner) is CreateTransactionResult.Created)
            }
        }
        verifyMoney()
        instrumentation.addMonitor(monitor)
    }

    private fun label(id: Int) = localized.getString(id)
    /** A task-owned emulator can show a lingering boot-time SystemUI ANR dialog.
     * Only the exact observed system message and its explicit Wait control are
     * eligible. Never dismiss arbitrary permissions, security or app dialogs. */
    private fun recoverPresentationSystemUiIfPresent() {
        if (!websitePresentation) return
        val message = By.pkg("android").text("System UI isn't responding")
        if (!device.hasObject(message)) return
        check(target.packageName == "com.kova.budget.offlinequalification" &&
            android.os.Build.MODEL.contains("sdk_gphone") &&
            args.getString("kovaUiConsent") == "ISOLATED_SYNTHETIC_OWNER_ONLY")
        check(presentationSystemUiRecoveries < 2) { "Repeated SystemUI ANR: stop presentation rather than hide instability" }
        assertEquals("Only observed framework SystemUI ANR may be handled", "android", device.currentPackageName)
        val controls = device.findObjects(By.pkg("android").clazz("android.widget.Button").text("Wait"))
        assertEquals("Expected one explicit SystemUI ANR Wait control", 1, controls.size)
        presentationSystemUiRecoveries++
        device.dumpWindowHierarchy(File(output, "systemui-anr-diagnostic-$presentationSystemUiRecoveries.xml"))
        device.takeScreenshot(File(output, "systemui-anr-diagnostic-$presentationSystemUiRecoveries.png"))
        controls.single().click()
        assertTrue("SystemUI ANR Wait did not dismiss exact dialog", device.wait(Until.gone(message), 30_000))
        File(output, "systemui-recovery.log").appendText("Recovered observed boot-time SystemUI ANR via Wait #$presentationSystemUiRecoveries\n")
    }
    private fun waitForText(text: String) {
        recoverPresentationSystemUiIfPresent()
        assertTrue("Visible label missing: $text", device.wait(Until.hasObject(By.text(text)), 30_000))
    }
    private fun revealText(text: String) {
        // Reports aggregates Room data asynchronously. A settled window may
        // still contain only its loading indicator, with no scroll container.
        // Use the existing 30s UI readiness budget; do not mistake that frame
        // for missing content or change the required financial result.
        val readyDeadline = android.os.SystemClock.uptimeMillis() + 30_000
        while (!device.hasObject(By.text(text)) && !device.hasObject(By.scrollable(true)) &&
            android.os.SystemClock.uptimeMillis() < readyDeadline) {
            android.os.SystemClock.sleep(100)
        }
        // At 150% text the account list is correctly below the summary. Exercise
        // normal scrolling instead of requiring below-fold records in the first frame.
        repeat(5) {
            if (device.hasObject(By.text(text))) return
            assertEquals(target.packageName, device.currentPackageName)
            var list: androidx.test.uiautomator.UiObject2? = null
            for (observation in 0..3) {
                try {
                    list = device.findObjects(By.scrollable(true)).maxByOrNull { it.visibleBounds.height() }
                    break
                } catch (stale: androidx.test.uiautomator.StaleObjectException) {
                    if (observation == 3) throw stale
                    // Only repeat the observation, never a money mutation or scroll.
                    device.waitForIdle()
                }
            }
            assertNotNull("No scrollable content for $text", list)
            list!!.scroll(androidx.test.uiautomator.Direction.DOWN, .65f)
            device.waitForIdle()
        }
        waitForText(text)
    }
    private fun clickText(text: String, moreResultTitle: Boolean = false) {
        waitForText(text)
        accessibilityClick(text, false, moreResultTitle)
        device.waitForIdle()
    }
    private fun revealMoney(pattern: java.util.regex.Pattern) {
        val selector = By.text(pattern)
        // Seeing the metric heading is not proof its amount is above the fold
        // at320dp/150%. Scroll to the unchanged independent910.00PLN oracle.
        repeat(5) {
            if (device.hasObject(selector)) return
            assertEquals(target.packageName, device.currentPackageName)
            var list: androidx.test.uiautomator.UiObject2? = null
            for (observation in 0..3) {
                try {
                    list = device.findObjects(By.scrollable(true)).maxByOrNull { it.visibleBounds.height() }
                    break
                } catch (stale: androidx.test.uiautomator.StaleObjectException) {
                    if (observation == 3) throw stale
                    device.waitForIdle() // Reobserve only, never retry a write.
                }
            }
            assertNotNull("No scrollable report for the independent net amount", list)
            list!!.scroll(androidx.test.uiautomator.Direction.DOWN, .65f)
            device.waitForIdle()
        }
        assertTrue("Expected net amount must be visible", device.wait(Until.hasObject(selector), 30_000))
    }
    private fun accessibilityClick(text: String, bottomOnly: Boolean, moreResultTitle: Boolean = false) {
        // Home's feature snapshot may finish loading after a bounds query. Use
        // the named native accessibility action, not a now-stale screen coordinate.
        val candidates = mutableListOf<android.view.accessibility.AccessibilityNodeInfo>()
        fun firstVisibleText(node: android.view.accessibility.AccessibilityNodeInfo): android.view.accessibility.AccessibilityNodeInfo? {
            if (node.isVisibleToUser && node.className?.toString() == "android.widget.TextView" && !node.text.isNullOrBlank()) return node
            repeat(node.childCount) { index -> node.getChild(index)?.let { firstVisibleText(it)?.let { title -> return title } } }
            return null
        }
        fun isMoreCardTitle(node: android.view.accessibility.AccessibilityNodeInfo): Boolean {
            var card: android.view.accessibility.AccessibilityNodeInfo? = node
            while (card != null && !card.isClickable) card = card.parent
            // MoreFeatureCard renders title, description, then badge. A matching
            // setting subtitle is not the destination title. Keep uniqueness and
            // the real named accessibility click; never choose an arbitrary match.
            return card != null && firstVisibleText(card) == node
        }
        fun visit(node: android.view.accessibility.AccessibilityNodeInfo) {
            val bounds = android.graphics.Rect().also(node::getBoundsInScreen)
            if (node.className?.toString() == "android.widget.TextView" && node.text?.toString() == text && node.isVisibleToUser &&
                (!bottomOnly || bounds.centerY() > device.displayHeight * .80) &&
                (!moreResultTitle || isMoreCardTitle(node))) candidates.add(node)
            repeat(node.childCount) { node.getChild(it)?.let(::visit) }
        }
        // Animated More search exposes both outgoing and incoming cards briefly.
        // Re-read until unambiguous; never pick an arbitrary duplicate or retry a click.
        val deadline = android.os.SystemClock.uptimeMillis() + 5_000
        var stableKey = ""
        var stableSince = 0L
        do {
            candidates.clear()
            val root = requireNotNull(instrumentation.uiAutomation.rootInActiveWindow)
            assertEquals(target.packageName, root.packageName.toString())
            visit(root)
            val key = candidates.singleOrNull()?.let { node ->
                val bounds = android.graphics.Rect().also(node::getBoundsInScreen)
                "${node.hashCode()}:$bounds"
            }.orEmpty()
            val now = android.os.SystemClock.uptimeMillis()
            if (key.isEmpty() || key != stableKey) { stableKey = key; stableSince = now }
            if (key.isNotEmpty() && now - stableSince >= 500) break
            android.os.SystemClock.sleep(100)
        } while (android.os.SystemClock.uptimeMillis() < deadline)
        assertEquals("Ambiguous named UI control: $text", 1, candidates.size)
        var action: android.view.accessibility.AccessibilityNodeInfo? = candidates.single()
        while (action != null && !action.isClickable) action = action.parent
        assertNotNull("No actionable parent for $text", action)
        assertEquals(target.packageName, device.currentPackageName)
        assertTrue("Native action node went stale before click: $text", action!!.refresh())
        assertTrue("Accessibility click failed for $text", action.performAction(android.view.accessibility.AccessibilityNodeInfo.ACTION_CLICK))
    }
    private fun freshBounds(text: String, bottomOnly: Boolean): List<android.graphics.Rect> {
        repeat(4) { attempt ->
            device.waitForIdle()
            try {
                return device.findObjects(By.text(text).clazz("android.widget.TextView")).map { android.graphics.Rect(it.visibleBounds) }
                    .filter { !it.isEmpty && (!bottomOnly || it.centerY() > device.displayHeight * .80) }
            } catch (stale: androidx.test.uiautomator.StaleObjectException) {
                if(attempt == 3) throw stale
                android.os.SystemClock.sleep(250) // Reacquire only; never retry a financial action.
            }
        }
        error("Unreachable")
    }
    private fun bottom(id: Int) {
        val text = label(id)
        if (websitePresentation) {
            // Current BottomNavItem explicitly exposes contentDescription = the
            // same localized label as its visible Text. Prefer its accessible
            // button; this is normal Android navigation, not a route injection.
            fun controls() = device.findObjects(By.desc(text)).filter {
                it.visibleBounds.centerY() > device.displayHeight * .80 && !it.visibleBounds.isEmpty
            }
            var backAttempts = 0
            while (controls().isEmpty() && freshBounds(text, true).isEmpty() && backAttempts < 3) {
                assertEquals(target.packageName, device.currentPackageName)
                device.pressBack()
                device.waitForIdle()
                backAttempts++
            }
            if (id == R.string.more && device.hasObject(By.text(label(R.string.more_subtitle)))) return
            val candidates = controls()
            if (candidates.isNotEmpty()) {
                assertEquals("Ambiguous current bottom navigation button: $text", 1, candidates.size)
                assertEquals(target.packageName, device.currentPackageName)
                candidates.single().click()
            } else {
                assertTrue(device.wait(Until.hasObject(By.text(text)), 30_000))
                accessibilityClick(text, true)
            }
            device.waitForIdle()
            return
        }
        // Work/settings use a full-screen destination without the bottom bar.
        // Return through the actual system Back path, never NavController.navigate.
        var backCount = 0
        while (freshBounds(text, true).isEmpty() && backCount < 3) {
            assertEquals(target.packageName, device.currentPackageName)
            device.pressBack()
            device.waitForIdle()
            backCount++
        }
        // Back from full-screen Work already restores the real More root.
        // Reselecting More intentionally rebuilds a product root (no saved
        // stack), so its outgoing search field must not receive the next edit.
        // Continue the ordinary Back -> existing More -> search route instead.
        // Continue with Free also returns to the existing More root. Do not
        // reselect that already-active tab and replace its search field while
        // the next accessibility setText is being applied.
        if (id == R.string.more && device.hasObject(By.text(label(R.string.more_subtitle)))) return
        assertTrue(device.wait(Until.hasObject(By.text(text)), 30_000))
        accessibilityClick(text, true)
        device.waitForIdle()
    }
    private fun capture(name: String) {
        recoverPresentationSystemUiIfPresent()
        assertEquals("Unexpected app foreground; stop without taking it back", target.packageName, device.currentPackageName)
        instrumentation.uiAutomation.waitForIdle(700, 5_000)
        if (android.os.Build.VERSION.SDK_INT >= 33) instrumentation.uiAutomation.clearCache()
        assertEquals(target.packageName, device.currentPackageName)
        device.dumpWindowHierarchy(File(output, "$name.xml"))
        assertTrue(device.takeScreenshot(File(output, "$name.png")))
        val root = instrumentation.uiAutomation.rootInActiveWindow
        assertNotNull("Accessibility tree absent", root)
        assertEquals(target.packageName, root.packageName.toString())
        visited.put(name)
    }
    private fun settledMoreSearchField(requireFocus: Boolean): android.view.accessibility.AccessibilityNodeInfo {
        val deadline = android.os.SystemClock.uptimeMillis() + 10_000
        var stableKey = ""
        var stableSince = 0L
        do {
            assertEquals(target.packageName, device.currentPackageName)
            val candidates = mutableListOf<android.view.accessibility.AccessibilityNodeInfo>()
            fun visit(node: android.view.accessibility.AccessibilityNodeInfo) {
                if (node.packageName?.toString() == target.packageName && node.isVisibleToUser && node.isEnabled &&
                    node.className?.toString() == "android.widget.EditText" && (!requireFocus || node.isFocused)) candidates.add(node)
                repeat(node.childCount) { index -> node.getChild(index)?.let(::visit) }
            }
            // More can replace its outgoing field after Continue with Free.
            // Reacquire only observations within the original10s field budget;
            // never retry a pointer action, text write or financial mutation.
            instrumentation.uiAutomation.rootInActiveWindow?.let { root ->
                if (root.packageName?.toString() == target.packageName) visit(root)
            }
            val field = candidates.singleOrNull()
            val bounds = android.graphics.Rect()
            val key = field?.takeIf { it.refresh() }?.let {
                it.getBoundsInScreen(bounds)
                if (bounds.isEmpty) "" else "${it.windowId}:${it.hashCode()}:$bounds:${it.isFocused}"
            }.orEmpty()
            val now = android.os.SystemClock.uptimeMillis()
            if (key.isEmpty() || key != stableKey) { stableKey = key; stableSince = now }
            if (field != null && key.isNotEmpty() && now - stableSince >= 500) return field
            android.os.SystemClock.sleep(100)
        } while (android.os.SystemClock.uptimeMillis() < deadline)
        error("No unique settled More search field, requireFocus=$requireFocus")
    }
    private fun openFromMore(id: Int, name: String, expectsProDialog: Boolean = false) {
        bottom(R.string.more)
        // Accounts also has an EditText. Wait for More's actual destination before
        // looking up the search box; waitForIdle alone doesn't await navigation.
        waitForText(label(R.string.more_subtitle))
        // Returning from full-screen Work can expose the outgoing search node
        // during the destination transition. Wait for the real window to settle
        // before setting text, and independently assert that the edit was applied.
        instrumentation.uiAutomation.waitForIdle(700, 5_000)
        val query = settledMoreSearchField(requireFocus = false)
        // Exercise the actual tap-to-focus path. After returning from the
        // paywall, an unfocused BasicTextField is not an established IME target;
        // writing through a cached outgoing node can report success without a
        // visible edit. Reacquire the focused field, never retry the write.
        val bounds = android.graphics.Rect().also(query::getBoundsInScreen)
        assertTrue("More search node must still exist before the one real tap", query.refresh())
        assertTrue("One observed real tap must focus More search", device.click(bounds.centerX(), bounds.centerY()))
        val focusedQuery = settledMoreSearchField(requireFocus = true)
        assertTrue("Focused More input must still be current before setText", focusedQuery.refresh())
        assertTrue("More search must accept the one accessibility text action", focusedQuery.performAction(
            android.view.accessibility.AccessibilityNodeInfo.ACTION_SET_TEXT,
            android.os.Bundle().apply { putCharSequence(
                android.view.accessibility.AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, label(id)) }))
        assertTrue("Search text was not applied to the settled More field", device.wait(
            Until.hasObject(By.clazz("android.widget.EditText").pkg(target.packageName).text(label(id))), 5_000))
        instrumentation.uiAutomation.waitForIdle(700, 5_000)
        capture("search-$name")
        // Dismiss only an actually observed keyboard; a blind Back can instead
        // leave More. The search result and query must survive this ordinary UI step.
        if (keyboardVisible()) {
            dismissObservedKeyboard()
            waitForText(label(R.string.more_subtitle))
            assertTrue(device.hasObject(By.clazz("android.widget.EditText")
                .pkg(target.packageName).text(label(id))))
        }
        // At340dp/150% the translated readiness/Pro banner can put RESULTS
        // below the IME. Close the observed keyboard first, then normally scroll
        // to the same required heading; never bypass search or select a route.
        revealText(label(R.string.more_results).uppercase())
        clickText(label(id), moreResultTitle = true)
        if (expectsProDialog) {
            waitForText(label(R.string.more_search_pro_required))
            waitForText(label(R.string.more_search_buy))
            waitForText(label(R.string.more_search_back))
            capture(name)
            return
        }
        assertTrue("More must actually navigate to $name", device.wait(
            Until.gone(By.text(label(R.string.more_subtitle))), 15_000))
        device.waitForIdle()
        // Android7 can transfer/reopen input focus on the destination's search
        // field. Exercise the ordinary user Back there as well, only if the IME
        // is actually visible; never navigate directly or skip the record oracle.
        dismissObservedKeyboard()
        assertFalse("Closing the destination IME must not return to More",
            device.hasObject(By.text(label(R.string.more_subtitle))))
        capture(name)
    }
    private fun dismissObservedKeyboard() {
        if (!keyboardVisible()) return
        // Old UiAutomator's transport boolean is not the UI result. One action,
        // followed by observed keyboard/query/destination assertions, no retry.
        device.pressBack()
        device.waitForIdle()
        val deadline = android.os.SystemClock.uptimeMillis() + 5_000
        while (keyboardVisible() && android.os.SystemClock.uptimeMillis() < deadline) {
            android.os.SystemClock.sleep(100)
        }
        assertFalse("Observed keyboard must close", keyboardVisible())
    }
    private fun keyboardVisible(): Boolean {
        if (instrumentation.uiAutomation.windows.any {
                it.type == android.view.accessibility.AccessibilityWindowInfo.TYPE_INPUT_METHOD
            }) return true
        // Android7 can omit TYPE_INPUT_METHOD while its visible hierarchy still
        // contains the keyboard. Observe the actual configured IME, not a guessed
        // coordinate or blind Back that could leave More. No installed-app scan.
        val component = android.provider.Settings.Secure.getString(target.contentResolver,
            android.provider.Settings.Secure.DEFAULT_INPUT_METHOD)
        val imePackage = component?.let(android.content.ComponentName::unflattenFromString)?.packageName
        return imePackage != null && device.hasObject(By.pkg(imePackage))
    }
    private suspend fun verifyMoney() {
        val db = database.databaseFor(owner)
        val rows = db.transactionDao().getAllTransactionsSnapshot()
        assertEquals(if (premiumMode == "MOCK_ACTIVE") 30 else 10, rows.size)
        assertTrue(rows.all { it.ownerUserId == owner.value && it.currencyCode == "PLN" })
        val current = rows.filter { java.time.YearMonth.from(LocalDate.ofEpochDay(it.dateEpochDay)) == java.time.YearMonth.now() }
        assertEquals(10, current.size)
        assertEquals(100_000L, current.filter { it.type == "INCOME" }.sumOf { it.amountMinorUnits })
        assertEquals(9_000L, current.filter { it.type != "INCOME" }.sumOf { it.amountMinorUnits })
        val history = rows.filter { it !in current }
        assertEquals(if (premiumMode == "MOCK_ACTIVE") 20 else 0, history.size)
        assertEquals(0L, history.sumOf { if (it.type == "INCOME") it.amountMinorUnits else -it.amountMinorUnits })
        assertEquals(91_000L, db.accountDao().getAllAccountsSnapshot().single { it.id == "ui-pln" }.balanceMinorUnits)
    }

    /** Real Room records for a new UUID-bound synthetic owner only; this does not change the ordinary qualification oracle. */
    private suspend fun seedWebsitePresentation() {
        val today = LocalDate.now(DemoDataset.zone)
        val date = if (websiteRefinements) LocalDate.parse(requireNotNull(args.getString("kovaWebsiteAsOf"))) else today
        check(!websiteRefinements || (date == LocalDate.of(2026, 12, 1) && date <= today && date >= today.minusDays(1))) {
            "Refinements must reuse the exact main presentation fixture's date"
        }
        val original = DemoDataset.create(date, owner.value)
        // The historic demo catalogue predates canonical category IDs and strict
        // unique names. A demo custom category called “Wynagrodzenie” cannot
        // coexist with the current app's seeded system_inc_salary in Polish.
        // Keep the fictional name/financial records, but use the real canonical
        // ID wherever the current built-in library already owns that name.
        val canonicalLibrary = (CategoryLibrary.defaultExpenseCategories(localized::getString).map { it.copy(type = "EXPENSE") } +
            CategoryLibrary.defaultIncomeCategories(localized::getString).map { it.copy(type = "INCOME") }).map { it.withStableId() }
        fun mergedForStartup(categories: List<SavedCategory>) = categories + canonicalLibrary.filter { candidate ->
            categories.none { it.id == candidate.id || (it.systemId != null && it.systemId == candidate.systemId) }
        }
        val historicFixtureError = runCatching { validateCategoryHierarchy(mergedForStartup(original.categories)) }.exceptionOrNull()
        assertTrue("Historic presentation fixture must expose its canonical-name conflict",
            historicFixtureError is IllegalArgumentException && historicFixtureError.message == "Category names must be unique within their type")
        val remappedCategories = original.categories.map { category ->
            val canonical = canonicalLibrary.singleOrNull { candidate ->
                categoryTypeKey(candidate.type) == categoryTypeKey(category.type) && categoryNameKey(candidate.name) == categoryNameKey(category.name)
            }
            if (canonical != null) category.copy(id = canonical.id, systemId = canonical.systemId) else category
        }
        val mappedIds = original.categories.zip(remappedCategories).associate { (before, after) -> before.id to after.id }
        val fixture = original.copy(categories = remappedCategories,
            payments = original.payments.map { payment -> payment.copy(categoryId = payment.categoryId?.let { mappedIds[it] ?: it }) })
        validateCategoryHierarchy(mergedForStartup(fixture.categories))
        val mappingsChanged = original.categories.zip(fixture.categories).count { (before, after) -> before.id != after.id }
        assertTrue(mappingsChanged > 0)
        val db = database.databaseFor(owner)
        assertTrue(db.transactionDao().getAllTransactionsSnapshot().isEmpty())
        db.withTransaction {
            // Same explicit zero-bootstrap allowance as OfflinePresentationDemoTest,
            // restricted here to the new synthetic UUID owner's database.
            db.accountDao().getAllAccountsSnapshot().takeIf { it.isNotEmpty() }?.let {
                val bootstrap = it.single()
                check(bootstrap.id == "Main" && bootstrap.name == "Main" && bootstrap.balanceMinorUnits == 0L &&
                    bootstrap.sharedFamilyId == null && !bootstrap.isArchived &&
                    (bootstrap.ownerUserId == null || bootstrap.ownerUserId == owner.value))
                db.accountDao().deleteAccount(bootstrap)
            }
            assertTrue(DemoDatabaseInstaller.install(db, fixture, false))
        }
        val balances = fixture.openingBalances.toMutableMap()
        fixture.transactions.forEach { tx ->
            assertTrue(tx.date <= date && tx.ownerUserId == owner.value && tx.amountMinorUnits > 0)
            balances[tx.accountId] = balances.getValue(tx.accountId) + if (tx.type == "INCOME") tx.amountMinorUnits else -tx.amountMinorUnits
            tx.transferAccountId?.let { balances[it] = balances.getValue(it) + tx.amountMinorUnits }
        }
        // A sample taken on day one of a month must show understandable current activity.
        // These are additional explicit fictional records, not moved historical transactions.
        val todayExtras = listOf(Triple("Wynagrodzenie", 155000L, "INCOME"),
            Triple("Jedzenie", 8700L, "EXPENSES"), Triple("Transport", 2900L, "EXPENSES"))
        todayExtras.forEachIndexed { index, (category, amount, type) ->
            val label = listOf("Zaliczka na wypłatę", "Zakupy spożywcze", "Bilet kolejowy")[index]
            val definition = fixture.categories.single { it.name == category }
            assertTrue(budget.insertTransactionForOwner(ExpenseCategory(name = category, accountId = "demo-current",
                colorArgb = definition.colorArgb, iconName = definition.iconName, amountMinorUnits = amount,
                currencyCode = "PLN", type = type, ownerUserId = owner.value, merchantName = label, date = date,
                systemId = definition.systemId,
                timestamp = date.atTime(8 + index * 2, 0).atZone(DemoDataset.zone).toInstant().toEpochMilli(),
                clientOperationId = ClientOperationId("demo-today-$index-${owner.value}")), owner) is CreateTransactionResult.Created)
            balances["demo-current"] = balances.getValue("demo-current") + if (type == "INCOME") amount else -amount
        }
        assertEquals(balances, db.accountDao().getAllAccountsSnapshot().associate { it.id to it.balanceMinorUnits })
        assertEquals(fixture.transactions.size + todayExtras.size, db.transactionDao().countAllTransactions())
        if (websiteRefinements) {
            // Independent oracle from the main run's actual Accounts screenshot
            // and XML. Preserve the same fictional financial snapshot, even
            // if the separate UI refinement crosses Warsaw midnight.
            assertEquals(192, db.transactionDao().countAllTransactions())
            assertEquals(mapOf("demo-current" to 866205L, "demo-savings" to 1120000L, "demo-cash" to 27771L), balances)
        }
        assertEquals(fixture.transactions.size, fixture.transactions.map { it.id }.distinct().size)
        fixture.occurrences.forEach { occurrence ->
            val tx = fixture.transactions.single { it.id == occurrence.linkedTransactionId }
            assertEquals(tx.amountMinorUnits, occurrence.actualAmountMinorUnits)
            assertEquals(tx.date.toEpochDay(), occurrence.actualDateEpochDay)
        }
        db.goalDao().insertGoals(listOf(BudgetGoal(id = "demo-income-goal", category = "Wynagrodzenie", goalType = "INCOME",
            targetMinorUnits = 620000, currencyCode = "PLN", ownerUserId = owner.value).toEntity()))
        assertTrue(createWork(CreateWorkProfileCommand(profileId = WorkProfileId("demo-employment"),
            operationId = ClientOperationId("demo-employment-create"), expectedOwnerId = owner,
            displayName = "Studio projektowe", employerSourceName = "Fikcyjny pracodawca",
            residenceCountryCode = "PL", workCountryCode = "PL", employerCountryCode = "PL",
            payrollJurisdictionCode = "PL", taxJurisdictionCode = "PL", workplaceZoneId = "Europe/Warsaw",
            engagementKindCode = EngagementKindId.EMPLOYMENT.value,
            compensation = CompensationInput(CompensationType.HOURLY, "45.00", "PLN", CompensationPeriodBasis.HOURLY,
                date.minusDays(90)))) is WorkProfileCommandResult.Applied)
        repeat(5) { index ->
            assertTrue(workSchedules.createManual(CreateManualShiftCommand(
                occurrenceId = ShiftOccurrenceId("demo-shift-$index"), operationId = ClientOperationId("demo-shift-create-$index"),
                workProfileId = WorkProfileId("demo-employment"), workDate = date.plusDays(index.toLong()),
                zoneId = "Europe/Warsaw", interval = ShiftIntervalInput(java.time.LocalTime.of(8, 0), java.time.LocalTime.of(16, 0), false),
                expectedOwnerId = owner)) is WorkScheduleCommandResult.OccurrenceApplied)
        }
        File(output, "fixture.json").writeText(JSONObject().put("status", "PASS").put("data", "FICTIONAL_SYNTHETIC_ONLY")
            .put("dataset", DemoDataset.VERSION).put("asOf", date.toString()).put("accounts", fixture.accounts.size)
            .put("transactions", fixture.transactions.size + todayExtras.size).put("explicitTodayRecords", todayExtras.size).put("occurrences", fixture.occurrences.size)
            .put("budgets", fixture.goals.size).put("incomeGoals", 1).put("workProfiles", 1).put("workShifts", 5)
            .put("balanceReconciliation", "PASS").put("occurrenceLinks", "PASS")
            .put("accountBalancesMinorUnits", JSONObject(balances)).put("totalBalanceMinorUnits", balances.values.sum())
            .put("matchesMainFixtureOracle", websiteRefinements)
            .put("canonicalCategoryContract", "PASS").put("canonicalCategoryMappings", mappingsChanged)
            .put("historicFixtureConflict", historicFixtureError?.message)
            .put("premium", "INSTRUMENTATION_ONLY_MOCK_ACTIVE_NOT_PLAY").toString(2))
    }

    @Test fun websitePresentationScreens() {
        check(websitePresentation && !websiteRefinements)
        recoverPresentationSystemUiIfPresent()
        OrdinaryNavigationActivity.launch().use {
            try {
                // Current production navigation semantics provide the localized
                // text AND named content-description. Observe either, no guessed
                // coordinates or direct NavigationController route.
                for (id in listOf(R.string.more, R.string.notes)) {
                    val title = label(id)
                    recoverPresentationSystemUiIfPresent()
                    assertTrue("Current bottom navigation missing: $title",
                        device.wait(Until.hasObject(By.desc(title)), 30_000) || device.hasObject(By.text(title)))
                }
                capture("home")
                bottom(R.string.more)
                waitForText(label(R.string.more_subtitle))
                capture("more")
                val scroller = device.findObjects(By.scrollable(true)).maxByOrNull { it.visibleBounds.height() }
                if (scroller != null && scroller.scroll(androidx.test.uiautomator.Direction.DOWN, .85f)) {
                    device.waitForIdle()
                    capture("more-scroll")
                }
                bottom(R.string.home)
                openFromMore(R.string.accounts, "accounts")
                revealText("Konto osobiste")
                capture("accounts-record-visible")
                openFromMore(R.string.transactions, "transactions")
                openFromMore(R.string.goals_limits, "budgets")
                openFromMore(R.string.recurring_payments, "recurring")
                openFromMore(R.string.work_income_title, "work")
                openFromMore(R.string.financial_calendar_label, "calendar")
                openFromMore(R.string.reports_btn, "reports")
                bottom(R.string.notes)
                waitForText(label(R.string.notes_tab))
                capture("notes")
                openFromMore(R.string.settings, "settings")
                bottom(R.string.home)
                revealText(label(R.string.expense_btn))
                clickText(label(R.string.expense_btn))
                capture("add-expense")
                device.pressBack()
                device.waitForIdle()
                openFromMore(R.string.goals_limits, "budgets-revisited")
                revealText(label(R.string.income_goal_tab))
                clickText(label(R.string.income_goal_tab))
                revealText("Wynagrodzenie")
                capture("income-goal")
                clickText("Wynagrodzenie")
                waitForText(label(R.string.edit))
                capture("income-detail")
                assertTrue("Firebase must stay uninitialized", com.google.firebase.FirebaseApp.getApps(target).isEmpty())
            } catch (failure: Throwable) {
                // The verified task-owned AVD can show the instrumentation's
                // auxiliary process/system dialog. Keep diagnostic-only evidence
                // distinctly named; this is never an approved presentation image.
                presentationFailureForeground = device.currentPackageName
                val safeDiagnosticPackages = setOf(target.packageName, target.packageName + ".test", "android", "com.android.systemui",
                    "com.android.launcher3", "com.google.android.apps.nexuslauncher", "com.android.permissioncontroller")
                if (presentationFailureForeground in safeDiagnosticPackages) {
                    device.dumpWindowHierarchy(File(output, "failure-diagnostic.xml"))
                    device.takeScreenshot(File(output, "failure-diagnostic.png"))
                }
                throw failure
            }
        }
    }

    /** Focused presentation quality refinement of three screens only. The report
     * must be fully rendered over a real historical period; the expense form is
     * captured through the non-quick Home add route, never submitted; Work shows
     * the read-only expanded profile rather than its collapsed header. */
    @Test fun websitePresentationRefinements() {
        check(websitePresentation && websiteRefinements)
        recoverPresentationSystemUiIfPresent()
        OrdinaryNavigationActivity.launch().use {
            try {
                for (id in listOf(R.string.more, R.string.notes)) {
                    val title = label(id)
                    recoverPresentationSystemUiIfPresent()
                    assertTrue("Current bottom navigation missing: $title",
                        device.wait(Until.hasObject(By.desc(title)), 30_000) || device.hasObject(By.text(title)))
                }
                openFromMore(R.string.reports_btn, "reports-initial-diagnostic")
                // The initial loading toolbar briefly shows “Ten miesiąc”;
                // once the real report profile/defaults load it may legitimately
                // switch to the fixture's configured 90D preset. Wait for actual
                // content first, then select 90D via visible control ONLY when
                // it is not already the observed active preset.
                assertTrue("Actual report data snapshot did not settle", device.wait(
                    Until.hasObject(By.text(label(R.string.reports_financial_snapshot))), 60_000))
                val ninety = label(R.string.report_period_90d)
                if (!device.hasObject(By.pkg(target.packageName).text(ninety))) {
                    val month = label(R.string.report_period_this_month)
                    waitForText(month)
                    val dateControl = device.findObjects(By.pkg(target.packageName).text(month)).filter { candidate ->
                        candidate.visibleBounds.centerY() < device.displayHeight * .25 && !candidate.visibleBounds.isEmpty
                    }
                    assertEquals("Unique visible report period control", 1, dateControl.size)
                    dateControl.single().click()
                    device.waitForIdle()
                    waitForText(ninety)
                    clickText(ninety)
                }
                waitForText(ninety)
                waitForText(label(R.string.reports_financial_snapshot))
                revealText(label(R.string.net_cashflow_label))
                // Require a genuine rendered cashflow metric, not just toolbar.
                assertTrue(device.hasObject(By.text(label(R.string.net_cashflow_label))))
                capture("reports")

                bottom(R.string.home)
                // Home's quick expense tile intentionally auto-opens calculator
                // and cancels BACK to Home. The distinct visible floating add
                // button is the real non-quick AddTransaction route.
                val floatingAdd = label(R.string.add_transaction_title)
                assertTrue(device.wait(Until.hasObject(By.pkg(target.packageName).desc(floatingAdd)), 30_000))
                val addControls = device.findObjects(By.pkg(target.packageName).desc(floatingAdd))
                assertEquals("Unique visible Home floating transaction button", 1, addControls.size)
                addControls.single().click()
                waitForText(label(R.string.add_expense_subtitle))
                // AddTransactionSectionLabel renders these localized headings
                // in uppercase (observed native KWOTA/KATEGORIA, not the raw
                // resource casing). Match the actual visible presentation.
                val appLocale = java.util.Locale.forLanguageTag("pl")
                waitForText(label(R.string.amount_label).uppercase(appLocale))
                revealText(label(R.string.category_label_simple).uppercase(appLocale))
                assertFalse("Non-quick expense form must not be obscured by calculator modal", device.hasObject(By.text(label(R.string.calculator_title))))
                capture("add-expense")

                // Work's root was already fully captured in the main PASS.
                // Expansion is an optional presentation improvement, after
                // both required replacements. Record if no usable expansion.
                val workStatus = File(output, "work-refinement-status.json")
                fun unavailable(failure: Throwable) {
                    workStatus.writeText(JSONObject().put("status", "NOT_CAPTURED")
                        .put("reason", failure.javaClass.simpleName).put("scope", "Use previously verified main Work root").toString(2))
                }
                try {
                    device.pressBack()
                    device.waitForIdle()
                    openFromMore(R.string.work_income_title, "work-collapsed-diagnostic")
                    waitForText("Studio projektowe")
                    // Name is inside its native expand toggle. No edit, archive,
                    // shift or payment action is invoked.
                    clickText("Studio projektowe")
                    revealText(label(R.string.work_hours_planned))
                    capture("work")
                    workStatus.writeText(JSONObject().put("status", "PASS").put("nativeExpandedMetric", label(R.string.work_hours_planned)).toString(2))
                } catch (failure: AssertionError) { unavailable(failure) }
                catch (cancelled: CancellationException) { throw cancelled }
                catch (failure: Exception) { unavailable(failure) }

                runBlocking {
                    val db = database.databaseFor(owner)
                    assertEquals(192, db.transactionDao().countAllTransactions())
                    assertEquals(mapOf("demo-current" to 866205L, "demo-savings" to 1120000L, "demo-cash" to 27771L),
                        db.accountDao().getAllAccountsSnapshot().associate { account -> account.id to account.balanceMinorUnits })
                }
                assertTrue("Firebase must stay uninitialized", com.google.firebase.FirebaseApp.getApps(target).isEmpty())
            } catch (failure: Throwable) {
                presentationFailureForeground = device.currentPackageName
                if (presentationFailureForeground in setOf(target.packageName, target.packageName + ".test", "android", "com.android.systemui",
                        "com.android.launcher3", "com.google.android.apps.nexuslauncher", "com.android.permissioncontroller")) {
                    device.dumpWindowHierarchy(File(output, "failure-diagnostic.xml"))
                    device.takeScreenshot(File(output, "failure-diagnostic.png"))
                }
                throw failure
            }
        }
    }

    @Test fun normalNavigationReportsLifecycleAndActivityBoundary() {
        check(!websitePresentation)
        OrdinaryNavigationActivity.launch().use { scenario ->
            try {
            waitForText(label(R.string.more))
            waitForText(label(R.string.notes)) // Wait for the asynchronous local feature snapshot.
            capture("home")
            openFromMore(R.string.accounts, "accounts")
            revealText("KOVA UI PLN")
            capture("accounts-record-visible")
            openFromMore(R.string.transactions, "transactions")
            openFromMore(R.string.reports_btn, "reports-loading-or-ready", expectsProDialog = premiumMode == "FREE")
            if (KovaReleaseContract.current.localPremiumEnabled && premiumMode == "FREE") {
                // Current unified search deliberately keeps Pro discoverable and
                // offers Buy / Back to More instead of silently opening a paid route.
                clickText(label(R.string.more_search_buy))
                revealText(label(R.string.premium_continue_free))
                capture("reports-premium-required")
                assertFalse(device.hasObject(By.text(label(R.string.net_cashflow_label))))
                clickText(label(R.string.premium_continue_free))
            } else {
            revealText(label(R.string.net_cashflow_label))
            // API24/25's real UI can format PLN as "zł", including the RU
            // locale. Both are valid representations of this fixture's PLN;
            // keep the independent exact amount and verify ISO PLN in Room.
            val expectedNet = java.util.regex.Pattern.compile("(?s).*(?<![\\d.,−+\\-])\\+?910[.,]00[\\s\\u00a0\\u202f]*(?:PLN|zł)(?![A-Za-z]).*")
            revealMoney(expectedNet)
            capture("reports-positive")
            val texts = device.findObjects(By.clazz("android.widget.TextView")).mapNotNull { it.text }
            assertTrue("Expected independently calculated positive net910.00 with PLN currency", texts.any { expectedNet.matcher(it).matches() })
            }
            for ((id, name) in listOf(R.string.work_income_title to "work",
                R.string.financial_calendar_label to "calendar", R.string.tax_center_label to "tax")) {
                openFromMore(id, name, expectsProDialog = premiumMode == "FREE")
                if (premiumMode == "FREE") {
                    clickText(label(R.string.more_search_back))
                    waitForText(label(R.string.more_subtitle))
                    capture("$name-pro-declined")
                }
            }
            if (premiumMode == "FREE") {
                openFromMore(R.string.scan_label, "scan-premium-required", expectsProDialog = true)
                clickText(label(R.string.more_search_back))
                waitForText(label(R.string.more_subtitle))
            }
            openFromMore(R.string.goals_limits, "goals-budgets")
            openFromMore(R.string.recurring_payments, "recurring")
            bottom(R.string.notes)
            capture("notes")
            openFromMore(R.string.settings, "settings")
            // A plain Settings PASS does not prove the parameterized Setting
            // route used by More's direct controls is in the active graph.
            // The ordinary-v12 SAF replay found this real missing-route crash.
            openFromMore(R.string.encrypted_backup_export, "settings-export-focus")
            revealText(label(R.string.encrypted_backup_export))
            capture("settings-export-visible")
            scenario.recreate()
            revealText(label(R.string.encrypted_backup_export))
            capture("settings-export-recreated")
            bottom(R.string.home)
            scenario.recreate()
            waitForText(label(R.string.more))
            capture("home-recreated")
            scenario.moveToState(androidx.lifecycle.Lifecycle.State.CREATED)
            scenario.moveToState(androidx.lifecycle.Lifecycle.State.RESUMED)
            waitForText(label(R.string.more))
            capture("home-resumed")
            runBlocking { verifyMoney() }
            runBlocking { assertTrue(database.databaseFor(owner).taxDao().getTaxProfiles(owner.value).first().isEmpty()) }
            assertTrue("Firebase must stay uninitialized", com.google.firebase.FirebaseApp.getApps(target).isEmpty())
            assertTrue("Unexpected external activity launch", starts.all { start ->
                start.optString("component").startsWith(target.packageName + "/") ||
                    start.optString("component") == target.packageName + ".test/androidx.test.core.app.InstrumentationActivityInvoker\$EmptyActivity"
            })
            } catch (failure: Throwable) {
                // Capture before the activity scope tears down the failing UI.
                // Evidence collection must never take another app's foreground.
                if (device.currentPackageName == target.packageName) {
                    device.dumpWindowHierarchy(File(output, "failure.xml"))
                    device.takeScreenshot(File(output, "failure.png"))
                }
                throw failure
            }
        }
    }

    @After fun evidence() {
        instrumentation.removeMonitor(monitor)
        if (::output.isInitialized && device.currentPackageName == target.packageName) {
            device.dumpWindowHierarchy(File(output, "last-observed.xml"))
            device.takeScreenshot(File(output, "last-observed.png"))
        }
        if (::output.isInitialized) File(output, "observations.json").writeText(JSONObject()
            .put("screensReached", visited).put("activityStarts", JSONArray(starts))
            .put("scope", "Actual ordinary navigation; owner/session synthetic. JUnit result separate. Not all Binder IPC, process death, CRUD or human accessibility.")
            .put("premiumMode", premiumMode).put("licenceSource", "INSTRUMENTATION_ONLY_MOCK_NOT_PLAY")
            .put("activityLaunchPolicy", if (android.os.Build.VERSION.SDK_INT < 28)
                "ACTUAL_RESUMED_LIFECYCLE_45000MS_NOT_GLOBAL_LOOPER_IDLE" else "UNCHANGED_ACTIVITY_SCENARIO")
            .put("fontScale", target.resources.configuration.fontScale).put("language", args.getString("kovaUiLanguage"))
            .put("theme", args.getString("kovaUiTheme"))
            .put("presentationSystemUiRecoveries", presentationSystemUiRecoveries)
            .put("presentationFailureForeground", presentationFailureForeground).toString(2))
        // Restore process locale only; never modify the installed guest's preferences.
        com.kova.budget.applyAppLocale("en")
    }
}
