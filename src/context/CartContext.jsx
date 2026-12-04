import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { cartApi, tokenStore } from '../services/api';
import { useProducts } from './ProductContext';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'shopease_cart';
function readSavedCart(){try{const value=JSON.parse(localStorage.getItem(CART_STORAGE_KEY)||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function mapServerCart(data){return (data?.items||[]).map(item=>({cartItemId:item.cartItemId,productId:item.productId,productName:item.productName,imageUrl:item.primaryImageUrl||'📦',unitPrice:Number(item.unitPriceXaf||0),quantity:Number(item.quantity||1),lineTotal:Number(item.lineTotalXaf||0)}));}

export function CartProvider({children}){
  const [cartItems,setCartItems]=useState(readSavedCart);
  const [cartError,setCartError]=useState('');
  const {products}=useProducts();
  const hasToken=()=>Boolean(tokenStore.get());
  function persist(items){setCartItems(items);try{localStorage.setItem(CART_STORAGE_KEY,JSON.stringify(items));}catch{}}
  async function syncServer(){
    if(!hasToken())return;
    try{
      const guestItems=readSavedCart();
      let cart=await cartApi.get();
      const serverItems=Array.isArray(cart?.items)?cart.items:[];
      // Merge a guest cart into a newly authenticated customer's empty server cart.
      if(serverItems.length===0 && guestItems.length){
        for(const item of guestItems){
          if(item.productId && Number(item.quantity)>0){
            try{await cartApi.add(item.productId,Math.min(99,Number(item.quantity)));}catch{/* Invalid or unavailable guest items are skipped; checkout revalidates stock. */}
          }
        }
        cart=await cartApi.get();
      }
      persist(mapServerCart(cart));
      setCartError('');
    }catch(e){setCartError(e.message);}
  }
  useEffect(()=>{syncServer();const handler=()=>{if(hasToken())syncServer();else persist([]);};window.addEventListener('shopease-auth-change',handler);return()=>window.removeEventListener('shopease-auth-change',handler);},[]);

  function findProduct(id){return products.find(p=>String(p.id)===String(id));}
  async function addToCart(product,selectedQuantity=1){
    if(!product)return {success:false,message:'Invalid product information.'};
    const productId=product.productId??product.id;const quantity=Number(selectedQuantity);
    if(!productId||!Number.isInteger(quantity)||quantity<1||quantity>99)return {success:false,message:'Choose a valid quantity between 1 and 99.'};
    try{
      if(hasToken()){const response=await cartApi.add(productId,quantity);persist(mapServerCart(response));}
      else{const p=findProduct(productId)||product;const current=readSavedCart();const index=current.findIndex(x=>String(x.productId)===String(productId));if(index>=0)current[index]={...current[index],quantity:Math.min(99,Number(current[index].quantity)+quantity)};else current.push({productId,productName:p.name||p.productName,imageUrl:p.imageUrl||'📦',unitPrice:Number(p.priceXaf??p.price??0),quantity});persist(current);}
      setCartError('');return {success:true};
    }catch(e){setCartError(e.message);return {success:false,message:e.message};}
  }
  async function removeFromCart(productId){
    const item=cartItems.find(x=>String(x.productId)===String(productId));
    try{if(hasToken()&&item?.cartItemId){const response=await cartApi.remove(item.cartItemId);persist(mapServerCart(response));}else persist(cartItems.filter(x=>String(x.productId)!==String(productId)));setCartError('');}
    catch(e){setCartError(e.message);}
  }
  async function updateQuantity(productId,quantity){const count=Number(quantity);if(!Number.isInteger(count)||count<1||count>99)return false;const item=cartItems.find(x=>String(x.productId)===String(productId));
    try{if(hasToken()&&item?.cartItemId){const response=await cartApi.update(item.cartItemId,count);persist(mapServerCart(response));}else persist(cartItems.map(x=>String(x.productId)===String(productId)?{...x,quantity:count}:x));setCartError('');return true;}catch(e){setCartError(e.message);return false;}
  }
  async function clearCart(){try{if(hasToken())await cartApi.clear();persist([]);setCartError('');}catch(e){setCartError(e.message);persist([]);}}
  const subtotal=useMemo(()=>cartItems.reduce((sum,item)=>sum+Number(item.unitPrice||0)*Number(item.quantity||0),0),[cartItems]);
  const totalItems=useMemo(()=>cartItems.reduce((sum,item)=>sum+Number(item.quantity||0),0),[cartItems]);
  return <CartContext.Provider value={{cartItems,addToCart,removeFromCart,updateQuantity,clearCart,subtotal,totalItems,cartError,syncServer}}>{children}</CartContext.Provider>;
}
export function useCart(){const context=useContext(CartContext);if(!context)throw new Error('useCart must be used inside CartProvider');return context;}
