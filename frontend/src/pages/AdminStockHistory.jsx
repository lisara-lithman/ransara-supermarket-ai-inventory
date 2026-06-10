import React, { useState, useEffect } from 'react';
import { History, Package, Search, RefreshCw, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import api from '../api';

function AdminStockHistory() {
  const [historyLog, setHistoryLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('desc');
  const [isBackfilling, setIsBackfilling] = useState(false);
  const today = new Date();
  const initDateStr = today.getFullYear() + '-' + 
                      String(today.getMonth() + 1).padStart(2, '0') + '-' + 
                      String(today.getDate()).padStart(2, '0');
  const [reportDate, setReportDate] = useState(initDateStr);
  const [outOfStockCount, setOutOfStockCount] = useState(0);

  const fetchAllHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/stock-history', { skipGlobal403: true });
      setHistoryLog(res.data);
      
      const prodRes = await api.get('/inventory/products', { skipGlobal403: true });
      const outOfStock = prodRes.data.filter(p => p.current_quantity <= 0).length;
      setOutOfStockCount(outOfStock);
    } catch (err) {
      console.error('Failed to load stock history:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAllHistory();
  }, [sortOrder]);

  const parseChanges = (changesRaw) => {
    if (!changesRaw) return [{ field: 'Change', old: '—', newVal: '—' }];

    // Try JSON format first: {"field": {"old": "x", "new": "y"}}
    try {
      const parsed = JSON.parse(changesRaw);
      if (typeof parsed === 'object' && !Array.isArray(parsed)) {
        return Object.entries(parsed).map(([field, val]) => ({
          field,
          old: val.old ?? '—',
          newVal: val.new ?? '—',
        }));
      }
    } catch (_) {}

    // Plain string format: "quantity: 45 -> 60, retail_price: 55.00 -> 65.00 [Reason: Damaged (-5)]"
    let reason = '';
    let mainString = changesRaw;
    const reasonMatch = changesRaw.match(/\[Reason:\s*(.+?)\]/);
    if (reasonMatch) {
      reason = reasonMatch[1];
      mainString = changesRaw.replace(reasonMatch[0], '').trim();
    }

    const parts = mainString.split(',').map(s => s.trim()).filter(Boolean);
    const entries = parts.map(part => {
      const match = part.match(/^(.+?):\s*(.+?)\s*->\s*(.+)$/);
      if (match) {
        return { field: match[1].trim(), old: match[2].trim(), newVal: match[3].trim() };
      }
      return { field: 'Change', old: '—', newVal: part };
    });

    if (reason) {
      entries.push({ field: 'reason', old: '—', newVal: reason });
    }
    return entries;
  };


  const formatFieldName = (field) => {
    return field.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  };

  const reportLog = historyLog.filter(entry => {
    const entryDate = new Date(entry.timestamp);
    const entryDateStr = entryDate.getFullYear() + '-' + 
                        String(entryDate.getMonth() + 1).padStart(2, '0') + '-' + 
                        String(entryDate.getDate()).padStart(2, '0');
    return entryDateStr === reportDate;
  });

  const filteredLog = reportLog.filter((entry) => {
    const q = searchQuery.toLowerCase();
    return (
      !searchQuery ||
      entry.product_name?.toLowerCase().includes(q) ||
      entry.product_sku?.toLowerCase().includes(q) ||
      entry.batch_number?.toLowerCase().includes(q) ||
      String(entry.edited_by).includes(q)
    );
  });

  const handlePrint = () => {
    const oldTitle = document.title;
    const formattedDate = reportDate.replace(/-/g, '_');
    document.title = `${formattedDate}_Daily_Report`;
    window.print();
    document.title = oldTitle;
  };

  const handleBackfill = async () => {
    setIsBackfilling(true);
    try {
      const res = await api.post('/inventory/backfill-history');
      alert(`Done! ${res.data.backfilled} missing batch record(s) were synced to the log.`);
      fetchAllHistory();
    } catch (err) {
      alert('Backfill failed: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsBackfilling(false);
    }
  };

  const stats = reportLog.reduce((acc, entry) => {
    const changes = parseChanges(entry.changes);
    changes.forEach(c => {
      if (c.field.toLowerCase().includes('quantity')) {
        const diff = parseFloat(c.newVal) - parseFloat(c.old);
        if (diff > 0) acc.additions += diff;
        else acc.removals += Math.abs(diff);
      }
    });
    return acc;
  }, { additions: 0, removals: 0 });

  return (
    <div className="stock-history-container">
      <style>
        {`
          @media screen {
            .printable-report { display: none !important; }
          }
          @media print {
            .no-print { display: none !important; }
            .printable-report { display: block !important; }
            body { background: white !important; }
            .card { border: none !important; box-shadow: none !important; }
          }
        `}
      </style>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 className="text-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <History color="var(--color-primary)" /> Stock Change Log
        </h2>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input 
            type="date" 
            className="input-field" 
            value={reportDate} 
            onChange={(e) => setReportDate(e.target.value)}
            style={{ margin: 0, width: '150px' }}
          />
          <button
            onClick={handlePrint}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 16px', backgroundColor: '#10b981' }}
          >
            <Package size={15} /> Generate Daily Report
          </button>
          <button
            onClick={fetchAllHistory}
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 16px' }}
          >
            <RefreshCw size={15} /> Refresh
          </button>
          <button
            onClick={handleBackfill}
            disabled={isBackfilling}
            className="btn"
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 16px', backgroundColor: '#f59e0b', color: 'white' }}
            title="Sync any stock batches missing from the log"
          >
            <RefreshCw size={15} style={isBackfilling ? { animation: 'spin 1s linear infinite' } : {}} />
            {isBackfilling ? 'Syncing...' : 'Sync Missing'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print" style={{ display: 'flex', gap: '15px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px' }}>
          <Search size={15} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            placeholder="Search by product, SKU, batch or admin ID..."
            className="input-field"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ paddingLeft: '36px', margin: 0, width: '100%' }}
          />
        </div>
        <select
          className="input-field"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          style={{ width: '180px', margin: 0 }}
        >
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First</option>
        </select>
      </div>

      {/* Summary Card */}
      <div className="no-print" style={{ display: 'flex', gap: '15px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px', borderLeft: '4px solid var(--color-primary)' }}>
          <History size={22} color="var(--color-primary)" />
          <div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Daily Changes</p>
            <p style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: 'var(--text-main)' }}>{reportLog.length}</p>
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px', borderLeft: '4px solid var(--color-warning)' }}>
          <Package size={22} color="var(--color-warning)" />
          <div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Products Affected</p>
            <p style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: 'var(--text-main)' }}>
              {new Set(reportLog.map((e) => e.product_sku)).size}
            </p>
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '160px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px', borderLeft: '4px solid var(--color-info)' }}>
          <AlertTriangle size={22} color="var(--color-info)" />
          <div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Showing</p>
            <p style={{ margin: 0, fontSize: '22px', fontWeight: '700', color: 'var(--text-main)' }}>{filteredLog.length}</p>
          </div>
        </div>
      </div>

      {/* Log Table */}
      <div className="card no-print" style={{ padding: 0, overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-light)' }}>
            <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
            <p>Loading stock change history...</p>
          </div>
        ) : filteredLog.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-light)' }}>
            <History size={40} style={{ marginBottom: '12px', opacity: 0.4 }} />
            <p style={{ fontSize: '15px' }}>No stock changes found.</p>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '800px' }}>
            <thead style={{ backgroundColor: 'var(--bg-muted)', borderBottom: '2px solid var(--border-light)' }}>
              <tr>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Date & Time</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Product</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Batch</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Admin ID</th>
                <th style={{ padding: '14px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Changes Made</th>
              </tr>
            </thead>
            <tbody>
              {filteredLog.map((entry, idx) => {
                const changes = parseChanges(entry.changes);
                return (
                  <tr key={`${entry.id}-${idx}`} style={{ borderBottom: '1px solid var(--border-light)', verticalAlign: 'top' }}>
                    {/* Date */}
                    <td style={{ padding: '14px 16px', whiteSpace: 'nowrap', fontSize: '13px', color: 'var(--text-muted)' }}>
                      <div style={{ fontWeight: '600', color: 'var(--text-main)', fontSize: '13px' }}>
                        {new Date(entry.timestamp).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                      <div style={{ fontSize: '12px', marginTop: '2px' }}>
                        {new Date(entry.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    {/* Product */}
                    <td style={{ padding: '14px 16px', fontSize: '13px' }}>
                      <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{entry.product_name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{entry.product_sku}</div>
                    </td>
                    {/* Batch */}
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '4px 10px', backgroundColor: 'var(--bg-muted)', borderRadius: '20px', fontSize: '12px', fontWeight: '600', color: 'var(--text-main)' }}>
                        {entry.batch_number}
                      </span>
                    </td>
                    {/* Admin */}
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '4px 10px', backgroundColor: '#eef2ff', borderRadius: '20px', fontSize: '12px', fontWeight: '600', color: '#4f46e5' }}>
                        Admin #{entry.edited_by}
                      </span>
                    </td>
                    {/* Changes */}
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {changes.map((c, i) => (
                          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-main)', minWidth: '90px' }}>
                              {formatFieldName(c.field)}
                            </span>
                            <span style={{ padding: '2px 8px', backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '4px', fontSize: '12px' }}>
                              {c.old}
                            </span>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>→</span>
                            <span style={{ padding: '2px 8px', backgroundColor: '#dcfce7', color: '#166534', borderRadius: '4px', fontSize: '12px' }}>
                              {c.newVal}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      {/* PREMIUM PRINTABLE REPORT */}
      <div className="printable-report" style={{ 
        padding: '50px', 
        color: '#1e293b', 
        backgroundColor: 'white',
        minHeight: '297mm' // A4 Height
      }}>
        {/* Header Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '3px solid #0f172a', paddingBottom: '20px', marginBottom: '30px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: '900', letterSpacing: '-0.02em', textTransform: 'uppercase', color: '#0f172a' }}>Daily Inventory Log</h1>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b', fontWeight: '500' }}>FreshMart Superstore • Branch Operations • Internal Document</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#ef4444', marginBottom: '8px', letterSpacing: '0.05em' }}>CONFIDENTIAL</div>
            <p style={{ margin: 0, fontWeight: '800', fontSize: '15px' }}>REPORT DATE: {new Date(reportDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>Generated: {new Date().toLocaleString()}</p>
          </div>
        </div>

        {/* Executive Summary Cards */}
        <div style={{ display: 'flex', gap: '15px', marginBottom: '40px' }}>
          {[
            { label: 'RECORDED EVENTS', value: reportLog.length, desc: 'Total log entries' },
            { label: 'UNITS ADDED', value: `+${stats.additions.toLocaleString()}`, color: '#059669', desc: 'Restock & returns' },
            { label: 'UNITS REMOVED', value: `-${stats.removals.toLocaleString()}`, color: '#dc2626', desc: 'Damages & shrinkage' },
            { label: 'STOCK-OUTS', value: outOfStockCount, color: outOfStockCount > 0 ? '#b91c1c' : '#1e293b', desc: 'Current 0-stock items' }
          ].map((s, i) => (
            <div key={i} style={{ flex: 1, padding: '18px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px' }}>
              <p style={{ margin: 0, fontSize: '10px', color: '#64748b', fontWeight: '800', letterSpacing: '0.05em' }}>{s.label}</p>
              <p style={{ margin: '6px 0 2px 0', fontSize: '22px', fontWeight: '900', color: s.color || '#0f172a' }}>{s.value}</p>
              <p style={{ margin: 0, fontSize: '10px', color: '#94a3b8' }}>{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Table Body */}
        <div style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: '14px', fontWeight: '800', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '15px', borderLeft: '4px solid #0f172a', paddingLeft: '10px' }}>
            Detailed Activity Log
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #e2e8f0' }}>
            <thead style={{ backgroundColor: '#f1f5f9' }}>
              <tr style={{ textAlign: 'left' }}>
                <th style={{ padding: '12px 15px', fontSize: '11px', fontWeight: '800', color: '#475569', borderBottom: '2px solid #cbd5e1' }}>TIME</th>
                <th style={{ padding: '12px 15px', fontSize: '11px', fontWeight: '800', color: '#475569', borderBottom: '2px solid #cbd5e1' }}>PRODUCT DESCRIPTION (SKU)</th>
                <th style={{ padding: '12px 15px', fontSize: '11px', fontWeight: '800', color: '#475569', borderBottom: '2px solid #cbd5e1' }}>ADMIN</th>
                <th style={{ padding: '12px 15px', fontSize: '11px', fontWeight: '800', color: '#475569', borderBottom: '2px solid #cbd5e1', textAlign: 'right' }}>VARIANCE</th>
                <th style={{ padding: '12px 15px', fontSize: '11px', fontWeight: '800', color: '#475569', borderBottom: '2px solid #cbd5e1' }}>ADJUSTMENT REASON</th>
              </tr>
            </thead>
            <tbody>
              {reportLog.length === 0 ? (
                <tr><td colSpan="5" style={{ padding: '50px', textAlign: 'center', color: '#94a3b8', fontStyle: 'italic' }}>No activity records found for the specified date range.</td></tr>
              ) : (
                reportLog.map((entry, idx) => {
                  const changes = parseChanges(entry.changes);
                  const qtyChange = changes.find(c => c.field.toLowerCase().includes('quantity'));
                  const reason = changes.find(c => c.field === 'reason')?.newVal || 'System Update';
                  const diff = qtyChange ? (parseFloat(qtyChange.newVal) - parseFloat(qtyChange.old)) : 0;
                  
                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #f1f5f9', backgroundColor: idx % 2 === 0 ? 'white' : '#fafafa' }}>
                      <td style={{ padding: '12px 15px', fontSize: '12px', fontWeight: '600' }}>{new Date(entry.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</td>
                      <td style={{ padding: '12px 15px', fontSize: '12px' }}>
                        <div style={{ fontWeight: '700', color: '#1e293b' }}>{entry.product_name}</div>
                        <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace' }}>SKU: {entry.product_sku}</div>
                      </td>
                      <td style={{ padding: '12px 15px', fontSize: '12px', color: '#475569' }}>User#{entry.edited_by}</td>
                      <td style={{ padding: '12px 15px', fontSize: '13px', fontWeight: '800', textAlign: 'right', color: diff > 0 ? '#059669' : diff < 0 ? '#dc2626' : '#64748b' }}>
                        {diff > 0 ? `+${diff}` : diff === 0 ? '—' : diff}
                      </td>
                      <td style={{ padding: '12px 15px', fontSize: '11px' }}>
                        <span style={{ 
                          padding: '3px 7px', 
                          borderRadius: '2px', 
                          backgroundColor: diff < 0 ? '#fee2e2' : '#ecfdf5',
                          color: diff < 0 ? '#991b1b' : '#065f46',
                          fontWeight: '700',
                          fontSize: '9px',
                          textTransform: 'uppercase',
                          marginRight: '8px'
                        }}>
                          {reason.split(' ')[0]}
                        </span>
                        <span style={{ color: '#64748b' }}>{mainStringWithoutReason(entry.changes)}</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Global Summary Footnote */}
        <div style={{ padding: '20px', border: '1px solid #e2e8f0', borderRadius: '4px', marginBottom: '60px' }}>
          <p style={{ margin: 0, fontSize: '12px', color: '#475569', lineHeight: '1.6' }}>
            <strong>Inventory Integrity Statement:</strong> This document serves as an official record of stock movements. 
            As of this report, there are <strong>{outOfStockCount}</strong> distinct products with zero available inventory. 
            All discrepancies over 10% must be investigated by the floor supervisor.
          </p>
        </div>

        {/* Authorization Section */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '50px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ borderBottom: '1px solid #0f172a', height: '40px' }}></div>
            <p style={{ margin: '10px 0 0 0', fontSize: '12px', fontWeight: '800', textTransform: 'uppercase' }}>Operations Supervisor</p>
            <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>Date: ____________________</p>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ borderBottom: '1px solid #0f172a', height: '40px' }}></div>
            <p style={{ margin: '10px 0 0 0', fontSize: '12px', fontWeight: '800', textTransform: 'uppercase' }}>Store Manager Approval</p>
            <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>Date: ____________________</p>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ borderBottom: '1px solid #0f172a', height: '40px' }}></div>
            <p style={{ margin: '10px 0 0 0', fontSize: '12px', fontWeight: '800', textTransform: 'uppercase' }}>Inventory Auditor</p>
            <p style={{ margin: '2px 0 0 0', fontSize: '11px', color: '#64748b' }}>Date: ____________________</p>
          </div>
        </div>

        {/* Footer Page Info */}
        <div style={{ position: 'absolute', bottom: '40px', left: '50px', right: '50px', borderTop: '1px solid #e2e8f0', paddingTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
          <p style={{ margin: 0, fontSize: '9px', color: '#94a3b8' }}>FreshMart Inventory Management System • Ver 1.4.0</p>
          <p style={{ margin: 0, fontSize: '9px', color: '#94a3b8' }}>Page 1 of 1</p>
        </div>
      </div>
    </div>
  );
}

// Helper to clean main string for report
function mainStringWithoutReason(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw.replace(/\[Reason:\s*.+?\]/, '').replace(/quantity:\s*\d+\.?\d*\s*->\s*\d+\.?\d*/, '').replace(/,\s*,/g, ',').trim().replace(/^,|,$/g, '');
}

export default AdminStockHistory;
