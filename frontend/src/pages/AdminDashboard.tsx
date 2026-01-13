import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi, menuApi, MenuItem, Order, MenuItemCreate, MenuItemUpdate } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './AdminDashboard.css';

type TabType = 'orders' | 'menu';

const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('orders');
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Orders Query
  const { data: orders, isLoading: ordersLoading } = useQuery({
    queryKey: ['adminOrders'],
    queryFn: async () => {
      const response = await adminApi.getOrders(true);
      return response.data as Order[];
    },
    refetchInterval: 5000, // Poll every 5 seconds
  });

  // Menu Query
  const { data: menuItems, isLoading: menuLoading } = useQuery({
    queryKey: ['adminMenu'],
    queryFn: async () => {
      const response = await menuApi.getItems(false);
      return response.data as MenuItem[];
    },
  });

  // Stats Query
  const { data: stats } = useQuery({
    queryKey: ['adminStats'],
    queryFn: async () => {
      const response = await adminApi.getStats();
      return response.data;
    },
    refetchInterval: 10000,
  });

  // Update item status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, itemId, status }: { orderId: string; itemId: string; status: string }) =>
      adminApi.updateItemStatus(orderId, itemId, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminOrders'] });
      queryClient.invalidateQueries({ queryKey: ['adminStats'] });
    },
  });

  // Menu mutations
  const createMenuMutation = useMutation({
    mutationFn: menuApi.createItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenu'] });
      setShowMenuModal(false);
    },
  });

  const updateMenuMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: MenuItemUpdate }) =>
      menuApi.updateItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenu'] });
      setShowMenuModal(false);
      setEditingItem(null);
    },
  });

  const deleteMenuMutation = useMutation({
    mutationFn: menuApi.deleteItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminMenu'] });
    },
  });

  const handleMarkComplete = (orderId: string, itemId: string) => {
    updateStatusMutation.mutate({ orderId, itemId, status: 'completed' });
  };

  const handleToggleAvailability = (item: MenuItem) => {
    updateMenuMutation.mutate({
      id: item.id,
      data: { is_available: !item.is_available },
    });
  };

  return (
    <div className="admin-page">
      {/* Header */}
      <header className="admin-header">
        <div className="header-left">
          <h1>🍽️ OrderFlow</h1>
          <span className="admin-badge">Admin</span>
        </div>
        <div className="header-right">
          <span className="user-name">{user?.name}</span>
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="stats-bar">
        <div className="stat-card">
          <span className="stat-icon">📦</span>
          <div className="stat-info">
            <span className="stat-value">{stats?.total_orders || 0}</span>
            <span className="stat-label">Total Orders</span>
          </div>
        </div>
        <div className="stat-card pending">
          <span className="stat-icon">⏳</span>
          <div className="stat-info">
            <span className="stat-value">{stats?.pending_items || 0}</span>
            <span className="stat-label">Pending Items</span>
          </div>
        </div>
        <div className="stat-card completed">
          <span className="stat-icon">✅</span>
          <div className="stat-info">
            <span className="stat-value">{stats?.completed_items || 0}</span>
            <span className="stat-label">Completed</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <nav className="admin-tabs">
        <button
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          📋 Active Orders
        </button>
        <button
          className={`tab-btn ${activeTab === 'menu' ? 'active' : ''}`}
          onClick={() => setActiveTab('menu')}
        >
          🍔 Menu Management
        </button>
      </nav>

      {/* Main Content */}
      <main className="admin-main">
        {activeTab === 'orders' && (
          <div className="orders-section">
            {ordersLoading ? (
              <div className="loading">Loading orders...</div>
            ) : orders && orders.length > 0 ? (
              <div className="orders-grid">
                {orders.map((order) => (
                  <div key={order.id} className="admin-order-card">
                    <div className="order-card-header">
                      <div>
                        <span className="table-num">Table {order.table_number}</span>
                        <span className="order-time">
                          {new Date(order.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <span className="order-id">#{order.id.slice(0, 8)}</span>
                    </div>
                    <ul className="order-items-list">
                      {order.items.map((item) => (
                        <li key={item.id} className={`admin-order-item ${item.status}`}>
                          <div className="item-info">
                            <span className="item-name">{item.menu_item.name}</span>
                            <span className="item-qty">× {item.quantity}</span>
                          </div>
                          {item.status === 'pending' ? (
                            <button
                              className="complete-btn"
                              onClick={() => handleMarkComplete(order.id, item.id)}
                              disabled={updateStatusMutation.isPending}
                            >
                              Mark Ready
                            </button>
                          ) : (
                            <span className="completed-badge">✅ Ready</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span>🎉</span>
                <h3>No active orders</h3>
                <p>All orders have been completed!</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="menu-section">
            <div className="menu-header">
              <h2>Menu Items</h2>
              <button
                className="add-menu-btn"
                onClick={() => {
                  setEditingItem(null);
                  setShowMenuModal(true);
                }}
              >
                + Add Item
              </button>
            </div>

            {menuLoading ? (
              <div className="loading">Loading menu...</div>
            ) : (
              <div className="menu-table-wrapper">
                <table className="menu-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {menuItems?.map((item) => (
                      <tr key={item.id} className={!item.is_available ? 'unavailable' : ''}>
                        <td>
                          <div className="menu-item-cell">
                            {item.image_url && (
                              <img src={item.image_url} alt={item.name} className="menu-thumb" />
                            )}
                            <div>
                              <strong>{item.name}</strong>
                              {item.description && (
                                <p className="item-desc">{item.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="category-tag">{item.category}</span>
                        </td>
                        <td className="price-cell">${Number(item.price).toFixed(2)}</td>
                        <td>
                          <button
                            className={`status-toggle ${item.is_available ? 'available' : 'unavailable'}`}
                            onClick={() => handleToggleAvailability(item)}
                          >
                            {item.is_available ? 'Available' : 'Unavailable'}
                          </button>
                        </td>
                        <td>
                          <div className="action-btns">
                            <button
                              className="edit-btn"
                              onClick={() => {
                                setEditingItem(item);
                                setShowMenuModal(true);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              className="delete-btn"
                              onClick={() => {
                                if (confirm('Delete this item?')) {
                                  deleteMenuMutation.mutate(item.id);
                                }
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Menu Item Modal */}
      {showMenuModal && (
        <MenuItemModal
          item={editingItem}
          onClose={() => {
            setShowMenuModal(false);
            setEditingItem(null);
          }}
          onSave={(data) => {
            if (editingItem) {
              updateMenuMutation.mutate({ id: editingItem.id, data });
            } else {
              createMenuMutation.mutate(data as MenuItemCreate);
            }
          }}
          isLoading={createMenuMutation.isPending || updateMenuMutation.isPending}
        />
      )}
    </div>
  );
};

// Menu Item Modal Component
interface MenuItemModalProps {
  item: MenuItem | null;
  onClose: () => void;
  onSave: (data: MenuItemCreate | MenuItemUpdate) => void;
  isLoading: boolean;
}

const MenuItemModal: React.FC<MenuItemModalProps> = ({ item, onClose, onSave, isLoading }) => {
  const [formData, setFormData] = useState({
    name: item?.name || '',
    description: item?.description || '',
    price: item?.price?.toString() || '',
    category: item?.category || '',
    image_url: item?.image_url || '',
    is_available: item?.is_available ?? true,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: formData.name,
      description: formData.description || undefined,
      price: parseFloat(formData.price),
      category: formData.category,
      image_url: formData.image_url || undefined,
      is_available: formData.is_available,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{item ? 'Edit Item' : 'Add New Item'}</h2>
          <button className="close-modal" onClick={onClose}>×</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Price *</label>
              <input
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Category *</label>
              <input
                type="text"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                required
                placeholder="e.g., Appetizers, Main Course"
              />
            </div>
          </div>
          <div className="form-group">
            <label>Image URL</label>
            <input
              type="url"
              value={formData.image_url}
              onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div className="form-group checkbox">
            <label>
              <input
                type="checkbox"
                checked={formData.is_available}
                onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
              />
              Available for ordering
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="save-btn" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminDashboard;

