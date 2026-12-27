package com.kova.budget.gallery

import android.app.Application
import com.kova.budget.domain.calendar.*
import com.kova.budget.domain.model.*
import com.kova.budget.ui.FinancialCalendar.FinancialCalendarContent
import com.kova.budget.ui.FinancialCalendar.FinancialCalendarUiState
import com.kova.budget.ui.main.TopLevelDestination
import com.kova.core.finance.CurrencyCode
import com.kova.core.finance.Money
import java.time.YearMonth
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(application = Application::class, sdk = [35], qualifiers = "en-rUS-w480dp-h1067dp-360dpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class WebCalendarCaptureTest : WebsiteGalleryHost() {
    @Test fun monthOfActivity() {
        val d = DailyGalleryData
        val events = d.transactions.map { tx ->
            FinancialCalendarEvent("gallery-${tx.id}", CalendarEventSource.TRANSACTION, tx.id.toString(),
                title = tx.merchantName?.takeIf { it.isNotBlank() } ?: tx.name,
                eventType = when(tx.type) {
                    "INCOME" -> CalendarEventType.INCOME
                    "TRANSFER" -> CalendarEventType.TRANSFER
                    else -> CalendarEventType.EXPENSE
                },
                status = CalendarEventStatus.COMPLETED, amount = Money(tx.amountMinorUnits, CurrencyCode(d.currency)),
                currencyCode = d.currency, accountId = tx.accountId, destinationAccountId = tx.transferAccountId,
                scheduledDate = tx.date, actualDate = tx.date, isCompleted = true,
                iconName = tx.iconName, categoryName = tx.name, merchantName = tx.merchantName)
        }
        val day = events.filter { it.scheduledDate == d.asOf }
        val month = YearMonth.from(d.asOf)
        val state = FinancialCalendarUiState(selectedDate = d.asOf, visibleMonth = month,
            selectedView = FinancialCalendarViewMode.MONTH, events = events, filteredEvents = events,
            selectedDateEvents = day, dailySummaries = summarizeFinancialCalendarByCurrency(day, d.asOf),
            monthlySummaries = summarizeFinancialCalendarByCurrency(events.filter { YearMonth.from(it.scheduledDate) == month }, d.asOf),
            isLoading = false, goalsAvailable = true, availableFilters = FinancialCalendarFilter.entries.toSet())
        mount(TopLevelDestination.MORE) {
            FinancialCalendarContent(state, d.currency, false, {}, {}, {}, {}, {}, {}, {}, {}, {}, {})
        }
        shot("calendar", "November")
    }
}
