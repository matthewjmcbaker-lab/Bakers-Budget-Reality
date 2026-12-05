
import { useState } from 'react'
import './App.css'

const money = (amount: number) =>
  new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    maximumFractionDigits: 0,
  }).format(amount)

const navigation = [
  { icon: '⌂', label: 'Dashboard' },
  { icon: '↔', label: 'Transactions' },
  { icon: '▤', label: 'Budgets' },
  { icon: '◎', label: 'Goals & Savings' },
  { icon: '◈', label: 'Debt Manager' },
  { icon: '⌁', label: 'Future Planner' },
  { icon: '↗', label: 'Investments' },
]

const expenses = [
  { name: 'Groceries', category: 'Food & household', amount: 680, color: '#64b99a', icon: '🛒' },
  { name: 'Mortgage / Rent', category: 'Housing', amount: 1250, color: '#7698df', icon: '🏠' },
  { name: 'Transport', category: 'Fuel & travel', amount: 340, color: '#e6ae61', icon: '🚗' },
  { name: 'Utilities', category: 'Bills', amount: 215, color: '#bd91d6', icon: '💡' },
]

function App() {
  const [active, setActive] = useState('Dashboard')

  const totalIncome = 6500
  const totalExpenses = 2485
  const savings = 1250
  const remaining = totalIncome - totalExpenses - savings

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">B</div>
          <div>
            <h2>Baker's Budget</h2>
            <span>REALITY</span>
          </div>
        </div>

        <div className="household-label">HOUSEHOLD FINANCES</div>

        <nav>
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${active === item.label ? 'selected' : ''}`}
              onClick={() => setActive(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="couple-card">
            <div className="avatar-pair">
              <span>M</span>
              <span>J</span>
            </div>
            <div>
              <strong>Matt & Jazy</strong>
              <small>2 members</small>
            </div>
            <span className="online-dot" />
          </div>
          <div className="sidebar-footer">YOUR MONEY. YOUR FUTURE.</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="eyebrow">HOUSEHOLD FINANCIAL CENTRE</div>
            <h1>{active === 'Dashboard' ? 'Your financial picture' : active}</h1>
            <p>One household. One plan. A better financial future.</p>
          </div>
          <div className="topbar-right">
            <div className="date-label">AUSTRALIAN DOLLARS · AUD</div>
            <div className="profile-pair">
              <span>M</span><span>J</span>
              <small>Our account</small>
            </div>
          </div>
        </header>

        {active !== 'Dashboard' && (
          <div className="section-notice">
            <strong>{active}</strong>
            <p>This section is part of our development plan. We'll build its functionality in upcoming stages.</p>
            <button onClick={() => setActive('Dashboard')}>Return to dashboard</button>
          </div>
        )}

        {active === 'Dashboard' && (
          <>
            <section className="welcome-banner">
              <div>
                <span className="banner-tag">✦ YOUR HOUSEHOLD OVERVIEW</span>
                <h2>Build a future<br />you can look forward to.</h2>
                <p>Understand your money today. Plan for what comes next.</p>
              </div>
              <div className="banner-art" aria-hidden="true">
                <div className="art-circle circle-one" />
                <div className="art-circle circle-two" />
                <div className="art-chart">↗</div>
                <div className="art-sparkle">✦</div>
              </div>
            </section>

            <section className="metric-grid">
              <article className="metric-card primary-metric">
                <div className="metric-top">
                  <span>HOUSEHOLD INCOME</span>
                  <span className="metric-icon green">↗</span>
                </div>
                <strong>{money(totalIncome)}</strong>
                <small>Monthly combined income</small>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span>TOTAL EXPENSES</span>
                  <span className="metric-icon orange">↘</span>
                </div>
                <strong>{money(totalExpenses)}</strong>
                <small>Monthly spending</small>
              </article>

              <article className="metric-card">
                <div className="metric-top">
                  <span>SAVINGS</span>
                  <span className="metric-icon blue">◎</span>
                </div>
                <strong>{money(savings)}</strong>
                <small>Monthly contributions</small>
              </article>

              <article className="metric-card highlight-metric">
                <div className="metric-top">
                  <span>MONEY REMAINING</span>
                  <span className="metric-icon purple">✦</span>
                </div>
                <strong>{money(remaining)}</strong>
                <small>After expenses and savings</small>
              </article>
            </section>

            <section className="content-grid">
              <article className="panel spending-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">WHERE YOUR MONEY GOES</span>
                    <h3>Monthly spending</h3>
                  </div>
                  <span className="period-pill">Monthly</span>
                </div>

                <div className="spending-total">{money(totalExpenses)}</div>
                <div className="progress-track">
                  {expenses.map((expense) => (
                    <div
                      key={expense.name}
                      style={{
                        width: `${(expense.amount / totalExpenses) * 100}%`,
                        backgroundColor: expense.color,
                      }}
                    />
                  ))}
                </div>

                <div className="expense-list">
                  {expenses.map((expense) => (
                    <div className="expense-row" key={expense.name}>
                      <div className="expense-name">
                        <span className="expense-icon">{expense.icon}</span>
                        <div>
                          <strong>{expense.name}</strong>
                          <small>{expense.category}</small>
                        </div>
                      </div>
                      <strong>{money(expense.amount)}</strong>
                    </div>
                  ))}
                </div>
              </article>

              <article className="panel future-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">LOOKING AHEAD</span>
                    <h3>Our future planner</h3>
                  </div>
                  <span className="future-icon">✧</span>
                </div>

                <div className="future-illustration">
                  <div className="future-sun" />
                  <div className="future-line" />
                  <span className="future-star">✦</span>
                  <span className="future-mountain">⌁</span>
                </div>

                <h4>Your future starts with today's decisions.</h4>
                <p>Explore savings projections, debt-free dates and what-if scenarios.</p>
                <button className="planner-button" onClick={() => setActive('Future Planner')}>
                  Explore future planning <span>→</span>
                </button>
              </article>
            </section>

            <section className="bottom-grid">
              <article className="panel goals-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">YOUR FINANCIAL MILESTONES</span>
                    <h3>Savings goals</h3>
                  </div>
                  <button className="text-button" onClick={() => setActive('Goals & Savings')}>View all →</button>
                </div>
                <div className="empty-goal">
                  <div className="goal-symbol">◎</div>
                  <div>
                    <strong>Your goals start here</strong>
                    <p>Set your first savings target and track your progress together.</p>
                  </div>
                </div>
              </article>

              <article className="panel debt-panel">
                <div className="panel-heading">
                  <div>
                    <span className="eyebrow">TAKE CONTROL</span>
                    <h3>Debt management</h3>
                  </div>
                  <span className="debt-icon">◇</span>
                </div>
                <p>Track loans, interest rates and repayments. Work towards becoming debt-free.</p>
                <button className="text-button" onClick={() => setActive('Debt Manager')}>Explore debt manager →</button>
              </article>
            </section>

            <footer className="dashboard-footer">
              <span>BAKER'S BUDGET REALITY</span>
              <span>YOUR MONEY. YOUR GOALS. YOUR FUTURE.</span>
            </footer>
          </>
        )}
      </main>
    </div>
  )
}

export default App
