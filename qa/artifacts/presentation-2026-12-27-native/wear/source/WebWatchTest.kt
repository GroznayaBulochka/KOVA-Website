package com.kova.budget.wear

import android.app.Application
import android.graphics.Bitmap
import androidx.activity.ComponentActivity
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.v2.createComposeRule
import com.kova.core.wear.*
import com.kova.core.wear.checklist.*
import com.kova.core.wear.work.*
import java.io.File
import java.time.LocalDate
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [35], application = Application::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebWatchTest {
    @get:Rule(order=0) val configure = object : org.junit.rules.ExternalResource() {
        override fun before() {
            val c = org.robolectric.RuntimeEnvironment.getApplication()
            org.robolectric.Shadows.shadowOf(c.packageManager).addActivityIfNotPresent(
                android.content.ComponentName(c, ComponentActivity::class.java))
        }
    }
    @get:Rule(order=1) val ui = createComposeRule()
    private val dir = File(requireNotNull(System.getProperty("kova.watch.output")))
    private val scroller = SemanticsMatcher.keyIsDefined(SemanticsProperties.VerticalScrollAxisRange)
    @Test @Config(qualifiers="en-rUS-w192dp-h192dp-round-watch-night-xhdpi")
    fun dark() = capture("dark")
    @Test @Config(qualifiers="en-rUS-w192dp-h192dp-round-watch-notnight-xhdpi")
    fun light() = capture("light")
    private fun capture(theme: String) {
        val input = JSONObject(File(dir,"projection.json").readText())
        val app = org.robolectric.RuntimeEnvironment.getApplication()
        val hero = input.getJSONObject("home")
        val date = LocalDate.parse(hero.getString("asOf"))
        val month = date.withDayOfMonth(1).toString() to date.withDayOfMonth(date.lengthOfMonth()).toString()
        val currency = hero.getString("currency")
        fun JSONArray.rows() = (0 until length()).map(::getJSONObject)
        val shares = hero.getJSONArray("orbit").rows().map {
            WearMoneyShare(it.getString("name"), it.getString("iconName"), it.getInt("colorArgb"), it.getInt("percent"), it.getBoolean("isIncome"))
        }
        check(WearMoneyShare.valid(shares))
        val choices = input.getJSONArray("categories").rows()
        fun categories(type: String) = choices.filter { it.getString("type") == type }.map { WearCategoryChoice(it.getString("id"), it.getString("name")) }
        val catalog = WearQuickCatalog.build(hero.getJSONArray("accounts").rows().map {
            WearAccountChoice(it.getString("id"), it.getString("name"), currency)
        }, categories("expense"), categories("income"))
        val goals = input.getJSONArray("goals").rows().map {
            WearGoalProgress(it.getString("id"), it.getString("name"), WearGoalKind.valueOf(it.getString("kind")), currency,
                it.getLong("target"), it.getLong("progress"), month.first, month.second)
        }
        val work = input.getJSONObject("work")
        val profile = WearWorkProfileProjection(id = work.getString("id"), displayName = work.getString("name"),
            compensationType = "OTHER", currencyCode = currency, currencyFractionDigits = 2, workplaceZoneId = "Europe/Warsaw", isActive = true,
            periodStats = WearWorkPeriodStats(work.getLong("minutes"), work.getLong("net"), currency,month.first,month.second))
        val owner = "synthetic-gallery"; val session = "showcase-routes"
        val stamp = System.currentTimeMillis()
        val summary = WatchSummaryPayload.empty().copy(ownerId = owner, sessionId = session, updatedAt = stamp,
            currencyCode = currency, ledgerDate = date.toString(),
            currentBalanceMinorUnits = hero.getLong("balanceMinor"), balanceVisible = true, moneyOrbit = shares,
            quickCatalog = catalog, shoppingListEnabled = true, taskListEnabled = true, workIncomeEnabled = true,
            workAccessUntilEpochMillis = stamp + 3_600_000, goalsOverview = WearGoalsOverview(goals, goals.size),
            budgetLeftMinorUnits = input.getLong("monthIncome") - input.getLong("monthExpenses"),
            monthExpensesMinorUnits = input.getLong("monthExpenses"), todayIncomeMinorUnits = input.getLong("todayIncome"),
            todayExpensesMinorUnits = input.getLong("todayExpenses"))
        var route by mutableStateOf("home")
        val quick = setOf("add-income", "add-expense", "accounts", "categories")
        ui.setContent {
            check(LocalConfiguration.current.isScreenRound)
            check(androidx.compose.foundation.isSystemInDarkTheme() == (theme == "dark"))
            val activity = androidx.activity.compose.LocalActivity.current as ComponentActivity
            Box(Modifier.fillMaxSize().background(Color.Black).testTag("wear-viewport").clip(CircleShape)) {
                key(route) {
                    activity.KovaWearTheme(gradient = null, showTime = route in quick, seasonalDecorationsEnabled = false) {
                        when(route) {
                            "shopping", "tasks" -> {
                                val kind = if (route == "tasks") WearListKind.TASKS else WearListKind.SHOPPING
                                val rows = input.getJSONArray(route).rows().map {
                                    WearListRow(it.getString("id"), it.getString("text"), it.getBoolean("checked"), "e".repeat(64))
                                }
                                WatchChecklistScreen(kind, WatchChecklistView(WearListPage(owner,session,kind,"qa-page",0,rows.size,rows)),
                                    false, false, {}, { _, _ -> }, {})
                            }
                            "goals" -> WatchGoalsScreen(summary,emptyList(),emptyList(),false,false,{},onBack={})
                            in quick -> {
                                var draft by remember { mutableStateOf(WatchTransactionDraft(type = if (route == "add-income")
                                    WatchTransactionType.INCOME else WatchTransactionType.EXPENSE)) }
                                AddTransactionWatchScreen(draft, summary, false, null, { draft = it(draft) }, {}, {}, {}, {}, {})
                            }
                            "work", "work-break", "work-active" -> {
                                val now = remember { System.currentTimeMillis() }
                                val start = now - 63*60_000
                                val paused = route == "work-break"
                                val active = if (!paused && route != "work-active") null else WearAuthoritativeWorkSession(
                                    "demo-active",profile.id,if(paused) WearWorkSessionPhase.ON_BREAK else WearWorkSessionPhase.WORKING,
                                    start,if(paused) now-3*60_000 else null,0,if(paused) "demo-pause" else "demo-start",
                                    if(paused) now-3*60_000 else start,if(paused) 2 else 1)
                                WatchWorkScreen(WearWorkStateSnapshot(ownerId=owner,authSessionId=session,
                                    generatedAtEpochMillis=now, profiles=listOf(profile), activeSession=active),
                                    active, profile.id, 0, null, {}, {}, {})
                            }
                            else -> MoneySummaryWatchScreen(summary, {}, {}, 0, null, null, true, {}, {}, {}, {}, {},
                                { false }, onHistory = {})
                        }
                    }
                }
            }
        }
        val target = File(dir,theme).apply { mkdirs() }
        for (next in listOf("home","goals","work","work-active","work-break","shopping","tasks",
            "add-expense","add-income","accounts","categories","overview","category")) {
            ui.runOnIdle { route = next }
            ui.waitForIdle()
            when(next) {
                "home" -> ui.onNodeWithTag("watch_orbit_amount").assertIsDisplayed()
                "accounts", "categories" -> {
                    val choose = app.getString(if (route == "accounts") R.string.wear_choose_account else R.string.wear_choose_category)
                    ui.onNode(scroller).performScrollToNode(hasText(choose))
                    ui.onNodeWithText(choose).assertIsDisplayed().performClick()
                    ui.onNode(scroller).performScrollToIndex(0)
                }
                "overview" -> ui.onNode(scroller).performScrollToNode(hasTestTag("watch_open_work"))
                "category" -> ui.onNodeWithTag("watch_orbit_category_2").assertIsDisplayed().performTouchInput { click() }
                "goals" -> ui.onNodeWithTag("watch_goals_screen").assertIsDisplayed()
                "work", "work-active", "work-break" -> ui.onNodeWithTag("watch_work_screen").assertIsDisplayed()
            }
            ui.waitForIdle()
            val shot = ui.onNodeWithTag("wear-viewport").captureToImage().asAndroidBitmap()
            check(shot.width == 384 && shot.height == 384) { "${shot.width} x ${shot.height}" }
            File(target, "$next.png").outputStream().use { check(shot.compress(Bitmap.CompressFormat.PNG, 100, it)) }
            File(target, "$next.txt").writeText(ui.onRoot().printToString(20))
        }
    }
}
