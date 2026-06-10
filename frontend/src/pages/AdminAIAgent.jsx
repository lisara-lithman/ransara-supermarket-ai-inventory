import React, { useState } from 'react';
import {
  Bot, Play, RefreshCw, CheckCircle, AlertTriangle,
  Package, Mail, ShoppingCart, Zap, Clock, TrendingDown
} from 'lucide-react';
import api from '../api';
import { useToast } from '../context/ToastContext';

// ─── Report Parser ──────────────────────────────────────────────────────────
// Parses the AI's markdown text into structured data for display
// Actual AI output format:
// "- Drafted purchase order for 10 units of **PRODUCT** to Supplier at [email](mailto:email)."
function parseReport(reportText) {
  const orders = [];
  const missing = [];

  if (!reportText) return { orders, missing };

  const ordersMatch = reportText.match(/###.*Drafted Purchase Orders([\s\S]*?)(?=###|$)/i);
  const missingMatch = reportText.match(/###.*Missing Supplier Data([\s\S]*?)(?=###|$)/i);

  if (ordersMatch) {
    const lines = ordersMatch[1].split('\n').filter(l => l.trim());
    for (const line of lines) {
      // Format: "- Drafted purchase order for 10 units of **PRODUCT NAME** to Supplier at [email](mailto:email)."
      const match = line.match(/[-*\d.]+\s+.*?(\d+(?:\.\d+)?)\s+units?\s+of\s+\*\*(.+?)\*\*\s+to\s+(.+?)\s+at\s+\[([^\]]+)\]/i);
      if (match) {
        orders.push({
          quantity: match[1],
          product: match[2],
          supplier: match[3].trim(),
          email: match[4],
        });
      } else {
        // Fallback: grab any line that mentions "units of" for different formats
        const fallback = line.match(/[-*\d.]+\s+.*?(\d+(?:\.\d+)?)\s+units?\s+of\s+\*\*(.+?)\*\*/i);
        if (fallback) {
          // try to grab supplier too
          const supplierPart = line.match(/to\s+(.+?)(?:\s+at|$)/i);
          const emailPart = line.match(/\[([^\]]+@[^\]]+)\]/);
          orders.push({
            quantity: fallback[1],
            product: fallback[2],
            supplier: supplierPart ? supplierPart[1].trim() : 'Unknown Supplier',
            email: emailPart ? emailPart[1] : '—',
          });
        }
      }
    }
  }

  if (missingMatch) {
    const block = missingMatch[1];
    // If block says "all products" or "no products", it means nothing is missing
    const allGood = /all products|no products|none/i.test(block);
    if (!allGood) {
      const lines = block.split('\n').filter(l => l.trim());
      for (const line of lines) {
        const match = line.match(/[-*]\s+\*\*(.+?)\*\*/);
        if (match) {
          missing.push(match[1]);
        } else {
          const plain = line.match(/^[-*]\s+(.+)/);
          if (plain) missing.push(plain[1].trim());
        }
      }
    }
  }

  return { orders, missing };
}

// ─── Order Card ──────────────────────────────────────────────────────────────
function OrderCard({ order, index }) {
  if (order.raw) {
    return (
      <div style={styles.orderCard}>
        <div style={styles.orderIndex}>{index + 1}</div>
        <div style={styles.orderBody}>
          <p style={{ margin: 0, color: '#1e293b', fontSize: '14px' }}>{order.raw}</p>
        </div>
      </div>
    );
  }
  return (
    <div style={styles.orderCard}>
      <div style={styles.orderIndex}>{index + 1}</div>
      <div style={styles.orderBody}>
        <div style={styles.orderProduct}>
          <Package size={15} color="#6366f1" style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 700, color: '#1e293b', fontSize: '15px' }}>{order.product}</span>
        </div>
        <div style={styles.orderMeta}>
          <span style={styles.orderBadge}>
            <ShoppingCart size={12} />
            Order {order.quantity} units
          </span>
          <span style={styles.orderSupplier}>→ {order.supplier}</span>
          <span style={styles.orderEmail}>
            <Mail size={12} />
            {order.email}
          </span>
        </div>
      </div>
      <div style={styles.orderStatus}>
        <CheckCircle size={18} color="#10b981" />
        <span style={{ color: '#10b981', fontSize: '12px', fontWeight: 600 }}>DRAFTED</span>
      </div>
    </div>
  );
}

// ─── Missing Card ─────────────────────────────────────────────────────────────
function MissingCard({ name, index }) {
  return (
    <div style={styles.missingCard}>
      <AlertTriangle size={15} color="#f59e0b" style={{ flexShrink: 0 }} />
      <span style={{ color: '#92400e', fontWeight: 600, fontSize: '14px' }}>{name}</span>
      <span style={styles.missingTag}>Assign Supplier</span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
function AdminAIAgent() {
  const [isRunning, setIsRunning] = useState(false);
  const [reportText, setReportText] = useState('');
  const [ranAt, setRanAt] = useState(null);
  const { addToast } = useToast();

  const runAgent = async () => {
    setIsRunning(true);
    setReportText('');
    setRanAt(null);
    try {
      const response = await api.post('/ai-agent/run-reorder');
      if (response.data.status === 'success') {
        setReportText(response.data.report);
        setRanAt(new Date());
        addToast('AI Agent finished analysis successfully!', 'success');
      } else {
        addToast(response.data.message || 'Agent failed to complete', 'error');
      }
    } catch (err) {
      console.error('AI Agent error:', err);
      addToast(err.response?.data?.detail || err.message || 'Error communicating with AI Agent', 'error');
    } finally {
      setIsRunning(false);
    }
  };

  const { orders, missing } = parseReport(reportText);

  return (
    <div style={styles.page}>
      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
        .run-btn:hover { opacity: 0.88; transform: translateY(-1px); }
        .run-btn:active { transform: translateY(0); }
      `}</style>

      {/* ── Header ── */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>
            <Bot size={28} color="#6366f1" />
            AI Inventory Reorder Agent
          </h1>
          <p style={styles.subtitle}>
            Automatically scans low stock, identifies suppliers, and drafts purchase orders.
          </p>
        </div>
        <button className="run-btn" onClick={runAgent} disabled={isRunning} style={{
          ...styles.runBtn,
          background: isRunning ? '#94a3b8' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          cursor: isRunning ? 'not-allowed' : 'pointer',
        }}>
          {isRunning
            ? <><RefreshCw size={18} className="spin" /> Running Agent...</>
            : <><Zap size={18} /> Run Agent Now</>}
        </button>
      </div>

      {/* ── Loading State ── */}
      {isRunning && (
        <div style={styles.loadingBox}>
          <RefreshCw size={42} color="#6366f1" className="spin" />
          <h3 style={{ margin: '16px 0 8px', color: '#1e293b', fontSize: '18px' }}>Agent is working...</h3>
          <p style={{ margin: 0, color: '#64748b' }}>Scanning products → Looking up suppliers → Drafting orders</p>
          <div style={styles.steps}>
            {['Checking low stock items', 'Looking up supplier contacts', 'Drafting purchase orders', 'Generating report'].map((step, i) => (
              <div key={i} style={styles.stepItem}>
                <RefreshCw size={13} color="#6366f1" className="spin" />
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty State ── */}
      {!reportText && !isRunning && (
        <div style={styles.emptyBox}>
          <Bot size={52} color="#c7d2fe" />
          <h3 style={{ margin: '16px 0 6px', color: '#475569' }}>Ready to analyse inventory</h3>
          <p style={{ margin: 0, color: '#94a3b8', fontSize: '14px' }}>Click "Run Agent Now" to start the autonomous reorder check.</p>
        </div>
      )}

      {/* ── Results ── */}
      {reportText && !isRunning && (
        <div>
          {/* Summary Bar */}
          <div style={styles.summaryBar}>
            <div style={{ ...styles.summaryCard, borderColor: '#10b981', background: '#f0fdf4' }}>
              <CheckCircle size={22} color="#10b981" />
              <div>
                <p style={{ margin: 0, fontSize: '26px', fontWeight: 800, color: '#065f46' }}>{orders.length}</p>
                <p style={{ margin: 0, fontSize: '13px', color: '#059669', fontWeight: 500 }}>Purchase Orders Drafted</p>
              </div>
            </div>
            <div style={{ ...styles.summaryCard, borderColor: '#f59e0b', background: '#fffbeb' }}>
              <AlertTriangle size={22} color="#f59e0b" />
              <div>
                <p style={{ margin: 0, fontSize: '26px', fontWeight: 800, color: '#92400e' }}>{missing.length}</p>
                <p style={{ margin: 0, fontSize: '13px', color: '#d97706', fontWeight: 500 }}>Products Need Attention</p>
              </div>
            </div>
            <div style={{ ...styles.summaryCard, borderColor: '#6366f1', background: '#eef2ff' }}>
              <TrendingDown size={22} color="#6366f1" />
              <div>
                <p style={{ margin: 0, fontSize: '26px', fontWeight: 800, color: '#3730a3' }}>{orders.length + missing.length}</p>
                <p style={{ margin: 0, fontSize: '13px', color: '#4f46e5', fontWeight: 500 }}>Total Low Stock Items</p>
              </div>
            </div>
            {ranAt && (
              <div style={{ ...styles.summaryCard, borderColor: '#e2e8f0', background: '#f8fafc' }}>
                <Clock size={22} color="#64748b" />
                <div>
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#334155' }}>Last Run</p>
                  <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>{ranAt.toLocaleTimeString()}</p>
                </div>
              </div>
            )}
          </div>

          {/* Drafted Orders Section */}
          <div style={styles.section}>
            <div style={styles.sectionHeader}>
              <CheckCircle size={20} color="#10b981" />
              <h2 style={{ margin: 0, fontSize: '17px', color: '#065f46', fontWeight: 700 }}>
                Drafted Purchase Orders ({orders.length})
              </h2>
            </div>
            {orders.length === 0 ? (
              <div style={styles.emptySection}>
                <p style={{ margin: 0, color: '#64748b' }}>No purchase orders were drafted in this run.</p>
              </div>
            ) : (
              <div style={styles.cardList}>
                {orders.map((o, i) => <OrderCard key={i} order={o} index={i} />)}
              </div>
            )}
          </div>

          {/* Missing Supplier Section */}
          {missing.length > 0 && (
            <div style={styles.section}>
              <div style={styles.sectionHeader}>
                <AlertTriangle size={20} color="#f59e0b" />
                <h2 style={{ margin: 0, fontSize: '17px', color: '#92400e', fontWeight: 700 }}>
                  Needs Attention — Missing Supplier Info ({missing.length})
                </h2>
              </div>
              <p style={{ margin: '0 0 12px', color: '#78716c', fontSize: '13px' }}>
                These products are low on stock but have no supplier or contact email assigned. Please update them in the Suppliers section.
              </p>
              <div style={styles.missingList}>
                {missing.map((m, i) => <MissingCard key={i} name={m} index={i} />)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = {
  page: { padding: '24px', maxWidth: '1050px', margin: '0 auto', fontFamily: '"Inter", sans-serif' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' },
  title: { fontSize: '22px', fontWeight: 800, color: '#1e293b', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: '10px' },
  subtitle: { color: '#64748b', margin: 0, fontSize: '14px' },
  runBtn: { display: 'flex', alignItems: 'center', gap: '8px', color: 'white', border: 'none', padding: '11px 24px', borderRadius: '10px', fontSize: '15px', fontWeight: 700, transition: 'all 0.2s' },
  loadingBox: { textAlign: 'center', padding: '60px 20px', background: 'white', borderRadius: '16px', border: '1px dashed #c7d2fe', boxShadow: '0 4px 20px rgba(99,102,241,0.08)' },
  steps: { display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '20px', display: 'inline-flex', textAlign: 'left' },
  stepItem: { display: 'flex', alignItems: 'center', gap: '8px', color: '#6366f1', fontSize: '13px', fontWeight: 500 },
  emptyBox: { textAlign: 'center', padding: '70px 20px', background: '#f8fafc', borderRadius: '16px', border: '1px dashed #e2e8f0' },
  summaryBar: { display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap' },
  summaryCard: { display: 'flex', alignItems: 'center', gap: '14px', padding: '16px 20px', borderRadius: '12px', border: '1.5px solid', flex: 1, minWidth: '160px' },
  section: { background: 'white', borderRadius: '14px', padding: '20px 24px', marginBottom: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' },
  sectionHeader: { display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' },
  cardList: { display: 'flex', flexDirection: 'column', gap: '10px' },
  orderCard: { display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', background: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0' },
  orderIndex: { width: '28px', height: '28px', borderRadius: '50%', background: '#eef2ff', color: '#6366f1', fontWeight: 800, fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  orderBody: { flex: 1 },
  orderProduct: { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' },
  orderMeta: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
  orderBadge: { display: 'flex', alignItems: 'center', gap: '4px', background: '#eef2ff', color: '#4f46e5', padding: '3px 9px', borderRadius: '20px', fontSize: '12px', fontWeight: 600 },
  orderSupplier: { color: '#475569', fontSize: '13px', fontWeight: 500 },
  orderEmail: { display: 'flex', alignItems: 'center', gap: '4px', color: '#64748b', fontSize: '12px' },
  orderStatus: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', marginLeft: '8px' },
  missingList: { display: 'flex', flexDirection: 'column', gap: '8px' },
  missingCard: { display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', background: '#fffbeb', borderRadius: '10px', border: '1px solid #fde68a' },
  missingTag: { marginLeft: 'auto', background: '#fef3c7', color: '#d97706', padding: '3px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 600 },
  emptySection: { padding: '20px', background: '#f8fafc', borderRadius: '10px', textAlign: 'center' },
};

export default AdminAIAgent;
