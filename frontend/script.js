const API_URL = "http://127.0.0.1:8000";
 
let token = localStorage.getItem("token");
let currentExpenses = [];
let currentIncomes = [];
let currentCurrency = "$";

async function parseJSONSafely(response) {
    const text = await response.text();
    if (!text) {
        return { detail: response.statusText || 'No response body' };
    }
    try {
        return JSON.parse(text);
    } catch {
        return { detail: text };
    }
}

function formatApiError(detail, fallback = 'Request failed') {
    if (!detail) return fallback;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) {
        return detail.map((item) => item.msg || item).join(', ');
    }
    return fallback;
}

const monthlyChartData = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    income: [5600, 6100, 6800, 7200, 7600, 8100, 8500, 8800, 9150, 9400, 9800, 10200],
    expense: [3200, 3400, 3800, 4000, 4200, 4500, 4700, 4900, 5200, 5400, 5700, 6000],
};

let monthlyChart = null;
let monthlyMetric = 'both';

function buildMetricDatasets(metric) {
    const datasets = [];
    if (metric === 'both' || metric === 'income') {
        datasets.push({
            label: 'Income',
            data: monthlyChartData.income,
            borderColor: '#22c55e',
            backgroundColor: 'rgba(34, 197, 94, 0.18)',
            tension: 0.36,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#22c55e',
            fill: true,
            borderWidth: 3,
        });
    }
    if (metric === 'both' || metric === 'expense') {
        datasets.push({
            label: 'Expenses',
            data: monthlyChartData.expense,
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.16)',
            tension: 0.36,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointBackgroundColor: '#ef4444',
            fill: true,
            borderWidth: 3,
        });
    }
    return datasets;
}

function createMonthlyChart(metric = 'both') {
    monthlyMetric = metric;
    const canvas = document.getElementById('monthlyChart');
    if (!canvas || typeof Chart === 'undefined') return;

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    const ctx = canvas.getContext('2d');
    monthlyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: monthlyChartData.labels,
            datasets: buildMetricDatasets(metric),
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false,
                },
                tooltip: {
                    backgroundColor: '#111827',
                    titleColor: '#f8fafc',
                    bodyColor: '#e2e8f0',
                    padding: 12,
                    cornerRadius: 14,
                },
            },
            interaction: {
                mode: 'index',
                intersect: false,
            },
            scales: {
                x: {
                    ticks: {
                        color: '#475569',
                    },
                    grid: {
                        color: 'rgba(15, 23, 42, 0.08)',
                    },
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#475569',
                        callback: (value) => `$${value}`,
                    },
                    grid: {
                        color: 'rgba(15, 23, 42, 0.08)',
                    },
                },
            },
        },
    });
}
 
// ========================

// INITIALIZE

// ========================

window.addEventListener("DOMContentLoaded", () => {

    createMonthlyChart();

    const chartButtons = document.querySelectorAll('.chart-toggle');
    chartButtons.forEach((button) => {
        button.addEventListener('click', () => {
            chartButtons.forEach((btn) => btn.classList.remove('active'));
            button.classList.add('active');
            createMonthlyChart(button.dataset.metric);
        });
    });

    const downloadBtn = document.getElementById('downloadChartBtn');
    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            if (!monthlyChart) return;
            const link = document.createElement('a');
            link.href = monthlyChart.toBase64Image();
            link.download = 'monthly-income-expense-chart.png';
            link.click();
        });
    }

    const hasAppShell = document.getElementById('app-container') || document.getElementById('auth-container');

    if (!hasAppShell) {
        return;
    }

    if (token) {
        showAppContainer();
        setupCurrencyButtons();
        loadUser();
        loadAllData();
    } else {
        showAuthContainer();
    }

});
 
 
// ========================

// TOGGLE FORMS

// ========================

function toggleForms() {

    document.getElementById("login-form").classList.toggle("hidden");

    document.getElementById("signup-form").classList.toggle("hidden");

}
 
 
// ========================

// SHOW AUTH

// ========================

function showAuthContainer() {
    const authContainer = document.getElementById("auth-container");
    const appContainer = document.getElementById("app-container");

    if (authContainer) authContainer.classList.remove("hidden");
    if (appContainer) appContainer.classList.add("hidden");
}
 
 
// ========================

// SHOW APP

// ========================

function showAppContainer() {
    const authContainer = document.getElementById("auth-container");
    const appContainer = document.getElementById("app-container");

    if (authContainer) authContainer.classList.add("hidden");
    if (appContainer) appContainer.classList.remove("hidden");
}
 
 
// ========================

// LOGIN

// ========================

document.getElementById("loginForm")?.addEventListener("submit", async (e) => {

    e.preventDefault();
 
    const username = document.getElementById("loginUsername").value;

    const password = document.getElementById("loginPassword").value;
 
    try {

        const res = await fetch(`${API_URL}/users/login`, {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                username,

                password

            }),

        });
 
        const data = await parseJSONSafely(res);
 
        if (res.ok) {

            localStorage.setItem("token", data.token);
 
            token = data.token;
 
            document.getElementById("usernameDisplay").textContent =

                `Hi, ${data.username}`;
 
            document.getElementById("loginForm").reset();
 
            showAppContainer();
 
            loadAllData();
 
        } else {

            alert(formatApiError(data.detail, "Login failed"));

        }
 
    } catch (err) {

        alert("Login Error: " + err.message);

    }

});
 
 
// ========================

// SIGNUP

// ========================

document.getElementById("signupForm")?.addEventListener("submit", async (e) => {

    e.preventDefault();
 
    const username = document.getElementById("signupUsername").value;

    const email = document.getElementById("signupEmail").value;

    const password = document.getElementById("signupPassword").value;
 
    try {
 
        // REGISTER

        const res = await fetch(`${API_URL}/users/register`, {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                username,

                email,

                password

            }),

        });
 
        const data = await parseJSONSafely(res);
 
        if (!res.ok) {

            alert(formatApiError(data.detail, "Signup failed"));

            return;

        }
 
        // AUTO LOGIN

        const loginRes = await fetch(`${API_URL}/users/login`, {

            method: "POST",

            headers: {

                "Content-Type": "application/json"

            },

            body: JSON.stringify({

                username,

                password

            }),

        });
 
        const loginData = await parseJSONSafely(loginRes);
 
        if (!loginRes.ok) {
            alert(formatApiError(loginData.detail, "Signup completed but auto-login failed"));
            return;
        }
 
        localStorage.setItem("token", loginData.token);
 
        token = loginData.token;
 
        document.getElementById("usernameDisplay").textContent =

            `Hi, ${loginData.username}`;
 
        document.getElementById("signupForm").reset();
 
        showAppContainer();
 
        loadAllData();
 
    } catch (err) {

        alert("Signup Error: " + err.message);

    }

});
 
 
// ========================

// LOGOUT

// ========================

function logout() {
 
    localStorage.removeItem("token");
 
    token = null;
 
    showAuthContainer();
 
    document.getElementById("usernameDisplay").textContent = "";
    document.getElementById("loginForm").reset();
 
    document.getElementById("signupForm").reset();

}
 
 
// ========================

// ADD EXPENSE

// ========================

document.getElementById("expenseForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = document.getElementById("expenseTitle").value;
    const amount = parseFloat(document.getElementById("expenseAmount").value);
    const category = document.getElementById("expenseCategory").value;

    try {
        const res = await fetch(`${API_URL}/expenses/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({
                title,
                amount,
                category,
            }),
        });

        const data = await parseJSONSafely(res);
        if (res.ok) {
            document.getElementById("expenseForm").reset();
            loadAllData();
        } else {
            alert(data.detail || "Failed to add expense");
        }
    } catch (err) {
        alert("Expense Error: " + err.message);
    }
});

document.getElementById("incomeForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const title = document.getElementById("incomeTitle").value;
    const amount = parseFloat(document.getElementById("incomeAmount").value);

    try {
        const res = await fetch(`${API_URL}/incomes/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({
                title,
                amount,
            }),
        });

        const data = await parseJSONSafely(res);
        if (res.ok) {
            document.getElementById("incomeForm").reset();
            loadAllData();
        } else {
            alert(data.detail || "Failed to add income");
        }
    } catch (err) {
        alert("Income Error: " + err.message);
    }
});

async function loadAllData() {
    await Promise.all([loadExpenses(), loadIncomes()]);
}

async function loadIncomes() {
    try {
        const res = await fetch(`${API_URL}/incomes/`, {
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (res.ok) {
            const incomes = await parseJSONSafely(res);
            currentIncomes = incomes;
            displayIncomes(incomes);
            updateStats(currentExpenses, currentIncomes);
        } else if (res.status === 401) {
            logout();
        }
    } catch (err) {
        console.error("Load Income Error:", err);
    }
}

function displayIncomes(incomes) {
    const list = document.getElementById("incomesList");
    if (!list) return;

    if (incomes.length === 0) {
        list.innerHTML = `
<div class="empty-message">No incomes yet</div>
        `;
        return;
    }

    list.innerHTML = incomes
        .map(
            (income) => `
        <div class="expense-item">
            <div class="expense-info">
                <div class="expense-title">${income.title}</div>
            </div>
            <div class="expense-amount">${currentCurrency}${income.amount.toFixed(2)}</div>
            <button class="btn-delete" onclick="deleteIncome(${income.id})">Delete</button>
        </div>
    `
        )
        .join("");
}

async function deleteIncome(id) {
    const confirmDelete = confirm("Delete this income?");
    if (!confirmDelete) return;

    try {
        const res = await fetch(`${API_URL}/incomes/${id}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (res.ok) {
            loadAllData();
        } else {
            alert("Failed to delete income");
        }
    } catch (err) {
        alert("Delete Income Error: " + err.message);
    }
}

function updateStats(expenses, incomes) {
    const totalExpense = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
    const balance = totalIncome - totalExpense;

    document.getElementById("totalIncome").textContent = `${currentCurrency}${totalIncome.toFixed(2)}`;
    document.getElementById("totalExpenses").textContent = `${currentCurrency}${totalExpense.toFixed(2)}`;
    const balanceElement = document.getElementById("balance");
    balanceElement.textContent = `${currentCurrency}${balance.toFixed(2)}`;
    balanceElement.classList.toggle("balance-negative", balance < 0);
    balanceElement.classList.toggle("balance-positive", balance >= 0);
    document.getElementById("expenseCount").textContent = expenses.length;
}

async function loadExpenses() {
    try {
        const res = await fetch(`${API_URL}/expenses/`, {
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (res.ok) {
            const expenses = await parseJSONSafely(res);
            currentExpenses = expenses;
            displayExpenses(expenses);
            updateStats(currentExpenses, currentIncomes);
        } else if (res.status === 401) {
            logout();
        }
    } catch (err) {
        console.error("Load Error:", err);
    }
}

async function loadUser() {
    try {
        const res = await fetch(`${API_URL}/users/me`, {
            headers: {
                "Authorization": `Bearer ${token}`,
            },
        });

        if (res.ok) {
            const data = await parseJSONSafely(res);
            document.getElementById("usernameDisplay").textContent = `Hi, ${data.username}`;
        } else {
            logout();
        }
    } catch (err) {
        console.error("Load User Error:", err);
    }
}

function setupCurrencyButtons() {
    const expenseBtn = document.getElementById("expenseCurrencyBtn");
    const incomeBtn = document.getElementById("incomeCurrencyBtn");
    const buttons = [expenseBtn, incomeBtn].filter(Boolean);
    const symbols = ["$", "€", "£", "₹"];

    buttons.forEach((button) => {
        button.addEventListener("click", () => {
            const currentIndex = symbols.indexOf(currentCurrency);
            currentCurrency = symbols[(currentIndex + 1) % symbols.length];
            buttons.forEach((btn) => (btn.textContent = currentCurrency));
            loadAllData();
        });
    });
}

// DISPLAY EXPENSES

// ========================

function displayExpenses(expenses) {
 
    const list = document.getElementById("expensesList");
 
    if (!list) return;
 
    if (expenses.length === 0) {
 
        list.innerHTML = `
<div class="empty-message">
                No expenses yet
</div>
        `;
 
        return;

    }
 
    list.innerHTML = expenses.map(e => `
        <div class="expense-item">
            <div class="expense-info">
                <div class="expense-title">${e.title}</div>
                <span class="expense-category">${e.category}</span>
            </div>
            <div class="expense-amount">${currentCurrency}${e.amount.toFixed(2)}</div>
            <button class="btn-delete" onclick="deleteExpense(${e.id})">Delete</button>
        </div>
    `).join("");

}
 
 
// ========================

// DELETE EXPENSE

// ========================

async function deleteExpense(id) {
 
    const confirmDelete = confirm("Delete this expense?");
 
    if (!confirmDelete) return;
 
    try {
 
        const res = await fetch(`${API_URL}/expenses/${id}`, {
 
            method: "DELETE",
 
            headers: {
                "Authorization": `Bearer ${token}`,
            },
 
        });
 
        if (res.ok) {
            loadAllData();
        } else {
            alert("Failed to delete expense");
        }
    } catch (err) {
        alert("Delete Error: " + err.message);
    }

}
 