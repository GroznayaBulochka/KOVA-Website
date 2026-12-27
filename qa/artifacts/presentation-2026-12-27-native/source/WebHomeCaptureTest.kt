package com.kova.budget.gallery

import androidx.compose.runtime.*
import androidx.compose.ui.graphics.asAndroidBitmap
import java.io.File
import com.kova.budget.data.local.entities.KovaScoreSnapshotEntity
import com.kova.budget.domain.forecast.*
import com.kova.budget.domain.model.*
import com.kova.budget.domain.workui.*
import com.kova.workincome.domain.*
import com.kova.budget.ui.Settings.SEASONAL_ENABLED
import com.kova.budget.ui.Settings.seasonalPreferences
import java.time.ZoneId
import android.app.Application
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.test.*
import androidx.compose.ui.unit.dp
import com.kova.budget.R
import com.kova.budget.data.formatPrivateMoney
import com.kova.budget.remediation.SimpleMoneyAggregator
import com.kova.budget.ui.Accounts.AccountsScreen
import com.kova.budget.ui.Budget.*
import com.kova.budget.ui.HEADER_BALANCE_CARD_TAG
import com.kova.budget.ui.main.KovaOverviewFloatingAdd
import com.kova.budget.ui.main.TopLevelDestination
import com.kova.core.finance.CurrencyCode
import com.kova.core.finance.Money
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The same synthetic USD ledger feeds every route, including the real Home projections. */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class, qualifiers = "en-rUS-w480dp-h1067dp-360dpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebHomeCaptureTest : WebsiteGalleryHost() {
    private val d = DailyGalleryData
    // Match the opening funds used by the companion tablet and watch previews.
    private val balance = 1976679L
    private val accounts = d.accounts.mapIndexed { i, a ->
        if (i == 0) a.copy(balanceMinorUnits = a.balanceMinorUnits + balance - d.totalBalanceMinor) else a
    }
    private val aggregator = SimpleMoneyAggregator()

    private val date = d.asOf
    private val period = BudgetFundingPeriod(date.withDayOfMonth(1), date)
    private fun usd(minor: Long) = Money.ofMinorUnits(minor, CurrencyCode.USD)
    private val funding = BudgetFundingProjection(
        WorkForecastScenario.EXPECTED, period, CurrencyCode.USD, usd(100000), usd(60000), usd(40000),
        usd(balance), usd(0), usd(8500), usd(balance-8500), usd(0), usd(balance-48500), null,
        WorkForecastCompleteness.COMPLETE,
    )
    private val zone = ZoneId.systemDefault()
    private val shift = NextShiftUiSummary(
        ShiftOccurrenceId("shift"), WorkProfileId("office"), date.plusDays(1),
        date.plusDays(1).atTime(9, 0).atZone(zone).toInstant(),
        date.plusDays(1).atTime(17, 0).atZone(zone).toInstant(),
        zone.id, ShiftOverrideState.NONE,
    )
    private val model = WorkIncomeHomeCardModel(
        1, "Office", shift, WorkPeriodUiSummary(
            period.start, period.endInclusive, 480, 480, 480, usd(36000), usd(28000),
            null, WorkIncomeUiCompleteness.ESTIMATED, emptyList(), hasPricedWork = true,
        ), null, true, true, false, earnings = HomeWorkEarnings(HomeWorkEarningsKind.NET, usd(28000)),
    )
    private val score = KovaScoreSnapshotEntity(score = 89, level = "", factorScoresJson = "{}", confidence = "High")
    private val projection = ForecastResult(
        ForecastScenarioType.EXPECTED, listOf(ForecastPoint(date.plusDays(30), 21520.40)),
        ForecastConfidence.HIGH, 0.0, 0.0, 21520.40, emptyList(), emptyList(), endBalanceMoney = usd(2152040),
    )

    @Test fun currentHome() {
        val theme = gallerySettings.themeMode.lowercase()
        org.robolectric.RuntimeEnvironment.getApplication().seasonalPreferences().edit().putBoolean(SEASONAL_ENABLED, false).apply()
        gallerySettings = gallerySettings.copy(themeMode = theme.uppercase())
        var collapsed by mutableStateOf(false)
        val incomes = d.categories.filter { it.type == "INCOME" }
        val expenses = d.categories.filterNot { it.type == "INCOME" }
        val summary = runBlocking {
            requireNotNull(buildBudgetSummary(d.transactions, accounts, gallerySettings, "Month", d.asOf,
                expenses, incomes, aggregator))
        }
        val trend = runBlocking {
            buildBalanceTrendSummary(d.transactions, d.asOf, "30D", "ALL", aggregator, CurrencyCode.USD)
        }
        assertEquals(d.monthIncomeMinor, summary.totalIncome.minorUnits)
        assertEquals(d.monthExpensesMinor, summary.totalExpenses.minorUnits)
        assertEquals(balance, summary.totalBalance.minorUnits)
        mount {
            Box(Modifier.fillMaxSize()) {
                HomeScreen(listState = rememberLazyListState(), totalBalance = summary.totalBalance.majorUnits,
                    totalIncome = summary.totalIncome.majorUnits, totalExpenses = summary.totalExpenses.majorUnits,
                    currencyCode = d.currency, selectedDate = d.asOf, selectedTab = "Month",
                    customStartDate = null, customEndDate = null, profileIconName = "Person", profileImageUri = "",
                    amountsHidden = false, selectedTransactionType = "ALL", balanceTrendValues = trend.values,
                    selectedBalanceChartRange = "30D", balanceTrendChangePercent = trend.changePercent,
                    balanceTrendComparisonLabel = stringResource(R.string.vs_previous_30d),
                    balanceHeroCollapseProgress = if (!collapsed) 0f else 1f,
                    displayedCategories = groupDisplayedCategories(d.monthTransactions, "ALL"),
                    periodCategories = d.monthTransactions, savedExpenseCategories = expenses, savedIncomeCategories = incomes,
                    accounts = accounts, spendingCategories = summary.spendingCategories,
                    spendingSubcategories = summary.spendingSubcategories, showBudgets = true,
                    showForecast = true, showKovaScore = true, showNetWorth = true, showWorkIncome = true,
                    kovaScore = score, forecast = projection, netWorth = usd(balance),
                    today = date, budgetFunding = funding, workIncomeHome = model,
                    accountFilter = { OverviewAccountFilter(accounts, null) {} }, showNotifications = true,
                    availableQuickActionIds = setOf("expense", "income", "notes", "history"),
                    onApplyOverviewPeriod = { _, _, _, _ -> }, onToggleAmountsVisibility = {}, onIncomeClick = {},
                    onExpensesClick = {}, onAllClick = {}, onChartRangeChange = {}, onChartClick = {},
                    onQuickAddIncome = {}, onQuickAddExpense = {}, onQuickTransfer = {}, onQuickTransactions = {},
                    onQuickReports = {}, onProfileClick = {}, onOpenSummaryCategory = { _, _ -> },
                    onSeeAllClick = {}, onCategoryClick = {})
                Box(Modifier.align(Alignment.BottomEnd).padding(end = 16.dp, bottom = 16.dp)) {
                    KovaOverviewFloatingAdd(onClick = {})
                }
            }
        }

        compose.onNodeWithTag("overview-account-filter").assertIsDisplayed()
        shot("home", "Total balance")
    }
}
