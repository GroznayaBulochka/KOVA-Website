package com.kova.budget.gallery

import android.app.Application
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.onNodeWithTag
import androidx.lifecycle.SavedStateHandle
import com.kova.budget.domain.RefundPolicy
import com.kova.budget.domain.achievements.AchievementId
import com.kova.budget.domain.features.*
import com.kova.budget.ui.AddTransaction.AddTransactionScreen
import com.kova.budget.ui.AddTransaction.AddTransactionViewModel
import com.kova.budget.ui.More.MoreScreen
import com.kova.budget.ui.More.MoreScreenMetrics
import com.kova.budget.ui.Settings.*
import com.kova.budget.ui.kovaCanvasBackground
import com.kova.budget.ui.main.TopLevelDestination
import io.mockk.mockk
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Website-only native snapshots. No real account, license, payment, or database. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class, qualifiers = "en-rUS-w480dp-h1067dp-360dpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebExtraCaptureTest : WebsiteGalleryHost() {
    private val d = DailyGalleryData

    @Before fun plainBackdrop() {
        RuntimeEnvironment.getApplication().seasonalPreferences().edit().putBoolean(SEASONAL_ENABLED, false).apply()
    }

    @Test fun more() {
        val entitlements = UserEntitlements(premium = true)
        val data = UserProgressSnapshot(ProgressMetric.entries.associateWith { 1000L })
        val trophies = AchievementId.entries.toSet()
        val features = KovaFeatureId.entries.toSet()
        val states = FeatureAccessEngine().resolveFeatureStates(
            KovaFeatureRegistry.definitions, UserFeaturePreferences(true, features, emptySet(), features),
            data, trophies, entitlements, false, KovaReleaseContract.KOVA_PHONE_LOCAL_FREEMIUM_V1
        )
        val access = FeatureAccessSnapshot(states, data, trophies, KovaCapabilityId.entries.toSet(), entitlements,
            DeveloperEntitlement(false, DeveloperEntitlementSource.NONE, null), false)
        val metrics = MoreScreenMetrics(accountsCount = d.accounts.size, transactionsCount = d.transactions.size,
            activeBudgetsCount = d.goals.size, activeRecurringPaymentsCount = d.payments.size,
            notebookNotesCount = d.notes.size)
        mount(TopLevelDestination.MORE) {
            MoreScreen({}, metrics, states, access, onFeatureOrderChange = {}, onCustomizeNavigation = {})
        }
        compose.mainClock.advanceTimeBy(1800L)
        compose.onNodeWithTag("more-options").assertIsDisplayed()
        shot("more", "Accounts")
    }

    @Test fun settings() {
        val state = SettingsOverviewState(
            settings = gallerySettings, widgetEnabled = true, paymentDetectionEnabled = false,
            hasNotificationAccess = false, passcodeConfigured = false, deviceLockAvailable = true,
            developerOptionsVisible = false, developerModeEnabled = false, showTaxCenter = true,
            showLifePlanner = true, showPaymentDetection = true, showLocalFamily = true,
        )
        val actions = SettingsOverviewActions(
            onBack = {}, onNavigateToSupport = {}, onSelectLanguage = {}, onSelectCurrency = {},
            onSelectAppColors = {}, onSelectWidgetColors = {}, onNavigateToNotifications = {},
            onWidgetEnabledChanged = {}, onPaymentDetectionChanged = {}, onOpenNotificationAccess = {},
            onAmountsHiddenChanged = {}, onConfigurePasscode = {}, onAppLockChanged = {},
            onBiometricUnlockChanged = {}, onExportData = {}, onExportEncryptedData = {}, onExportCsv = {},
            onImportData = {}, onImportEncryptedData = {}, onGooglePlayBackup = {}, onGoogleAccount = {},
            onDeleteCloudAccount = {}, onNavigateToTaxCenter = {}, onNavigateToLifePlanner = {},
            onNavigateToThirdPartyLicenses = {}, onNavigateToFeatureSettings = {},
            onDeveloperModeChanged = {}, onNavigateToDeveloperDashboard = {},
        )
        mount(TopLevelDestination.MORE) {
            Box(Modifier.fillMaxSize().kovaCanvasBackground()) { SettingsOverview(state, actions) }
        }
        compose.mainClock.advanceTimeBy(1800L)
        compose.onNodeWithTag("settings-search").assertIsDisplayed()
        shot("settings", "Settings")
    }

    @Test fun addExpense() {
        val vm = AddTransactionViewModel(SavedStateHandle(), mockk(relaxed = true), RefundPolicy())
        val accounts = d.accounts.mapIndexed { i, a ->
            if (i == 0) a.copy(balanceMinorUnits = a.balanceMinorUnits + 1976679L - d.totalBalanceMinor) else a
        }
        val expenses = d.categories.filter { it.type == "EXPENSE" }
        mount {
            AddTransactionScreen(
                onBack = {}, initialTransactionType = "EXPENSES", initialAmount = 2450L,
                initialCategoryId = expenses.first { it.name == "Groceries" }.id,
                initialCurrencyCode = d.currency, initialDateEpochDay = d.asOf.toEpochDay(),
                initialMerchantName = "Oak Street Market", accounts = accounts,
                selectedAccount = accounts.first().name, onSelectAccount = {},
                onAddCategory = { _, _, done -> done(false) }, appSettings = gallerySettings,
                expenseCategories = expenses, incomeCategories = d.categories.filter { it.type == "INCOME" },
                onExpenseCategoriesUpdated = {}, onIncomeCategoriesUpdated = {},
                allTransactions = d.transactions, notebookNotes = d.notes, onNotebookNotesUpdated = {},
                showNotes = true, addTransactionViewModel = vm, spendingGoals = d.goals, spendingGoalOwnerId = d.owner,
            )
        }
        compose.mainClock.advanceTimeBy(1800L)
        compose.onNodeWithTag("add-transaction-form-viewport").assertIsDisplayed()
        shot("add-expense")
    }
}
