import { useState, useEffect } from 'react'
import './App.css'

const API_URL = 'http://localhost:3001/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [customers, setCustomers] = useState([]);
  const [balances, setBalances] = useState([]);
  const [collections, setCollections] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [salesSummary, setSalesSummary] = useState({});
  const [topCustomers, setTopCustomers] = useState([]);
  const [monthlySales, setMonthlySales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastUpdate, setLastUpdate] = useState(new Date());

  useEffect(() => {
    loadData();
  }, [activeTab]);

  // Auto-refresh every 1 minute for dashboard and transactions
  useEffect(() => {
    if (activeTab === 'dashboard' || activeTab === 'transactions') {
      const interval = setInterval(() => {
        loadData();
        setLastUpdate(new Date());
      }, 60000); // 60 seconds

      return () => clearInterval(interval);
    }
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'dashboard') {
        const [summaryRes, topRes, monthlyRes, transRes] = await Promise.all([
          fetch(`${API_URL}/sales/summary`),
          fetch(`${API_URL}/sales/top-customers?limit=5`),
          fetch(`${API_URL}/sales/monthly`),
          fetch(`${API_URL}/sales/transactions?limit=10`)
        ]);
        setSalesSummary(await summaryRes.json());
        setTopCustomers(await topRes.json());
        setMonthlySales(await monthlyRes.json());
        setTransactions(await transRes.json());
      } else if (activeTab === 'transactions') {
        const res = await fetch(`${API_URL}/sales/transactions?limit=100`);
        setTransactions(await res.json());
      } else if (activeTab === 'customers') {
        const res = await fetch(`${API_URL}/customers?limit=50`);
        setCustomers(await res.json());
      } else if (activeTab === 'balance') {
        const res = await fetch(`${API_URL}/balance`);
        setBalances(await res.json());
      } else if (activeTab === 'collections') {
        const res = await fetch(`${API_URL}/collections`);
        setCollections(await res.json());
      } else if (activeTab === 'salesreps') {
        const res = await fetch(`${API_URL}/salesreps`);
        setSalesReps(await res.json());
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setLoading(false);
  };

  const handleSearch = async () => {
    if (activeTab === 'customers' && searchTerm) {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/customers?search=${searchTerm}`);
        setCustomers(await res.json());
      } catch (error) {
        console.error('Error searching:', error);
      }
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    if (!value) return 'Rp 0';
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('id-ID');
  };

  const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <h1>📊 Sales & AR</h1>
        <ul className="nav-menu">
          <li className="nav-item">
            <div
              className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              🏠 Dashboard
            </div>
          </li>
          <li className="nav-item">
            <div
              className={`nav-link ${activeTab === 'transactions' ? 'active' : ''}`}
              onClick={() => setActiveTab('transactions')}
            >
              🧾 Transaksi
            </div>
          </li>
          <li className="nav-item">
            <div
              className={`nav-link ${activeTab === 'customers' ? 'active' : ''}`}
              onClick={() => setActiveTab('customers')}
            >
              👥 Customers
            </div>
          </li>
          <li className="nav-item">
            <div
              className={`nav-link ${activeTab === 'balance' ? 'active' : ''}`}
              onClick={() => setActiveTab('balance')}
            >
              💰 AR Balance
            </div>
          </li>
          <li className="nav-item">
            <div
              className={`nav-link ${activeTab === 'collections' ? 'active' : ''}`}
              onClick={() => setActiveTab('collections')}
            >
              📝 Collections
            </div>
          </li>
          <li className="nav-item">
            <div
              className={`nav-link ${activeTab === 'salesreps' ? 'active' : ''}`}
              onClick={() => setActiveTab('salesreps')}
            >
              🧑‍💼 Sales Reps
            </div>
          </li>
        </ul>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="page-header">
          <h2 className="page-title">
            {activeTab === 'dashboard' && '🏠 Sales Dashboard'}
            {activeTab === 'transactions' && '🧾 Transaksi Penjualan'}
            {activeTab === 'customers' && '👥 Customer List'}
            {activeTab === 'balance' && '💰 AR Balance'}
            {activeTab === 'collections' && '📝 Collections'}
            {activeTab === 'salesreps' && '🧑‍💼 Sales Representatives'}
          </h2>
          <p className="page-subtitle">
            Data from SQL Anywhere Database
            {(activeTab === 'dashboard' || activeTab === 'transactions') && (
              <span className="auto-refresh-badge">
                🔄 Auto-refresh 1 menit • Update: {lastUpdate.toLocaleTimeString('id-ID')}
              </span>
            )}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="loading">
            <div className="spinner"></div>
          </div>
        )}

        {/* === DASHBOARD === */}
        {!loading && activeTab === 'dashboard' && (
          <>
            {/* Stats Cards */}
            <div className="stats-container">
              <div className="stat-card">
                <div className="stat-value">{salesSummary.totalTransactions?.toLocaleString() || 0}</div>
                <div className="stat-label">Total Transaksi</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{salesSummary.recentCount?.toLocaleString() || 0}</div>
                <div className="stat-label">Transaksi 30 Hari</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{formatCurrency(salesSummary.recentTotal)}</div>
                <div className="stat-label">Penjualan 30 Hari</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{salesSummary.todayCount || 0}</div>
                <div className="stat-label">Transaksi Hari Ini</div>
              </div>
            </div>

            {/* Two Column Layout */}
            <div className="dashboard-grid">
              {/* Top Customers */}
              <div className="dashboard-card">
                <h3 className="dashboard-card-title">🏆 Top Customers</h3>
                <div className="top-list">
                  {topCustomers.map((cust, idx) => (
                    <div key={idx} className="top-item">
                      <div className="top-rank">{idx + 1}</div>
                      <div className="top-info">
                        <div className="top-name">{cust.CustName || cust.CustID}</div>
                        <div className="top-detail">{cust.transaction_count} transaksi</div>
                      </div>
                      <div className="top-value">{formatCurrency(cust.total_sales)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Monthly Sales */}
              <div className="dashboard-card">
                <h3 className="dashboard-card-title">📈 Penjualan Bulanan</h3>
                <div className="monthly-list">
                  {monthlySales.slice(0, 6).map((m, idx) => (
                    <div key={idx} className="monthly-item">
                      <div className="monthly-period">{monthNames[m.month]} {m.year}</div>
                      <div className="monthly-bar-container">
                        <div
                          className="monthly-bar"
                          style={{ width: `${Math.min(100, (m.total_sales / (monthlySales[0]?.total_sales || 1)) * 100)}%` }}
                        ></div>
                      </div>
                      <div className="monthly-value">{formatCurrency(m.total_sales)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="dashboard-card full-width">
              <h3 className="dashboard-card-title">🕐 Transaksi Terbaru</h3>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>No. Transaksi</th>
                      <th>Tanggal</th>
                      <th>Customer</th>
                      <th>Sales Rep</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.slice(0, 5).map((tr, idx) => (
                      <tr key={idx}>
                        <td>{tr.TrNo}</td>
                        <td>{formatDate(tr.TrDate)}</td>
                        <td>{tr.CustName || tr.CustID}</td>
                        <td>{tr.SalesRepID}</td>
                        <td className="amount">{formatCurrency(tr.NetAmt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* === TRANSACTIONS === */}
        {!loading && activeTab === 'transactions' && (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>No. Transaksi</th>
                  <th>Tanggal</th>
                  <th>Customer</th>
                  <th>Sales Rep</th>
                  <th>Taxable</th>
                  <th>Tax</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tr, idx) => (
                  <tr key={idx}>
                    <td>{tr.TrNo}</td>
                    <td>{formatDate(tr.TrDate)}</td>
                    <td>{tr.CustName || tr.CustID}</td>
                    <td>{tr.SalesRepID}</td>
                    <td className="amount">{formatCurrency(tr.Taxable)}</td>
                    <td className="amount">{formatCurrency(tr.Tax)}</td>
                    <td className="amount amount-positive">{formatCurrency(tr.NetAmt)}</td>
                    <td>
                      <span className={`badge ${tr.Posted ? 'badge-success' : 'badge-warning'}`}>
                        {tr.Posted ? 'Posted' : 'Draft'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Search */}
        {activeTab === 'customers' && (
          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder="Search by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
          </div>
        )}

        {/* Customers */}
        {!loading && activeTab === 'customers' && (
          <div className="cards-grid">
            {customers.map((customer, index) => (
              <div key={index} className="card">
                <div className="card-header">
                  <h3 className="card-title">{customer.CustName || 'No Name'}</h3>
                  <span className="card-id">{customer.CustID}</span>
                </div>
                <div className="card-body">
                  <div className="card-row">
                    <span className="card-label">Address</span>
                    <span className="card-value">{customer.Address || customer.CustAddr1 || '-'}</span>
                  </div>
                  <div className="card-row">
                    <span className="card-label">Phone</span>
                    <span className="card-value">{customer.Phones || customer.CustPhone1 || '-'}</span>
                  </div>
                  <div className="card-row">
                    <span className="card-label">Credit Limit</span>
                    <span className="card-value amount">{formatCurrency(customer.CreditLimit)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Balance */}
        {!loading && activeTab === 'balance' && (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Customer ID</th>
                  <th>Period</th>
                  <th>Debit</th>
                  <th>Credit</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {balances.map((bal, index) => (
                  <tr key={index}>
                    <td>{bal.CustID}</td>
                    <td>{bal.Period || bal.Year}</td>
                    <td className="amount">{formatCurrency(bal.Debit)}</td>
                    <td className="amount">{formatCurrency(bal.Credit)}</td>
                    <td className="amount amount-positive">{formatCurrency(bal.Balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Collections */}
        {!loading && activeTab === 'collections' && (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Collection ID</th>
                  <th>Customer ID</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {collections.map((col, index) => (
                  <tr key={index}>
                    <td>{col.CollectionID}</td>
                    <td>{col.CustID}</td>
                    <td>{col.CollectionDate}</td>
                    <td className="amount">{formatCurrency(col.Amount)}</td>
                    <td>
                      <span className={`badge ${col.Status === 'Posted' ? 'badge-success' : 'badge-warning'}`}>
                        {col.Status || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Sales Reps */}
        {!loading && activeTab === 'salesreps' && (
          <div className="cards-grid">
            {salesReps.map((rep, index) => (
              <div key={index} className="card">
                <div className="card-header">
                  <h3 className="card-title">{rep.SalesRepName || 'No Name'}</h3>
                  <span className="card-id">{rep.SalesRepID}</span>
                </div>
                <div className="card-body">
                  <div className="card-row">
                    <span className="card-label">Phone</span>
                    <span className="card-value">{rep.Phone || '-'}</span>
                  </div>
                  <div className="card-row">
                    <span className="card-label">Email</span>
                    <span className="card-value">{rep.Email || '-'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
