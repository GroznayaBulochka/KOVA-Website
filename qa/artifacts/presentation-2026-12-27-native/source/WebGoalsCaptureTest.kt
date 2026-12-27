package com.kova.budget.gallery

import android.app.Application
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import com.kova.budget.domain.workui.*
import com.kova.budget.remediation.SimpleMoneyAggregator
import com.kova.budget.ui.Goals.GoalsScreen
import com.kova.budget.ui.main.TopLevelDestination
import com.kova.budget.ui.work.WorkIncomeCenterScreen
import com.kova.budget.ui.work.WorkIncomeCenterUiState
import com.kova.budget.ui.work.WorkIncomeCenterViewModel
import com.kova.core.finance.CurrencyCode
import com.kova.core.finance.Money
import com.kova.workincome.domain.*
import io.mockk.every
import io.mockk.mockk
import java.time.ZoneId
import kotlinx.coroutines.flow.MutableStateFlow
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class, qualifiers = "en-rUS-w480dp-h1067dp-360dpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebGoalsCaptureTest : WebsiteGalleryHost() {
    private val d = DailyGalleryData
    private val sums = SimpleMoneyAggregator()

    @Test fun incomeGoals() {
        val freelance = d.goals.first { it.goalType == "INCOME" }
        val category = d.categories.first { it.name == "Paycheck" }
        val payroll = freelance.copy(id = "goal-paycheck", category = "Monthly paycheck",
            targetMinorUnits = 350000L, target = 3500.0, spendingCategoryIds = listOf(category.id),
            accentArgb = category.colorArgb, iconKey = category.iconName, createdAt = freelance.createdAt - 1L)
        val goals = d.goals + payroll
        mount(TopLevelDestination.MORE) {
            GoalsScreen(d.transactions, goals, LocalContext.current, gallerySettings, sums,
                initialGoalType = "INCOME", showBudgets = true, showGoals = true, goalOwnerUserId = d.owner,
                categoryDefinitions = d.categories, accounts = d.accounts,
                onBack = {}, onGoalUpserted = {}, onGoalDeleted = {})
        }
        for (goal in listOf(freelance, payroll)) {
            val ready = hasAnyAncestor(hasTestTag("goal-row-${goal.id}")) and
                SemanticsMatcher.keyIsDefined(SemanticsProperties.ProgressBarRangeInfo)
            compose.waitUntil(20_000) {
                compose.onAllNodes(ready, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()
            }
        }
        shot("income-goal")
        compose.onNodeWithTag("goal-row-${freelance.id}").performClick()
        compose.onNodeWithTag("goal-panel-${freelance.id}").assertIsDisplayed()
        compose.onNodeWithTag("goal-ledger-${freelance.id}").performClick()
        val tx = d.monthTransactions.single { it.name == "Freelance" }
        compose.waitUntil(15_000) {
            compose.onAllNodesWithTag("goal-contribution-${tx.id}").fetchSemanticsNodes().isNotEmpty()
        }
        shot("income-detail")
    }

    @Test fun work() {
        val zone = ZoneId.of("America/New_York")
        val usd = CurrencyCode.USD
        val id = WorkProfileId("office")
        val day = d.asOf.plusDays(1)
        val profile = WorkProfileUiSummary(id, "Office", WorkProfileStatus.ACTIVE, 1L,
            CompensationType.HOURLY, Money(4500, usd), CompensationPeriodBasis.HOURLY,
            JurisdictionKey("US"), JurisdictionKey("US"), zone.id, true, false,
            employerName = "Cedar Street Studio", workCountry = "US", currencyCode = d.currency)
        val snapshot = WorkIncomeCenterSnapshot(asOfDate = d.asOf, reportingCurrency = usd,
            profiles = listOf(profile), selectedProfileId = id,
            currentPeriod = WorkPeriodUiSummary(d.asOf.withDayOfMonth(1), d.asOf, 480, 480, 480,
                Money(36000, usd), Money(28000, usd), null, WorkIncomeUiCompleteness.ESTIMATED,
                emptyList(), hasPricedWork = true),
            nextShift = NextShiftUiSummary(ShiftOccurrenceId("shift"), id, day,
                day.atTime(9, 0).atZone(zone).toInstant(), day.atTime(17, 0).atZone(zone).toInstant(),
                zone.id, ShiftOverrideState.NONE),
            nextPayment = null, issues = emptyList(),
            recentWorkLogs = listOf(WorkLogUiSummary("office-log", id, d.asOf, 480L, true)))
        val model = mockk<WorkIncomeCenterViewModel>(relaxed = true)
        every { model.state } returns MutableStateFlow<WorkIncomeCenterUiState>(
            WorkIncomeCenterUiState.Content(snapshot, emptyList()))
        every { model.initialReadPending } returns MutableStateFlow(false)
        every { model.mutationInFlight } returns MutableStateFlow(false)
        every { model.mutationFailure } returns MutableStateFlow(null)
        mount(TopLevelDestination.MORE) {
            WorkIncomeCenterScreen(
                currencyCode = d.currency, selectedProfileId = id.value, amountsHidden = false,
                onBack = {}, onCreateProfile = {}, onCreateProfileFromCandidate = {}, onEditProfile = {},
                onSelectProfile = {}, onQuickLog = {}, onSchedule = {}, onCalendar = {}, onForecast = {},
                onReports = {}, onAdvisor = {}, showCalendar = true, showForecast = true, showReports = true,
                viewModel = model, onToggleAmountsVisibility = {})
        }
        compose.onNodeWithTag("work-profile-expanded-${id.value}").assertIsDisplayed()
        shot("work")
    }
}
