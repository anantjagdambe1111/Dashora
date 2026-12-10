import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Box, LogOut, Package, Pencil, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const orderStatuses = ['Pending', 'Confirmed', 'Packed', 'Out for delivery', 'Delivered', 'Cancelled'];

async function adminRequest(path, { method = 'GET', body } = {}) {
  const options = { method, credentials: 'same-origin' };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('The commerce service returned an unexpected response.');
  }
  if (!response.ok) throw new Error(result.error || 'The request could not be completed.');
  return result;
}

function ProductFields({ product }) {
  return (
    <>
      <label className="admin-field">Product name<input name="name" required minLength="2" maxLength="100" defaultValue={product?.name || ''} /></label>
      <label className="admin-field">Description<input name="detail" required minLength="2" maxLength="180" defaultValue={product?.detail || ''} /></label>
      <label className="admin-field">Category<input name="category" required minLength="2" maxLength="70" defaultValue={product?.category || ''} /></label>
      <div className="admin-form-row">
        <label className="admin-field">Price (₹)<input name="price" type="number" min="1" max="1000000" step="1" required defaultValue={product?.price || ''} /></label>
        <label className="admin-field">Original price (₹)<input name="originalPrice" type="number" min="1" max="1000000" step="1" defaultValue={product?.originalPrice || ''} /></label>
      </div>
      <label className="admin-field">Image URL<input name="image" type="url" required defaultValue={product?.image || ''} placeholder="https://…" /></label>
      <div className="admin-form-row">
        <label className="admin-field">Emoji<input name="emoji" maxLength="12" defaultValue={product?.emoji || ''} /></label>
        <label className="admin-field">Tag<input name="tag" maxLength="40" defaultValue={product?.tag || ''} /></label>
      </div>
    </>
  );
}

export default function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [tab, setTab] = useState('catalogue');
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [orders, setOrders] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const loadData = useCallback(async () => {
    const [productResult, inventoryResult, orderResult] = await Promise.all([
      adminRequest('/api/products'),
      adminRequest('/api/inventory'),
      adminRequest('/api/orders'),
    ]);
    setProducts(productResult.products);
    setInventory(inventoryResult.inventory);
    setOrders(orderResult.orders);
  }, []);

  useEffect(() => {
    let active = true;
    adminRequest('/api/admin/session')
      .then((result) => {
        if (active && result.authenticated) {
          setAuthenticated(true);
          setEmail(result.email);
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setSessionLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    loadData().catch((requestError) => {
      if (active) setError(requestError.message);
    });
    return () => { active = false; };
  }, [authenticated, loadData]);

  async function signIn(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    setBusy('signin');
    try {
      const result = await adminRequest('/api/admin/session', {
        method: 'POST',
        body: { email: String(form.get('email')), password: String(form.get('password')) },
      });
      setEmail(result.email);
      setAuthenticated(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy('');
    }
  }

  async function signOut() {
    setError('');
    try {
      await adminRequest('/api/admin/session', { method: 'DELETE' });
      setAuthenticated(false);
      setProducts([]);
      setInventory([]);
      setOrders([]);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveProduct(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const originalPrice = String(form.get('originalPrice')).trim();
    const product = {
      name: String(form.get('name')),
      detail: String(form.get('detail')),
      category: String(form.get('category')),
      price: Number(form.get('price')),
      originalPrice: originalPrice ? Number(originalPrice) : null,
      image: String(form.get('image')),
      emoji: String(form.get('emoji')),
      tag: String(form.get('tag')),
    };
    setError('');
    setNotice('');
    setBusy('product');
    try {
      await adminRequest(editingProduct ? `/api/products/${editingProduct.id}` : '/api/products', {
        method: editingProduct ? 'PATCH' : 'POST',
        body: product,
      });
      await loadData();
      setEditingProduct(null);
      setNotice(editingProduct ? 'Product changes saved.' : 'Product added to the catalogue.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy('');
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Remove ${product.name} from the catalogue?`)) return;
    setError('');
    setNotice('');
    setBusy(`delete-${product.id}`);
    try {
      await adminRequest(`/api/products/${product.id}`, { method: 'DELETE' });
      await loadData();
      setNotice(`${product.name} removed.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy('');
    }
  }

  async function saveStock(event, productId) {
    event.preventDefault();
    const quantity = Number(new FormData(event.currentTarget).get('quantity'));
    setError('');
    setNotice('');
    setBusy(`stock-${productId}`);
    try {
      await adminRequest(`/api/inventory/${productId}`, { method: 'PATCH', body: { quantity } });
      await loadData();
      setNotice('Inventory quantity updated.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy('');
    }
  }

  async function updateOrderStatus(orderId, status) {
    setError('');
    setNotice('');
    setBusy(`order-${orderId}`);
    try {
      await adminRequest(`/api/orders/${orderId}`, { method: 'PATCH', body: { status } });
      await loadData();
      setNotice(`Order ${orderId} updated.`);
    } catch (requestError) {
      setError(requestError.message);
      await loadData().catch((loadError) => setError(loadError.message));
    } finally {
      setBusy('');
    }
  }

  if (sessionLoading) return <main className="admin-loading" role="status">Checking admin session…</main>;

  if (!authenticated) {
    return (
      <main className="admin-login-page">
        <Link className="admin-back-link" to="/"><ArrowLeft size={16} /> Back to Dashora</Link>
        <form className="admin-login-card" onSubmit={signIn}>
          <span className="eyebrow">DASHORA OPERATIONS</span>
          <h1>Admin <em>sign in.</em></h1>
          <p>Use the admin credentials configured on the local server.</p>
          {error && <p className="admin-error" role="alert">{error}</p>}
          <label className="admin-field">Admin email<input name="email" type="email" autoComplete="username" required /></label>
          <label className="admin-field">Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button className="button button-lime admin-submit" type="submit" disabled={busy === 'signin'}>{busy === 'signin' ? 'Signing in…' : 'Sign in'}</button>
          <small>Credentials are checked by the server and are not stored in the browser.</small>
        </form>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link to="/" className="admin-brand"><img src="/dashora-mark.svg" alt="" /><span>DASHORA<small>OPERATIONS</small></span></Link>
        <div className="admin-user"><span>{email}</span><button type="button" onClick={signOut}><LogOut size={15} /> Sign out</button></div>
      </header>
      <div className="admin-content">
        <div className="admin-heading"><div><span className="eyebrow">STORE OPERATIONS</span><h1>Good morning, <em>admin.</em></h1><p>Manage your catalogue, stock, and incoming orders.</p></div><Link to="/" className="admin-store-link">View storefront <ArrowLeft size={14} /></Link></div>
        <nav className="admin-tabs" aria-label="Admin sections">
          <button className={tab === 'catalogue' ? 'selected' : ''} onClick={() => setTab('catalogue')}><Package size={16} /> Catalogue <span>{products.length}</span></button>
          <button className={tab === 'inventory' ? 'selected' : ''} onClick={() => setTab('inventory')}><Box size={16} /> Inventory <span>{inventory.length}</span></button>
          <button className={tab === 'orders' ? 'selected' : ''} onClick={() => setTab('orders')}><ShoppingBag size={16} /> Orders <span>{orders.length}</span></button>
        </nav>
        {error && <p className="admin-error" role="alert">{error}</p>}
        {notice && <p className="admin-notice" role="status">{notice}</p>}

        {tab === 'catalogue' && <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Product catalogue</h2><p>Create and maintain the products visible in the storefront.</p></div><button className="admin-action-button" type="button" onClick={() => setEditingProduct({})}><Plus size={15} /> Add product</button></div>
          {editingProduct !== null && <form className="admin-product-form" key={editingProduct.id || 'new-product'} onSubmit={saveProduct}>
            <h3>{editingProduct.id ? 'Edit product' : 'New product'}</h3>
            <ProductFields product={editingProduct} />
            <div className="admin-form-actions"><button className="button button-lime" type="submit" disabled={busy === 'product'}>{busy === 'product' ? 'Saving…' : 'Save product'}</button><button className="admin-cancel-button" type="button" onClick={() => setEditingProduct(null)}>Cancel</button></div>
          </form>}
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead><tbody>
            {products.map((product) => <tr key={product.id}><td><div className="admin-product-name"><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.id}</small></span></div></td><td>{product.category}</td><td>₹{product.price}</td><td>{product.stock}</td><td><div className="admin-row-actions"><button type="button" aria-label={`Edit ${product.name}`} onClick={() => setEditingProduct(product)}><Pencil size={15} /></button><button type="button" aria-label={`Delete ${product.name}`} disabled={busy === `delete-${product.id}`} onClick={() => deleteProduct(product)}><Trash2 size={15} /></button></div></td></tr>)}
            {!products.length && <tr><td colSpan="5">No products in the catalogue yet.</td></tr>}
          </tbody></table></div>
        </section>}

        {tab === 'inventory' && <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Inventory levels</h2><p>Set the available quantity for each catalogue item.</p></div></div>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Current stock</th><th>Last updated</th><th>Update quantity</th></tr></thead><tbody>
            {inventory.map((item) => <tr key={item.productId}><td><strong>{item.productName}</strong></td><td><span className={`stock-badge ${item.quantity === 0 ? 'stock-empty' : item.quantity < 6 ? 'stock-low' : ''}`}>{item.quantity} units</span></td><td>{item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '—'}</td><td><form className="admin-stock-form" onSubmit={(event) => saveStock(event, item.productId)}><input name="quantity" type="number" min="0" max="1000000" step="1" required defaultValue={item.quantity} aria-label={`New stock quantity for ${item.productName}`} /><button type="submit" disabled={busy === `stock-${item.productId}`}>{busy === `stock-${item.productId}` ? 'Saving…' : 'Save'}</button></form></td></tr>)}
            {!inventory.length && <tr><td colSpan="4">No inventory records to show.</td></tr>}
          </tbody></table></div>
        </section>}

        {tab === 'orders' && <section className="admin-panel">
          <div className="admin-panel-heading"><div><h2>Order management</h2><p>Review demo orders and update their fulfilment status.</p></div></div>
          <div className="admin-table-wrap"><table className="admin-table admin-orders-table"><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Placed</th><th>Status</th></tr></thead><tbody>
            {orders.map((order) => <tr key={order.id}><td><strong>{order.id}</strong></td><td>{order.name}<small className="admin-customer-detail">{order.phone}<br />{order.address}</small></td><td>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</td><td>₹{order.total}</td><td>{new Date(order.createdAt).toLocaleString()}</td><td><select className={`order-status status-${order.status.toLowerCase().replaceAll(' ', '-')}`} value={order.status} disabled={busy === `order-${order.id}` || order.status === 'Delivered' || order.status === 'Cancelled'} onChange={(event) => updateOrderStatus(order.id, event.target.value)} aria-label={`Status for order ${order.id}`}>{orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select></td></tr>)}
            {!orders.length && <tr><td colSpan="6">There are no demo orders yet.</td></tr>}
          </tbody></table></div>
        </section>}
      </div>
    </main>
  );
}
