import { useEffect, useState } from 'react';
import { notificationsApi } from '../../services/api';
import { EmptyState, ErrorMessage, Loading, PageTitle, SuccessMessage } from '../../components/common/Feedback';

export default function NotificationsPage(){
  const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[success,setSuccess]=useState('');
  async function load(){setLoading(true);setError('');try{const response=await notificationsApi.list();setItems(Array.isArray(response)?response:[]);}catch(e){setError(e.message);}finally{setLoading(false);}}
  useEffect(()=>{load();},[]);
  async function markOne(id){setError('');try{const updated=await notificationsApi.markRead(id);setItems(current=>current.map(n=>n.id===id?updated:{...n,read:true}));}catch(e){setError(e.message);}}
  async function markAll(){setError('');try{await notificationsApi.markAllRead();setItems(current=>current.map(n=>({...n,read:true})));setSuccess('All notifications marked as read.');}catch(e){setError(e.message);}}
  return <main className="page-shell"><PageTitle eyebrow="ACCOUNT UPDATES" title="Notifications" description="Order updates, account activity and marketplace alerts." action={<button className="button button-secondary" onClick={markAll}>Mark all read</button>}/><ErrorMessage>{error}</ErrorMessage><SuccessMessage>{success}</SuccessMessage>{loading?<Loading/>:items.length===0?<EmptyState title="You're all caught up" description="Your notifications will appear here."/>:<div className="notification-list">{items.map(n=><article key={n.id} className={`notification-card ${n.read?'read':''}`}><div className="notification-card-icon">{n.type?.toLowerCase().includes('order')?'📦':n.type?.toLowerCase().includes('seller')?'🏪':'🔔'}</div><div className="notification-card-content"><div className="inline-between"><strong>{n.title}</strong>{!n.read&&<span className="unread-dot"/>}</div><p>{n.message}</p><small>{new Date(n.createdAt).toLocaleString()}</small></div>{!n.read&&<button className="text-button" onClick={()=>markOne(n.id)}>Mark read</button>}</article>)}</div>}</main>;
}
