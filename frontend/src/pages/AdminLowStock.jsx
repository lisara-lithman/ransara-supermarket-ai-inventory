import React, { useState, useEffect } from 'react';
import { AlertTriangle, Package, RefreshCw, Search, TrendingDown, XCircle } from 'lucide-react';
import api from '../api';

function AdminLowStock() {
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLowStock = async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory/low-stock', { skipGlobal403: true });
      setLowStockItems(res.data);
    } catch (err) {
      console.error('Failed to load low stock items:', err);
    }
    setLoading(false);
  };

  useEffect(() => { fetchLowStock(); }, []);

  const filtered = lowStockItems.filter(item => {
    const q = searchQuery.toLowerCase();
    return !searchQuery ||
      item.product_name?.toLowerCase().includes(q) ||
      item.sku?.toLowerCase().includes(q) ||
      item.category_name?.toLowerCase().includes(q);
  });

  const outOfStock = filtered.filter(i => i.current_quantity <= 0);
  const lowStock   = filtered.filter(i => i.current_quantity > 0);

  const getStatusColor = (item) => {
    if (item.current_quantity <= 0) return { bg: '#fef2f2', border: '#fca5a5', badge: '#dc2626', label: 'Out of Stock' };
    if (item.current_quantity <= item.low_stock_threshold * 0.5) return { bg: '#fff7ed', border: '#fdba74', badge: '#ea580c', label: 'Critical' };
    return { bg: '#fefce8', border: '#fde047', badge: '#ca8a04', label: 'Low Stock' };
  };

  const renderTable = (items, title, icon) => {
    if (items.length === 0) return null;
    return (
      <div style={{ marginBottom: '30px' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', marginBottom: '12px', color: 'var(--text-main)' }}>
          {icon} {title} <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-muted)' }}>({items.length})</span>
        </h3>
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '700px' }}>
            <thead style={{ backgroundColor: 'var(--bg-muted)', borderBottom: '2px solid var(--border-light)' }}>
              <tr>
                <th style={{ padding: '13px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Product</th>
                <th style={{ padding: '13px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Category</th>
                <th style={{ padding: '13px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Current Stock</th>
                <th style={{ padding: '13px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Threshold</th>
                <th style={{ padding: '13px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Shortage</th>
                <th style={{ padding: '13px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: '600' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const status = getStatusColor(item);
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border-light)', backgroundColor: status.bg }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {item.image_url
                          ? <img src={item.image_url} alt="" style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover', border: `1px solid ${status.border}` }} />
                          : <div style={{ width: '36px', height: '36px', borderRadius: '6px', backgroundColor: 'var(--bg-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Package size={16} color="var(--text-light)" /></div>
                        }
                        <div>
                          <div style={{ fontWeight: '600', fontSize: '14px', color: 'var(--text-main)' }}>{item.product_name}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{item.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: 'var(--text-muted)' }}>{item.category_name}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ fontWeight: '700', fontSize: '15px', color: item.current_quantity <= 0 ? '#dc2626' : '#ea580c' }}>
                        {item.current_quantity} <span style={{ fontSize: '12px', fontWeight: '400', color: 'var(--text-muted)' }}>{item.unit_of_measure}</span>
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: '13px', color: 'var(--text-muted)', fontWeight: '500' }}>
                      {item.low_stock_threshold} {item.unit_of_measure}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ fontWeight: '700', fontSize: '14px', color: '#dc2626' }}>
                        -{item.shortage} {item.unit_of_measure}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '4px 10px', backgroundColor: status.badge, color: 'white', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>
                        {status.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 className="text-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <AlertTriangle color="#ea580c" /> Low Stock Alerts
        </h2>
        <button onClick={fetchLowStock} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '9px 16px' }}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: '20px', maxWidth: '360px' }}>
        <Search size={15} color="var(--text-light)" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
        <input
          type="text"
          placeholder="Search product, SKU, category..."
          className="input-field"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          style={{ paddingLeft: '36px', margin: 0 }}
        />
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'flex', gap: '15px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: '150px', padding: '16px 20px', borderLeft: '4px solid #dc2626', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <XCircle size={22} color="#dc2626" />
          <div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Out of Stock</p>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#dc2626' }}>{outOfStock.length}</p>
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '150px', padding: '16px 20px', borderLeft: '4px solid #ea580c', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <TrendingDown size={22} color="#ea580c" />
          <div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Low Stock</p>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: '#ea580c' }}>{lowStock.length}</p>
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: '150px', padding: '16px 20px', borderLeft: '4px solid var(--color-warning)', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <AlertTriangle size={22} color="var(--color-warning)" />
          <div>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-muted)' }}>Total Alerts</p>
            <p style={{ margin: 0, fontSize: '24px', fontWeight: '700', color: 'var(--text-main)' }}>{lowStockItems.length}</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-light)' }}>
          <RefreshCw size={28} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
          <p>Checking stock levels...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '60px', color: 'var(--text-light)' }}>
          <AlertTriangle size={40} style={{ marginBottom: '12px', opacity: 0.3 }} />
          <p style={{ fontSize: '15px', fontWeight: '500' }}>No stock alerts — all products are well stocked!</p>
        </div>
      ) : (
        <>
          {renderTable(outOfStock, 'Out of Stock', <XCircle size={16} color="#dc2626" />)}
          {renderTable(lowStock, 'Running Low', <TrendingDown size={16} color="#ea580c" />)}
        </>
      )}

      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px' }}>
        💡 Tip: Set the threshold per product in <strong>Create / Edit Product</strong> form. Default is 10 units.
      </p>
    </div>
  );
}

export default AdminLowStock;
