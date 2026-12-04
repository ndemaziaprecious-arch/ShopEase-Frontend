import { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import { ErrorMessage, Loading, PageTitle } from '../../components/common/Feedback';

export default function Dashboard(){
  const [summary,setSummary]=useState(null),[orders,setOrders]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);
  async function load(){setLoading(true);setError('');try{const [s,o]=await Promise.all([adminApi.dashboard(),adminApi.orders()]);setSummary(s);setOrders(Array.isArray(o)?o:[]);}catch(e){setError(e.message);}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  if(loading)return <Loading label="Loading admin dashboard…"/>;
  return <div className="admin-dashboard-page"><PageTitle eyebrow="OVERVIEW" title="Admin dashboard" description="Live marketplace figures retrieved from your ShopEase backend." action={<button className="button button-secondary" onClick={load}>↻ Refresh</button>}/><ErrorMessage>{error}</ErrorMessage><div className="metric-grid">{summary&&Object.entries(summary).map(([key,value])=><article className="metric-card" key={key}><span>{key.replace(/([A-Z])/g,' $1')}</span><strong>{/Xaf/i.test(key)?formatCurrency(value):String(value)}</strong></article>)}</div><section className="panel"><h2>Recent orders</h2><div className="responsive-table"><table><thead><tr><th>Order</th><th>Status</th><th>Payment</th><th>Created</th><th>Total</th></tr></thead><tbody>{orders.slice(0,8).map(o=><tr key={o.id}><td>{o.orderNumber}</td><td>{o.status}</td><td>{o.paymentMethod}</td><td>{new Date(o.createdAt).toLocaleDateString()}</td><td>{formatCurrency(o.totalXaf)}</td></tr>)}</tbody></table></div></section></div>;
}
