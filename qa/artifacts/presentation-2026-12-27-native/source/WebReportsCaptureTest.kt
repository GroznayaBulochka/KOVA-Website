package com.kova.budget.gallery

import android.app.Application
import com.kova.budget.data.analytics.AnalyticsEngine
import com.kova.budget.data.analytics.NetWorthEngine
import com.kova.budget.data.repository.BudgetRepository
import com.kova.budget.domain.CurrencyAggregator
import com.kova.budget.domain.features.KovaCapabilityId
import com.kova.budget.domain.features.KovaFeatureId
import com.kova.budget.domain.features.KovaFeatureState
import com.kova.budget.ui.Reports.*
import com.kova.budget.ui.main.TopLevelDestination
import dagger.Lazy
import io.mockk.every
import io.mockk.mockk
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.emptyFlow
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "en-rUS-w480dp-h1067dp-360dpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebReportsCaptureTest : WebsiteGalleryHost() {
    @Test fun monthlyReportFromTheSameLedger() {
        val d = DailyGalleryData
        val repo = mockk<BudgetRepository>()
        every { repo.aggregator() } returns CurrencyAggregator(mockk())
        val repository = Lazy { repo }
        val state = runBlocking {
            val analysis = requireNotNull(AnalyticsEngine(NetWorthEngine(), repository).buildAnalysis(
                d.transactions, siteAccounts, d.goals, d.payments, emptyList(), emptyList(), emptyList(),
                ReportPeriod.MONTH, d.currency, false, today = d.asOf, categoryDefinitions = d.categories))
            assertEquals(d.monthIncomeMinor / 100.0, analysis.income, .001)
            assertEquals(d.monthExpensesMinor / 100.0, analysis.expenses, .001)
            val workspace = requireNotNull(ReportsWorkspaceAnalyzer(repository).build(
                d.transactions, siteAccounts, d.goals, d.payments, emptyList(), emptyList(),
                analysis, null, null, ReportPeriod.MONTH, d.currency, today = d.asOf))
            ReportsUiState(analysis = analysis, workspace = workspace, isLoading = false, currencyCode = d.currency)
        }
        val vm = mockk<ReportsViewModel>(relaxed = true)
        every { vm.uiState } returns MutableStateFlow(state)
        every { vm.exportFlow } returns emptyFlow()
        every { vm.exportErrors } returns emptyFlow()
        val features = setOf(KovaFeatureId.REPORTS_BASIC, KovaFeatureId.REPORTS_ADVANCED, KovaFeatureId.ACCOUNTS,
            KovaFeatureId.GOALS, KovaFeatureId.BUDGETS, KovaFeatureId.RECURRING_PAYMENTS, KovaFeatureId.NET_WORTH)
            .associateWith { KovaFeatureState(it, true, true, true, true, false, true, false, 1f, null, null, null, null, null) }
        mount(TopLevelDestination.MORE) {
            ReportsScreen(appSettings = gallerySettings, featureStates = features,
                availableCapabilities = setOf(KovaCapabilityId.RECURRING_PAYMENT_INSIGHTS, KovaCapabilityId.CATEGORY_TRENDS),
                onBack = {}, reportsViewModel = vm)
        }
        shot("reports", "Reports")
    }
}
