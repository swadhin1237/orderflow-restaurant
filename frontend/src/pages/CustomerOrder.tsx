import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { menuApi, ordersApi, MenuItem, Order } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './CustomerOrder.css';

interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

const CustomerOrder: React.FC = () => {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [tableNumber, setTableNumber] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);

  const { data: menuItems, isLoading: menuLoading } = useQuery({
    queryKey: ['menu'],
    queryFn: async () => {
      const response = await menuApi.getItems();
      return response.data as MenuItem[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await menuApi.getCategories();
      return response.data as string[];
    },
  });

  const { data: myOrders, refetch: refetchOrders } = useQuery({
    queryKey: ['myOrders'],
    queryFn: async () => {
      const response = await ordersApi.getMyOrders();
      return response.data as Order[];
    },
  });

  const createOrderMutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: () => {
      setCart([]);
      setTableNumber('');
      setShowCart(false);
      setOrderSuccess(true);
      queryClient.invalidateQueries({ queryKey: ['myOrders'] });
      setTimeout(() => setOrderSuccess(false), 3000);
    },
  });

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItem: item, quantity: 1 }];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItem.id === itemId
            ? { ...c, quantity: Math.max(0, c.quantity + delta) }
            : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const cartTotal = cart.reduce(
    (sum, item) => sum + Number(item.menuItem.price) * item.quantity,
    0
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleOrder = () => {
    if (!tableNumber.trim()) {
      alert('Please enter your table number');
      return;
    }
    createOrderMutation.mutate({
      table_number: tableNumber,
      items: cart.map((c) => ({
        menu_item_id: c.menuItem.id,
        quantity: c.quantity,
      })),
    });
  };

  const filteredItems = selectedCategory
    ? menuItems?.filter((item) => item.category === selectedCategory)
    : menuItems;

  const activeOrders = myOrders?.filter((order) =>
    order.items.some((item) => item.status === 'pending')
  );

  return (
    <div className="customer-page">
      {/* Header */}
      <header className="customer-header">
        <div className="header-left">
          <h1>🍽️ OrderFlow</h1>
        </div>
        <div className="header-right">
          <span className="user-name">{user?.name}</span>
          <button className="cart-btn" onClick={() => setShowCart(true)}>
            🛒
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {/* Success notification */}
      {orderSuccess && (
        <div className="success-toast">
          ✅ Order placed successfully!
        </div>
      )}

      {/* Main content */}
      <main className="customer-main">
        {/* Active Orders */}
        {activeOrders && activeOrders.length > 0 && (
          <section className="active-orders">
            <h2>📋 Your Active Orders</h2>
            <div className="orders-grid">
              {activeOrders.map((order) => (
                <div key={order.id} className="order-card">
                  <div className="order-header">
                    <span>Table {order.table_number}</span>
                    <span className="order-time">
                      {new Date(order.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                  <ul className="order-items">
                    {order.items.map((item) => (
                      <li
                        key={item.id}
                        className={`order-item ${item.status}`}
                      >
                        <span>{item.menu_item.name} × {item.quantity}</span>
                        <span className={`status-badge ${item.status}`}>
                          {item.status === 'pending' ? '⏳ Preparing' : '✅ Ready'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Categories */}
        <section className="categories">
          <button
            className={`category-btn ${!selectedCategory ? 'active' : ''}`}
            onClick={() => setSelectedCategory(null)}
          >
            All
          </button>
          {categories?.map((cat) => (
            <button
              key={cat}
              className={`category-btn ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </section>

        {/* Menu Grid */}
        <section className="menu-section">
          <h2>Menu</h2>
          {menuLoading ? (
            <div className="loading">Loading menu...</div>
          ) : (
            <div className="menu-grid">
              {filteredItems?.map((item) => (
                <div key={item.id} className="menu-card">
                  {item.image_url && (
                    <div
                      className="menu-image"
                      style={{ backgroundImage: `url(${item.image_url})` }}
                    />
                  )}
                  <div className="menu-content">
                    <h3>{item.name}</h3>
                    {item.description && (
                      <p className="menu-desc">{item.description}</p>
                    )}
                    <div className="menu-footer">
                      <span className="price">${Number(item.price).toFixed(2)}</span>
                      <button
                        className="add-btn"
                        onClick={() => addToCart(item)}
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Cart Sidebar */}
      <div className={`cart-overlay ${showCart ? 'open' : ''}`} onClick={() => setShowCart(false)} />
      <aside className={`cart-sidebar ${showCart ? 'open' : ''}`}>
        <div className="cart-header">
          <h2>Your Cart</h2>
          <button className="close-btn" onClick={() => setShowCart(false)}>×</button>
        </div>

        {cart.length === 0 ? (
          <div className="cart-empty">
            <span>🛒</span>
            <p>Your cart is empty</p>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {cart.map((item) => (
                <div key={item.menuItem.id} className="cart-item">
                  <div className="cart-item-info">
                    <h4>{item.menuItem.name}</h4>
                    <p>${(Number(item.menuItem.price) * item.quantity).toFixed(2)}</p>
                  </div>
                  <div className="quantity-control">
                    <button onClick={() => updateQuantity(item.menuItem.id, -1)}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.menuItem.id, 1)}>+</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="cart-footer">
              <div className="table-input">
                <label>Table Number</label>
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="e.g., 12"
                />
              </div>
              <div className="cart-total">
                <span>Total</span>
                <span>${cartTotal.toFixed(2)}</span>
              </div>
              <button
                className="order-btn"
                onClick={handleOrder}
                disabled={createOrderMutation.isPending}
              >
                {createOrderMutation.isPending ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
};

export default CustomerOrder;

