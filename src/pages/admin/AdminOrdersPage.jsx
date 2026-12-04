import { useEffect, useState } from 'react';
import { adminApi } from '../../services/api';
import { formatCurrency } from '../../utils/currency';
import { EmptyState, ErrorMessage, Loading, PageTitle, StatusBadge, SuccessMessage } from '../../components/common/Feedback';

export default function AdminOrdersPage(){
  const [orders,setOrders]=useState([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
  async function load(){setLoading(true);setError('');try{setOrders(await adminApi.orders());}catch(e){setError(e.message);}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  async function change(order,status){const note=window.prompt('Optional status note:')||'';setBusy(true);setError('');setSuccess('');try{await adminApi.updateOrder(order.id,status,note);setSuccess(`${order.orderNumber} updated to ${status}.`);await load();}catch(e){setError(e.message);}finally{setBusy(false);}}
  return <div><PageTitle eyebrow="FULFILMENT" title="Order management" description="View backend orders and apply valid marketplace status transitions." action={<button className="button button-secondary" onClick={load}>↻ Refresh</button>}/><ErrorMessage>{error}</ErrorMessage><SuccessMessage>{success}</SuccessMessage>{loading?<Loading/>:orders.length===0?<EmptyState title="No orders found"/>:<section className="panel"><div className="responsive-table"><table><thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Payment</th><th>Status</th><th>Total</th><th>Change status</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><strong>{o.orderNumber}</strong><small>{new Date(o.createdAt).toLocaleString()}</small></td><td>{o.recipientName}<small>{o.recipientPhone}</small></td><td>{o.addressLine1}<small>{o.city}, {o.region}</small></td><td>{o.paymentMethod}</td><td><StatusBadge value={o.status}/></td><td>{formatCurrency(o.totalXaf)}</td><td><select disabled={busy} value="" onChange={e=>change(o,e.target.value)}><option value="" disabled>Select status</option>{['PENDING_PAYMENT','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','RETURN_REQUESTED','REFUNDED'].map(s=><option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div></section>}</div>;
}
