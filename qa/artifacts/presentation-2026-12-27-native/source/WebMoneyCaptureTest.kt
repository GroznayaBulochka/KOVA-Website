package com.kova.budget.gallery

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
class WebMoneyCaptureTest : WebsiteGalleryHost() {
    private val d = DailyGalleryData
    private val aggregator = SimpleMoneyAggregator()

    @Test fun transactions() {
        mount(TopLevelDestination.MORE) {
            TransactionsScreen(transactions = d.transactions, currencyCode = d.currency, aggregator = aggregator,
                referenceDate = d.asOf, linkedNotes = d.notes, allAccounts = siteAccounts,
                categoryCatalog = d.categories, onBack = {}, onAddTransaction = {}, onTransactionClick = {})
        }
        shot("transactions", "Transactions")
    }

    @Test fun accounts() {
        mount(TopLevelDestination.MORE) {
            AccountsScreen(accounts = siteAccounts, context = LocalContext.current, currencyCode = d.currency,
                totalBalance = Money.ofMinorUnits(siteBalance, CurrencyCode.USD), onBack = {},
                onCreateAccount = {}, onTransfer = {}, onConnectBank = {}, onEditAccount = {})
        }
        shot("accounts", "Accounts")
    }
}
