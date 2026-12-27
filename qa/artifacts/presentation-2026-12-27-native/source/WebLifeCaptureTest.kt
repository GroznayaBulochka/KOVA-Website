package com.kova.budget.gallery

import android.app.Application
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.test.*
import com.kova.budget.domain.model.RegularPaymentSort
import com.kova.budget.domain.model.projectPendingRegularPaymentOccurrences
import com.kova.budget.remediation.SimpleMoneyAggregator
import com.kova.budget.ui.Goals.GoalsScreen
import com.kova.budget.ui.Notebook.*
import com.kova.budget.ui.RegularPayments.*
import com.kova.budget.ui.RegularPayments.engines.RegularPaymentAnalyticsEngine
import com.kova.budget.ui.main.TopLevelDestination
import com.kova.core.finance.CurrencyCode
import com.kova.core.finance.Money
import kotlinx.coroutines.runBlocking
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Render the shipped screen composables. All domain inputs belong to one fictional household. */
@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "en-rUS-w480dp-h1067dp-360dpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebLifeCaptureTest : WebsiteGalleryHost() {
    private val data = DailyGalleryData
    private val sums = SimpleMoneyAggregator()

    @Test fun notebook() {
        val lastEdit = data.notes.first().updatedAt
        val shopping = listOf("Corn tortillas", "Fresh spinach", "Limes", "Red lentils").mapIndexed { i, name ->
            ShoppingItem(id = "supper-shop-$i", text = name, checked = i == 3, listId = "supper-shop",
                listTitle = "Weeknight dinners", createdAt = lastEdit - i, ownerUserId = data.owner, currencyCode = data.currency)
        }
        val tasks = listOf("Compare train tickets", "Confirm cabin dates", "Send November invoice").mapIndexed { i, name ->
            NotebookTask(id = "next-week-$i", text = name, checked = i == 2, period = "WEEK",
                anchorEpochDay = data.asOf.toEpochDay(), createdAt = lastEdit - i, ownerUserId = data.owner)
        }
        mount(TopLevelDestination.NOTES) {
            NotebookDashboard(
                NotebookDashboardState(
                    notebook = NotebookState(notes = data.notes, shoppingItems = shopping, tasks = tasks),
                    selectedTab = NotebookTab.NOTES, noteTitle = "", noteBody = "", editingNoteId = null,
                    shoppingText = "", editingShoppingItemId = null, familySpaceName = null, families = emptyList(),
                    taskText = "", taskCategories = data.categories, selectedTaskPeriod = TaskPeriod.GENERAL,
                    selectedTaskDate = data.asOf, editingTaskId = null,
                ),
                NotebookDashboardActions(onBack = null, onTabSelected = {}, onRenameNoteCategory = { _, _ -> },
                    onDeleteNoteCategory = {}, onCreateRequested = {}, onNoteTitleChange = {}, onNoteBodyChange = {},
                    onAddNote = {}, onEditNote = {}, onCancelNoteEdit = {}, onDeleteNote = {}, onShoppingTextChange = {},
                    onAddShoppingItem = {}, onAddShoppingItemToList = { _, _ -> }, onEditShoppingItem = {},
                    onCancelShoppingEdit = {}, onToggleShoppingItem = {}, onDeleteShoppingItem = {}, onFamilyShoppingClick = {},
                    onShareShoppingList = {}, onTaskTextChange = {}, onTaskPeriodChange = {}, onTaskDateChange = {},
                    onAddTask = {}, onEditTask = {}, onCancelTaskEdit = {}, onToggleTask = {}, onDeleteTask = {}),
            )
        }
        shot("notes", data.notes.first().title)
    }

    @Test fun recurringPayments() {
        val usd = CurrencyCode(data.currency)
        val items = data.payments.sortedBy { it.nextDueDate() }
        val stats = runBlocking {
            RegularPaymentAnalyticsEngine.calculateStats(items, sums, usd,
                monthlyIncome = Money.ofMinorUnits(data.monthIncomeMinor, usd), today = data.asOf)
        }
        val timeline = projectPendingRegularPaymentOccurrences(items, data.asOf, data.asOf.plusDays(13))
        check(timeline.isNotEmpty())
        mount(TopLevelDestination.MORE) {
            RecurringPaymentsContent(RecurringReadState(items, loading = false, ownerKey = data.owner),
                items, stats, timeline, "", null, RecurringListFilters(), RegularPaymentSort.NEXT_DUE, false, data.asOf,
                onBack = {}, onAdd = {}, onScan = {}, onRetry = {}, onQuery = {}, onKind = {}, onFilters = {},
                onSort = {}, onClear = {}, onDetails = {}, onCalendar = {}, onDate = {},
                onToggle = { _, done -> done(true) }, onActions = {}, analyticsAllowed = true,
                accountOptions = siteAccounts)
        }
        shot("recurring", "Recurring payments")
    }

    @Test fun goalsAndLimits() {
        mount(TopLevelDestination.MORE) {
            GoalsScreen(data.transactions, data.goals, LocalContext.current, gallerySettings, sums,
                showBudgets = true, showGoals = true, goalOwnerUserId = data.owner,
                categoryDefinitions = data.categories, accounts = siteAccounts,
                onBack = {}, onGoalUpserted = {}, onGoalDeleted = {})
        }
        // Capture the initial collapsed tracker, once the real progress for its first expense limit is ready.
        val expenseLimit = data.goals.first { it.goalType == "EXPENSES" }
        val rowProgress = hasAnyAncestor(hasTestTag("goal-row-${expenseLimit.id}")) and
            SemanticsMatcher.keyIsDefined(androidx.compose.ui.semantics.SemanticsProperties.ProgressBarRangeInfo)
        compose.waitUntil(20_000) {
            compose.onAllNodes(rowProgress, useUnmergedTree = true).fetchSemanticsNodes().isNotEmpty()
        }
        shot("budgets")
    }
}
