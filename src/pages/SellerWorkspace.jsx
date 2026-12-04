import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { inventoryApi, productsApi, sellerAccountApi, sellerApi, subscriptionPaymentApi } from '../services/api';
import { formatCurrency, normalizeCameroonPhone } from '../utils/currency';
import { ErrorMessage, Loading, PageTitle, StatusBadge, SuccessMessage, EmptyState } from '../components/common/Feedback';

const emptyProduct = { name: '', categoryId: '', sku: '', description: '', priceXaf: '', compareAtPriceXaf: '' };
const tabs = [['overview','Overview'],['products','My products'],['inventory','Inventory'],['orders','Orders'],['subscription','Subscription']];

export default function SellerWorkspace() {
  const navigate = useNavigate();
  const [tab,setTab] = useState('overview');
  const [summary,setSummary] = useState(null), [products,setProducts] = useState([]), [inventory,setInventory] = useState([]), [orders,setOrders] = useState([]), [categories,setCategories] = useState([]), [plans,setPlans] = useState([]), [subscription,setSubscription] = useState(null), [subscriptionHistory,setSubscriptionHistory] = useState([]);
  const [form,setForm] = useState(emptyProduct), [editing,setEditing] = useState(null), [image,setImage] = useState(null), [phone,setPhone] = useState('');
  const [busy,setBusy] = useState(false), [loading,setLoading] = useState(true), [error,setError] = useState(''), [success,setSuccess] = useState('');
  const [filter,setFilter] = useState('ALL'), [selectedPlan,setSelectedPlan] = useState('');

  async function loadAll() {
    setLoading(true); setError('');
    const tasks = await Promise.allSettled([sellerApi.dashboard(), sellerApi.products({page:0,size:100}), inventoryApi.sellerList(), sellerApi.orders(), productsApi.categories(), sellerAccountApi.plans(), sellerAccountApi.subscription(), sellerAccountApi.subscriptionHistory()]);
    const [s,p,i,o,c,pl,sub,history] = tasks;
    if (s.status==='fulfilled') setSummary(s.value); else setError(s.reason.message);
    if (p.status==='fulfilled') setProducts(Array.isArray(p.value)?p.value:(p.value?.content||[]));
    if (i.status==='fulfilled') setInventory(Array.isArray(i.value)?i.value:[]);
    if (o.status==='fulfilled') setOrders(Array.isArray(o.value)?o.value:[]);
    if (c.status==='fulfilled') setCategories(Array.isArray(c.value)?c.value:[]);
    if (pl.status==='fulfilled') setPlans(Array.isArray(pl.value)?pl.value:[]);
    if (sub.status==='fulfilled') setSubscription(sub.value); else setSubscription(null);
    if (history.status==='fulfilled') setSubscriptionHistory(Array.isArray(history.value)?history.value:[]);
    setLoading(false);
  }
  useEffect(()=>{loadAll();},[]);

  const visibleProducts = useMemo(()=>filter==='ALL'?products:products.filter(p=>p.status===filter),[products,filter]);
  function startNew(){setEditing(null);setForm({...emptyProduct,categoryId:categories[0]?.id||''});setImage(null);setTab('products');}
  function startEdit(p){setEditing(p);setForm({name:p.name||'',categoryId:p.categoryId||'',sku:p.sku||'',description:p.description||'',priceXaf:p.priceXaf??'',compareAtPriceXaf:p.compareAtPriceXaf??''});setImage(null);window.scrollTo({top:0,behavior:'smooth'});}
  async function saveProduct(e){e.preventDefault();setBusy(true);setError('');setSuccess('');
    try {
      const payload={name:form.name.trim(),categoryId:form.categoryId,sku:form.sku.trim(),description:form.description.trim(),priceXaf:Number(form.priceXaf),compareAtPriceXaf:form.compareAtPriceXaf===''?null:Number(form.compareAtPriceXaf)};
      const saved=editing?await sellerApi.updateProduct(editing.id,payload):await sellerApi.createProduct(payload);
      if(image) await sellerApi.uploadProductImage(saved.id,image);
      setSuccess(editing?'Product updated.':'Product submitted for administrator review.');setEditing(null);setForm(emptyProduct);setImage(null);await loadAll();
    } catch(err){setError(err.message);} finally{setBusy(false);}
  }
  async function archive(id){if(!window.confirm('Archive this product?'))return;setBusy(true);setError('');try{await sellerApi.archiveProduct(id);setSuccess('Product archived.');await loadAll();}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function updateStock(item){const stockOnHand=Number(item.stockOnHand);const lowStockThreshold=Number(item.lowStockThreshold);const raw=window.prompt(`Set stock quantity for ${item.productName}`,String(stockOnHand));if(raw===null)return;const next=Number(raw);if(!Number.isInteger(next)||next<0){setError('Stock must be a whole number greater than or equal to zero.');return;}const thresholdRaw=window.prompt('Low-stock alert threshold',String(lowStockThreshold));if(thresholdRaw===null)return;const threshold=Number(thresholdRaw);if(!Number.isInteger(threshold)||threshold<0){setError('Threshold must be a whole number greater than or equal to zero.');return;}setBusy(true);setError('');try{await inventoryApi.sellerUpdate(item.productId,{stockOnHand:next,lowStockThreshold:threshold});setSuccess('Inventory updated.');await loadAll();}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function fulfill(orderId,status){setBusy(true);setError('');try{await sellerApi.updateFulfillment(orderId,status);setSuccess(`Order fulfilment changed to ${status}.`);await loadAll();}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function purchasePlan(e){e.preventDefault();if(!selectedPlan)return;setBusy(true);setError('');setSuccess('');try{const pending=await sellerAccountApi.selectPlan(selectedPlan);const payment=await subscriptionPaymentApi.create({subscriptionId:pending.id,paymentMethod:'MTN_MOMO',phoneNumber:normalizeCameroonPhone(phone)});setSuccess(`Payment ${payment.status}. Approve the MTN MoMo prompt on your phone. Reference: ${payment.transactionReference}`);if(payment.transactionReference){for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,3500));const status=await subscriptionPaymentApi.status(payment.transactionReference);if(['SUCCESSFUL','FAILED','CANCELLED'].includes(status.status)){if(status.status==='SUCCESSFUL'){setSuccess('Subscription payment confirmed. Your plan is active.');await loadAll();}else setError(status.failureReason||`Payment ${status.status.toLowerCase()}.`);break;}}}}catch(e){setError(e.message);}finally{setBusy(false);}}

  if(loading)return <main className="page-shell"><Loading label="Loading your seller workspace…"/></main>;
  return <main className="page-shell seller-workspace">
    <PageTitle eyebrow="SELLER CENTRE" title="Seller workspace" description="Manage your product catalogue, inventory, customer orders and subscription." action={<button className="button button-secondary" onClick={loadAll}>↻ Refresh</button>} />
    <ErrorMessage>{error}</ErrorMessage><SuccessMessage>{success}</SuccessMessage>
    <nav className="workspace-tabs">{tabs.map(([key,label])=><button key={key} className={tab===key?'active':''} onClick={()=>setTab(key)}>{label}</button>)}</nav>

    {tab==='overview'&&<>
      <div className="metric-grid">{summary&&Object.entries(summary).map(([key,value])=><article className="metric-card" key={key}><span>{key.replace(/([A-Z])/g,' $1')}</span><strong>{/sales/i.test(key)?formatCurrency(value):String(value??0)}</strong></article>)}</div>
      <div className="panel"><div className="inline-between"><div><h2>Quick actions</h2><p className="muted">Keep your store up to date.</p></div><button className="button button-primary" onClick={startNew}>＋ Add a product</button></div><div className="quick-links"><button onClick={()=>setTab('products')}>Manage products →</button><button onClick={()=>setTab('inventory')}>Update inventory →</button><button onClick={()=>setTab('orders')}>Process orders →</button><button onClick={()=>setTab('subscription')}>Manage subscription →</button></div></div>
      <div className="panel"><h2>Recent orders</h2>{orders.slice(0,5).map(o=><div className="list-row" key={o.id}><div><strong>{o.orderNumber}</strong><p className="muted">{o.items?.length||0} item(s) · {new Date(o.createdAt).toLocaleDateString()}</p></div><div className="inline-between"><StatusBadge value={o.status}/><strong>{formatCurrency(o.totalXaf)}</strong></div></div>)}{orders.length===0&&<EmptyState title="No seller orders yet"/>}</div>
    </>}

    {tab==='products'&&<>
      <section className="panel">
        <div className="inline-between"><div><h2>{editing?'Edit product':'Add a product'}</h2><p className="muted">New listings are submitted for administrator approval before publication.</p></div>{editing&&<button className="button button-secondary" onClick={()=>{setEditing(null);setForm(emptyProduct);setImage(null);}}>Cancel edit</button>}</div>
        <form className="form-grid" onSubmit={saveProduct}>
          <label className="field">Product name<input required maxLength="200" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
          <label className="field">Category<select required value={form.categoryId} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">Select category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="field">SKU<input required maxLength="100" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/></label>
          <label className="field">Price (XAF)<input type="number" min="1" step="1" required value={form.priceXaf} onChange={e=>setForm({...form,priceXaf:e.target.value})}/></label>
          <label className="field">Compare-at price (optional)<input type="number" min="1" step="1" value={form.compareAtPriceXaf} onChange={e=>setForm({...form,compareAtPriceXaf:e.target.value})}/></label>
          <label className="field">Product image (JPG, PNG or WebP, max 5MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setImage(e.target.files?.[0]||null)}/></label>
          <label className="field field-full">Description<textarea rows="4" maxLength="10000" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
          <button className="button button-primary field-full" disabled={busy}>{busy?'Saving…':editing?'Save changes':'Create product listing'}</button>
        </form>
      </section>
      <section className="panel"><div className="inline-between"><h2>Your listings</h2><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="ALL">All statuses</option>{['DRAFT','PENDING_REVIEW','ACTIVE','REJECTED','ARCHIVED'].map(x=><option key={x}>{x}</option>)}</select></div>
        <div className="responsive-table"><table><thead><tr><th>Product</th><th>SKU</th><th>Price</th><th>Status</th><th>Rejection reason</th><th>Actions</th></tr></thead><tbody>{visibleProducts.map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.categoryName}</small></td><td>{p.sku}</td><td>{formatCurrency(p.priceXaf)}</td><td><StatusBadge value={p.status}/></td><td>{p.rejectionReason||'—'}</td><td className="action-cell"><button className="text-button" onClick={()=>startEdit(p)}>Edit</button>{p.status!=='ARCHIVED'&&<button className="text-button danger-text" onClick={()=>archive(p.id)} disabled={busy}>Archive</button>}</td></tr>)}</tbody></table></div>{visibleProducts.length===0&&<EmptyState title="No products match this filter"/>}
      </section>
    </>}

    {tab==='inventory'&&<section className="panel"><div className="inline-between"><div><h2>Stock control</h2><p className="muted">Stock changes update the backend inventory record.</p></div><span className="muted">{inventory.length} products</span></div><div className="responsive-table"><table><thead><tr><th>Product</th><th>Stock on hand</th><th>Reserved</th><th>Available</th><th>Low-stock threshold</th><th>Health</th><th></th></tr></thead><tbody>{inventory.map(i=><tr key={i.productId}><td>{i.productName}</td><td>{i.stockOnHand}</td><td>{i.reservedQuantity}</td><td><strong>{i.availableQuantity}</strong></td><td>{i.lowStockThreshold}</td><td><StatusBadge value={i.lowStock?'LOW_STOCK':'OK'}/></td><td><button className="text-button" onClick={()=>updateStock(i)} disabled={busy}>Update</button></td></tr>)}</tbody></table></div>{inventory.length===0&&<EmptyState title="No inventory records" description="Product inventory appears here after listings are created."/>}</section>}

    {tab==='orders'&&<section className="panel"><h2>Customer orders</h2><div className="responsive-table"><table><thead><tr><th>Order</th><th>Created</th><th>Items</th><th>Order status</th><th>Total</th><th>Fulfilment</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><strong>{o.orderNumber}</strong></td><td>{new Date(o.createdAt).toLocaleDateString()}</td><td>{o.items?.map(i=>`${i.productName} × ${i.quantity}`).join(', ')}</td><td><StatusBadge value={o.status}/></td><td>{formatCurrency(o.totalXaf)}</td><td><select disabled={busy} value="" onChange={e=>fulfill(o.id,e.target.value)}><option value="" disabled>Update fulfilment</option><option value="PROCESSING">Processing</option><option value="READY_FOR_PICKUP">Ready for pickup</option></select></td></tr>)}</tbody></table></div>{orders.length===0&&<EmptyState title="No orders yet"/>}</section>}

    {tab==='subscription'&&<div className="two-column-layout"><section className="panel"><h2>Current subscription</h2>{subscription?<><div className="inline-between"><strong>{subscription.planName}</strong><StatusBadge value={subscription.status}/></div><p>Expires {subscription.expiresAt?new Date(subscription.expiresAt).toLocaleDateString():'—'}</p><p>Product limit: {subscription.productLimit??'Unlimited'}</p></>:<EmptyState title="No active subscription" description="Choose a plan on the right to activate your seller workspace."/>}<h3>Subscription history</h3>{subscriptionHistory.length===0?<p className="muted">No previous subscription records.</p>:<div className="subscription-history-list">{subscriptionHistory.map(item=><div className="list-row" key={item.id}><div><strong>{item.planName}</strong><p className="muted">{item.createdAt?new Date(item.createdAt).toLocaleDateString():'—'} · {item.expiresAt?`Expires ${new Date(item.expiresAt).toLocaleDateString()}`:'No expiry recorded'}</p></div><StatusBadge value={item.status}/></div>)}</div>}</section><section className="panel"><h2>Choose or renew a plan</h2><form onSubmit={purchasePlan}><div className="plan-list">{plans.map(p=><label className={`plan-card ${selectedPlan===p.id?'selected':''}`} key={p.id}><input type="radio" name="sellerPlan" value={p.id} checked={selectedPlan===p.id} onChange={()=>setSelectedPlan(p.id)}/><div><strong>{p.name}</strong><p>{p.description}</p><b>{formatCurrency(p.priceXaf)}</b><small>{p.productLimit??'Unlimited'} products · {p.durationDays} days</small></div></label>)}</div><label className="field">MTN MoMo number<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+2376XXXXXXXX" required/></label><button className="button button-primary full-width-button" disabled={busy||!selectedPlan}>{busy?'Processing…':'Select plan and pay'}</button></form></section></div>}
  </main>;
}
