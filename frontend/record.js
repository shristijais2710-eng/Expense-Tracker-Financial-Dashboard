const API_URL = window.location.origin;

function formatCurrency(value) {
    const num = Number(value) || 0;
    return `$${num.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

async function parseJSONSafely(response) {
    const text = await response.text();
    if (!text) return { detail: response.statusText || 'No response body' };
    try {
        return JSON.parse(text);
    } catch {
        return { detail: text };
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text == null ? '' : String(text);
    return div.innerHTML;
}

function sumAmounts(rows) {
    return rows.reduce((sum, row) => sum + Number(row.amount || 0), 0);
}

function updateSummaryCards(expenses, incomes) {
    const totalExpense = sumAmounts(expenses);
    const totalIncome = sumAmounts(incomes);
    const balance = totalIncome - totalExpense;

    document.getElementById('totalIncomeDisplay').textContent = formatCurrency(totalIncome);
    document.getElementById('totalExpenseDisplay').textContent = formatCurrency(totalExpense);

    const balanceEl = document.getElementById('balanceDisplay');
    balanceEl.textContent = formatCurrency(balance);
    balanceEl.classList.toggle('balance-negative', balance < 0);
    balanceEl.classList.toggle('balance-positive', balance >= 0);

    document.getElementById('incomeCountMeta').textContent =
        `${incomes.length} entr${incomes.length === 1 ? 'y' : 'ies'}`;
    document.getElementById('expenseCountMeta').textContent =
        `${expenses.length} entr${expenses.length === 1 ? 'y' : 'ies'}`;

    document.getElementById('expenseTableTotal').textContent = formatCurrency(totalExpense);
    document.getElementById('incomeTableTotal').textContent = formatCurrency(totalIncome);

    document.getElementById('expensesTableFoot').classList.toggle('hidden', expenses.length === 0);
    document.getElementById('incomesTableFoot').classList.toggle('hidden', incomes.length === 0);
}

function categoryBadge(category) {
    const label = category || 'Uncategorized';
    return `<span class="category-pill">${escapeHtml(label)}</span>`;
}

function renderExpensesTable(expenses) {
    const tbody = document.getElementById('expensesTableBody');
    const countEl = document.getElementById('expenseRowCount');

    if (!expenses.length) {
        tbody.innerHTML =
            '<tr><td colspan="5" class="records-empty">No rows in the expenses table</td></tr>';
        countEl.textContent = '0 rows';
        return;
    }

    const sorted = [...expenses].sort((a, b) => a.id - b.id);
    tbody.innerHTML = sorted
        .map(
            (row) => `
        <tr>
            <td><span class="cell-id">${escapeHtml(row.id)}</span></td>
            <td class="cell-title col-title">${escapeHtml(row.title)}</td>
            <td class="records-amount col-amount">${escapeHtml(formatCurrency(row.amount))}</td>
            <td>${categoryBadge(row.category)}</td>
            <td><span class="cell-muted">${escapeHtml(row.user_id)}</span></td>
        </tr>
    `
        )
        .join('');
    countEl.textContent = `${sorted.length} row${sorted.length === 1 ? '' : 's'}`;
}

function renderIncomesTable(incomes) {
    const tbody = document.getElementById('incomesTableBody');
    const countEl = document.getElementById('incomeRowCount');

    if (!incomes.length) {
        tbody.innerHTML =
            '<tr><td colspan="4" class="records-empty">No rows in the incomes table</td></tr>';
        countEl.textContent = '0 rows';
        return;
    }

    const sorted = [...incomes].sort((a, b) => a.id - b.id);
    tbody.innerHTML = sorted
        .map(
            (row) => `
        <tr>
            <td><span class="cell-id">${escapeHtml(row.id)}</span></td>
            <td class="cell-title col-title">${escapeHtml(row.title)}</td>
            <td class="records-amount col-amount records-amount-income">${escapeHtml(formatCurrency(row.amount))}</td>
            <td><span class="cell-muted">${escapeHtml(row.user_id)}</span></td>
        </tr>
    `
        )
        .join('');
    countEl.textContent = `${sorted.length} row${sorted.length === 1 ? '' : 's'}`;
}

function showError(message) {
    const el = document.getElementById('recordsError');
    el.textContent = message;
    el.classList.remove('hidden');
}

function setStatus(text) {
    document.getElementById('recordsStatus').textContent = text;
}

async function loadAllRecords() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    setStatus('Loading…');
    document.getElementById('recordsError').classList.add('hidden');

    try {
        const [expensesRes, incomesRes, userRes] = await Promise.all([
            fetch(`${API_URL}/expenses/`, { headers }),
            fetch(`${API_URL}/incomes/`, { headers }),
            fetch(`${API_URL}/users/me`, { headers }),
        ]);

        if (expensesRes.status === 401 || incomesRes.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/';
            return;
        }

        if (!expensesRes.ok) {
            const body = await parseJSONSafely(expensesRes);
            throw new Error(body.detail || 'Failed to load expenses');
        }
        if (!incomesRes.ok) {
            const body = await parseJSONSafely(incomesRes);
            throw new Error(body.detail || 'Failed to load incomes');
        }

        const expenses = await expensesRes.json();
        const incomes = await incomesRes.json();

        renderExpensesTable(expenses);
        renderIncomesTable(incomes);
        updateSummaryCards(expenses, incomes);

        if (userRes.ok) {
            const user = await userRes.json();
            document.getElementById('recordsUsername').textContent = user.username;
        }

        const totalExpense = sumAmounts(expenses);
        const totalIncome = sumAmounts(incomes);
        setStatus(
            `${expenses.length} expenses (${formatCurrency(totalExpense)}) · ${incomes.length} incomes (${formatCurrency(totalIncome)})`
        );
    } catch (err) {
        showError(err.message || 'Failed to load records');
        setStatus('Error');
        updateSummaryCards([], []);
        document.getElementById('expensesTableBody').innerHTML =
            '<tr><td colspan="5" class="records-empty">Could not load data</td></tr>';
        document.getElementById('incomesTableBody').innerHTML =
            '<tr><td colspan="4" class="records-empty">Could not load data</td></tr>';
    }
}

document.getElementById('refreshRecordsBtn')?.addEventListener('click', loadAllRecords);

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        loadAllRecords();
    }
});

loadAllRecords();
