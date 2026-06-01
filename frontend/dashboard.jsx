const { useState, useEffect, useCallback, useRef } = React;

const API_URL = window.location.origin;

function formatMoney(value) {
    return `$${Number(value || 0).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function buildChartConfig(metric, analytics) {
    if (!analytics) {
        return { type: 'bar', labels: [], datasets: [] };
    }

    if (metric === 'expense') {
        const categories = analytics.expenses_by_category || [];
        if (categories.length === 0) {
            return {
                type: 'bar',
                labels: ['No expenses yet'],
                datasets: [
                    {
                        label: 'Expenses',
                        data: [0],
                        backgroundColor: 'rgba(239, 68, 68, 0.35)',
                        borderColor: '#ef4444',
                        borderWidth: 2,
                    },
                ],
            };
        }
        return {
            type: 'bar',
            labels: categories.map((item) => item.category),
            datasets: [
                {
                    label: 'Expenses by category',
                    data: categories.map((item) => item.total),
                    backgroundColor: 'rgba(239, 68, 68, 0.72)',
                    borderColor: '#ef4444',
                    borderWidth: 2,
                    borderRadius: 8,
                },
            ],
        };
    }

    if (metric === 'income') {
        const incomes = analytics.incomes || [];
        if (incomes.length === 0) {
            return {
                type: 'bar',
                labels: ['No income yet'],
                datasets: [
                    {
                        label: 'Income',
                        data: [0],
                        backgroundColor: 'rgba(34, 197, 94, 0.35)',
                        borderColor: '#22c55e',
                        borderWidth: 2,
                    },
                ],
            };
        }
        return {
            type: 'bar',
            labels: incomes.map((item) => item.title),
            datasets: [
                {
                    label: 'Income entries',
                    data: incomes.map((item) => item.amount),
                    backgroundColor: 'rgba(34, 197, 94, 0.72)',
                    borderColor: '#22c55e',
                    borderWidth: 2,
                    borderRadius: 8,
                },
            ],
        };
    }

    return {
        type: 'bar',
        labels: ['Income', 'Expenses'],
        datasets: [
            {
                label: 'Totals',
                data: [analytics.income_total, analytics.expense_total],
                backgroundColor: ['rgba(34, 197, 94, 0.72)', 'rgba(239, 68, 68, 0.72)'],
                borderColor: ['#22c55e', '#ef4444'],
                borderWidth: 2,
                borderRadius: 8,
            },
        ],
    };
}

function ChartPanel({ metric, analytics }) {
    const canvasRef = useRef(null);
    const chartRef = useRef(null);

    useEffect(() => {
        if (!canvasRef.current || typeof Chart === 'undefined') return;

        const config = buildChartConfig(metric, analytics);
        const ctx = canvasRef.current.getContext('2d');

        if (chartRef.current) {
            chartRef.current.destroy();
        }

        chartRef.current = new Chart(ctx, {
            type: config.type,
            data: {
                labels: config.labels,
                datasets: config.datasets,
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: metric === 'both',
                        position: 'top',
                        labels: {
                            color: '#334155',
                            usePointStyle: true,
                            padding: 20,
                        },
                    },
                    tooltip: {
                        backgroundColor: '#111827',
                        titleColor: '#f8fafc',
                        bodyColor: '#e2e8f0',
                        padding: 14,
                        cornerRadius: 12,
                        callbacks: {
                            label: (context) => {
                                const value = context.parsed.y ?? context.parsed;
                                return `${context.dataset.label}: ${formatMoney(value)}`;
                            },
                        },
                    },
                },
                scales: {
                    x: {
                        ticks: { color: '#475569', font: { size: 12 } },
                        grid: { display: false },
                    },
                    y: {
                        beginAtZero: true,
                        ticks: {
                            color: '#475569',
                            callback: (value) => formatMoney(value),
                        },
                        grid: { color: 'rgba(15, 23, 42, 0.06)' },
                    },
                },
            },
        });

        return () => {
            if (chartRef.current) {
                chartRef.current.destroy();
                chartRef.current = null;
            }
        };
    }, [metric, analytics]);

    return (
        <div className="chart-container" style={{ minHeight: 420 }}>
            <canvas ref={canvasRef} id="monthlyChart" />
        </div>
    );
}

function DashboardApp() {
    const [metric, setMetric] = useState('expense');
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchAnalytics = useCallback(async () => {
        const token = localStorage.getItem('token');
        if (!token) {
            window.location.href = '/';
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await fetch(`${API_URL}/dashboard/analytics`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (response.status === 401) {
                localStorage.removeItem('token');
                window.location.href = '/';
                return;
            }

            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                throw new Error(body.detail || 'Failed to load dashboard data');
            }

            const json = await response.json();
            setAnalytics(json);
        } catch (err) {
            setError(err.message || 'Failed to load dashboard data');
            setAnalytics(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAnalytics();

        const onVisible = () => {
            if (document.visibilityState === 'visible') {
                fetchAnalytics();
            }
        };

        document.addEventListener('visibilitychange', onVisible);
        return () => document.removeEventListener('visibilitychange', onVisible);
    }, [fetchAnalytics]);

    const totals = analytics || {
        income_total: 0,
        expense_total: 0,
        balance: 0,
        expense_count: 0,
        income_count: 0,
    };

    const chartTitle =
        metric === 'expense'
            ? 'Expenses by category'
            : metric === 'income'
              ? 'Income entries'
              : 'Income vs expenses';

    return (
        <div className="dashboard-root">
            <nav className="navbar dashboard-navbar">
                <div className="brand-group">
                    <span className="brand-badge">Live</span>
                    <div>
                        <h1>Expense Dashboard</h1>
                        <p className="nav-subtext">
                            {analytics?.username
                                ? `Charts for ${analytics.username}'s data`
                                : 'Your expense and income charts'}
                        </p>
                    </div>
                </div>
                <div className="nav-actions">
                    <span className="nav-user">
                        {loading ? 'Updating…' : `${totals.expense_count} expenses · ${totals.income_count} incomes`}
                    </span>
                    <button className="feature-button" onClick={() => (window.location.href = '/records')}>
                        All Records
                    </button>
                    <button className="feature-button" onClick={fetchAnalytics} disabled={loading}>
                        Refresh
                    </button>
                    <button className="feature-button" onClick={() => (window.location.href = '/')}>
                        Back to Tracker
                    </button>
                </div>
            </nav>

            {error && (
                <section className="panel chart-panel">
                    <p className="subtext" style={{ color: '#dc2626' }}>{error}</p>
                </section>
            )}

            <section className="dashboard-header">
                <div>
                    <p className="eyebrow">Financial Overview</p>
                    <h2>Graph-powered budget insights</h2>
                    <p className="subtext">
                        Totals and charts are built from your saved expenses and income in the database.
                    </p>
                </div>
                <div className="status-chip">
                    <span className="status-dot"></span>
                    Live data
                </div>
            </section>

            <section className="dashboard-card-row">
                <article className="summary-card">
                    <p>Total Income</p>
                    <h2>{formatMoney(totals.income_total)}</h2>
                </article>
                <article className="summary-card">
                    <p>Total Expenses</p>
                    <h2>{formatMoney(totals.expense_total)}</h2>
                </article>
                <article className="summary-card">
                    <p>Remaining Balance</p>
                    <h2>{formatMoney(totals.balance)}</h2>
                </article>
                <article className="summary-card">
                    <p>Total Records</p>
                    <h2>{totals.expense_count + totals.income_count}</h2>
                </article>
            </section>

            <section className="panel chart-panel">
                <div className="panel-header">
                    <div>
                        <h3>{chartTitle}</h3>
                        <p>
                            Switch views to see expenses by category, individual income entries, or income vs expense totals.
                        </p>
                    </div>
                    <div className="chart-legend">
                        <span><span className="legend-dot income"></span>Income</span>
                        <span><span className="legend-dot expense"></span>Expense</span>
                    </div>
                </div>

                <div className="chart-filter-row">
                    <span className="filter-label">View:</span>
                    {['expense', 'income', 'both'].map((value) => (
                        <button
                            key={value}
                            className={`metric-btn ${metric === value ? 'active' : ''}`}
                            onClick={() => setMetric(value)}
                        >
                            {value === 'both' ? 'Both' : value.charAt(0).toUpperCase() + value.slice(1)}
                        </button>
                    ))}
                </div>

                {loading && !analytics ? (
                    <p className="subtext">Loading your data…</p>
                ) : (
                    <ChartPanel metric={metric} analytics={analytics} />
                )}
            </section>

            <section className="dashboard-action-row">
                <button className="feature-button" onClick={() => (window.location.href = '/')}>
                    Add expense or income
                </button>
            </section>
        </div>
    );
}

ReactDOM.createRoot(document.getElementById('react-dashboard-root')).render(<DashboardApp />);
