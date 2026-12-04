import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import { EmptyState, ErrorMessage, Loading, PageTitle, StatusBadge } from '../../components/common/Feedback';

export default function MyOrdersPage(){
  const [orders,setOrders]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
  async function load(){setLoading(true);setError('');try{setOrders(await ordersApi.list());}catch(e){setError(e.message);}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  return <main className="page-shell"><PageTitle eyebrow="YOUR ACCOUNT" title="My orders" description="Review your purchases, monitor payments and follow deliveries." action={<button className="button button-secondary" onClick={load}>↻ Refresh</button>}/><ErrorMessage>{error}</ErrorMessage>{loading?<Loading/>:orders.length===0?<EmptyState title="You have no orders yet" description="Your purchases will appear here after checkout."/>:<div className="order-card-list">{orders.map(o=><article className="order-card" key={o.id}><div className="inline-between order-card-head"><div><span className="eyebrow">ORDER</span><h2>{o.orderNumber}</h2><small>{new Date(o.createdAt).toLocaleString()}</small></div><StatusBadge value={o.status}/></div><div className="order-card-items">{o.items?.map(i=><div key={i.id||i.productId}><span>{i.productName} × {i.quantity}</span><strong>{formatCurrency(i.lineTotalXaf)}</strong></div>)}</div><div className="inline-between order-card-foot"><span>{o.paymentMethod?.replaceAll('_',' ')}</span><strong>{formatCurrency(o.totalXaf)}</strong></div><Link className="button button-secondary" to={`/my-orders/${o.id}`}>View order details →</Link></article>)}</div>}</main>;
}
