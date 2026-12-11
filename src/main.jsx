import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './components/AuthContext.jsx';
import { Search, Bell, Heart, Scale, Sparkles, ChevronDown, MapPin, ArrowUpRight, Star, SlidersHorizontal, Plus, X, TrendingDown, PackageCheck, Bookmark, Send, Menu, LogOut, ExternalLink, LoaderCircle, Home as HomeIcon, LineChart, FileText, FolderHeart, Settings, ReceiptText, MessageSquareText, Monitor } from 'lucide-react';
import './styles.css';
import './dashboard.css';
import './figma-polish.css';
import './profile.css';
import { loadWorkspace, logUserActivity, saveWorkspace } from './services/userDataService';
import { searchMercadoLibre } from './services/mercadoLibreService';
import { askVeyraAI } from './services/veyraAIService';

const products = [
  { id: 1, name: 'MacBook Air M3', kind: 'Portátil · 13 pulgadas', brand: 'Apple', price: 4499000, old: 4899000, score: 4.8, reviews: 214, tag: 'Mejor precio', color: 'blue', image: '💻', shop: 'Tech Colombia', delivery: 'Entrega mañana' },
  { id: 2, name: 'Sony WH-1000XM5', kind: 'Audífonos · Inalámbricos', brand: 'Sony', price: 1299000, old: 1499000, score: 4.9, reviews: 189, tag: 'Precio mínimo', color: 'purple', image: '🎧', shop: 'Audio Store', delivery: 'Envío gratis' },
  { id: 3, name: 'Samsung Galaxy S24', kind: 'Smartphone · 256 GB', brand: 'Samsung', price: 3199000, old: 3499000, score: 4.7, reviews: 302, tag: 'Oferta destacada', color: 'orange', image: '📱', shop: 'Mobile Lab', delivery: 'Entrega hoy' },
  { id: 4, name: 'Nintendo Switch OLED', kind: 'Consola · Blanca', brand: 'Nintendo', price: 1549000, old: 1699000, score: 4.9, reviews: 428, tag: 'Precio estable', color: 'green', image: '🎮', shop: 'Game House', delivery: 'Envío gratis' },
];
const HOT_SALE_QUERIES = ['ofertas tecnología', 'celulares oferta', 'audífonos oferta', 'portátiles oferta', 'gaming oferta', 'electrodomésticos oferta'];
const money = n => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

export function MarketApp({ user, onLogout }) {
  const [page, setPage] = useState('Inicio');
  const [query, setQuery] = useState('');
  const [marketItems, setMarketItems] = useState([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const [marketError, setMarketError] = useState('');
  const [featuredProduct, setFeaturedProduct] = useState(null);
  const [saved, setSaved] = useState([]);
  const [compare, setCompare] = useState([]);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [preferences, setPreferences] = useState({ priceAlerts: true, desktopNotifications: false, deliveryEstimates: true, country: 'Colombia', city: 'Bogotá', license: 'Explorador' });
  const [hydrated, setHydrated] = useState(!user);
  const [notice, setNotice] = useState('');
  const [chat, setChat] = useState([{from:'ai', text:'Hola, soy Veyra AI. Cuéntame qué estás buscando y te ayudo a investigar opciones.'}]);
  const [message, setMessage] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const avatarKey = `veyra-avatar-${user?.uid ?? 'explorer'}`;
  const [localAvatar, setLocalAvatar] = useState(() => localStorage.getItem(avatarKey) ?? '');
  useEffect(() => {
    setLocalAvatar(localStorage.getItem(`veyra-avatar-${user?.uid ?? 'explorer'}`) ?? '');
  }, [user?.uid]);
  useEffect(() => {
    if (!user) return;
    loadWorkspace(user.uid).then(workspace => { setSaved(workspace.saved ?? []); setCompare(workspace.compare ?? []); setAlertsEnabled(Boolean(workspace.alertsEnabled)); setPreferences(p => ({ ...p, ...(workspace.preferences ?? {}) })); setHydrated(true); }).catch(() => { setHydrated(true); setNotice('No pudimos sincronizar tus datos todavía.'); });
  }, [user]);
  useEffect(() => {
    if (user && hydrated) saveWorkspace(user.uid, { saved, compare, alertsEnabled, preferences }).catch(() => setNotice('No pudimos guardar tus cambios todavía.'));
  }, [user, hydrated, saved, compare, alertsEnabled, preferences]);
  useEffect(() => {
    let cancelled = false;
    let timer;
    const updateFeatured = async () => {
      const slot = Math.floor(Date.now() / (2 * 60 * 60 * 1000));
      const term = HOT_SALE_QUERIES[slot % HOT_SALE_QUERIES.length];
      try {
        const results = await searchMercadoLibre(term, { limit: 6 });
        if (!cancelled && results.length) setFeaturedProduct(results[slot % results.length]);
      } catch { if (!cancelled) setFeaturedProduct(null); }
      const untilNextSlot = 2 * 60 * 60 * 1000 - (Date.now() % (2 * 60 * 60 * 1000));
      timer = window.setTimeout(updateFeatured, untilNextSlot + 500);
    };
    updateFeatured();
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, []);
  const catalogue = marketItems.length ? marketItems : products;
  const items = useMemo(() => catalogue.filter(p => `${p.name} ${p.kind} ${p.brand}`.toLowerCase().includes(query.toLowerCase())), [catalogue, query]);
  const toggle = (id, list, setList, max=99) => {
    const activityType = list === saved ? 'saved-product' : 'comparison-change';
    if (list.includes(id)) {
      setList(list.filter(x=>x!==id));
      if (user) logUserActivity(user.uid, activityType, { productId:id, action:'removed' }).catch(()=>{});
    } else if (list.length < max) {
      setList([...list,id]);
      if (user) logUserActivity(user.uid, activityType, { productId:id, action:'added' }).catch(()=>{});
    } else setNotice(`Puedes comparar hasta ${max} productos.`);
  };
  const go = p => { setPage(p); setNotice(''); };
  const searchProducts = async (term = query) => {
    const cleanTerm = term.trim();
    setQuery(cleanTerm); setPage('Explorar'); setMarketError('');
    if (!cleanTerm) { setMarketItems([]); return; }
    if (user) logUserActivity(user.uid, 'market-search', { query: cleanTerm.slice(0, 100) }).catch(()=>{});
    setMarketLoading(true);
    try { setMarketItems(await searchMercadoLibre(cleanTerm)); }
    catch { setMarketItems([]); setMarketError('No fue posible consultar Mercado Libre en este momento.'); }
    finally { setMarketLoading(false); }
  };
  const send = async () => {
    if (!message.trim() || aiLoading) return;
    const text = message.trim();
    setChat(c => [...c, {from:'user', text}]);
    setMessage('');
    setAiLoading(true);
    try {
      const answer = await askVeyraAI(text, catalogue);
      const top = answer.recommendations?.length ? `\n\nOpciones priorizadas: ${answer.recommendations.map(item => `${item.name} (${item.score}/100${item.delivery ? ` · ${item.delivery}` : ''})`).join(' · ')}.` : '';
      setChat(c => [...c, {from:'ai', text:`${answer.answer}${top}\n\n${answer.disclaimer}`}]);
    } catch {
      setChat(c => [...c, {from:'ai', text:'No pude conectar con el motor Python todavía. Ejecuta npm run dev y vuelve a intentarlo.'}]);
    } finally { setAiLoading(false); }
  };
  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={()=>go('Inicio')}><img src="/favicon.svg" alt=""/><span className="brand-name">Veyra <b>Data</b></span></button>
      <div className="nav-label">TU CENTRO DE INTELIGENCIA</div>
      {[["Inicio",HomeIcon],["Explorar",Search],["Comparador",Scale],["Inteligencia de precios",LineChart],["Veyra AI",Sparkles],["Análisis de reseñas",MessageSquareText],["Costo real",ReceiptText],["Mi espacio",FolderHeart],["Informes",FileText]].map(([item,Icon])=><button key={item} className={`nav-item ${page===item?'active':''}`} onClick={()=>go(item)}><Icon size={16}/><span>{item}</span>{item==='Comparador'&&compare.length>0&&<em>{compare.length}</em>}</button>)}
      <div className="sidebar-bottom"><div className="decision-card"><Sparkles size={14}/><b>Tu próxima gran decisión</b><small>Menos dudas. Mejores compras.</small><button onClick={()=>go('Veyra AI')}>Conocer Veyra AI →</button></div><button className="subnav" onClick={()=>go('Configuración')}><Settings size={15}/> Configuración</button><button className="profile" onClick={()=>go('Perfil')}>{localAvatar||user?.photoURL?<img className="avatar avatar-photo" src={localAvatar||user?.photoURL} alt=""/>:<span className="avatar">{user?.displayName?.slice(0,2).toUpperCase() ?? 'VE'}</span>}<span><b>{user?.displayName ?? 'Explorador'}</b><small>{user ? 'Cuenta personal' : 'Modo exploración'}</small></span>{onLogout?<LogOut size={15}/>:<ChevronDown size={15}/>}</button></div>
    </aside>
    <main>
      <header><button className="mobile-menu"><Menu/></button><div className="search"><Search size={19}/><input aria-label="Buscar productos" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&searchProducts()} placeholder="Busca productos reales en Mercado Libre..."/>{marketLoading?<LoaderCircle className="spin" size={17}/>:<kbd>↵</kbd>}</div><button className="location"><MapPin size={17}/> {preferences.city}, {preferences.country.slice(0,2).toUpperCase()} <ChevronDown size={14}/></button><button className="icon-button" onClick={()=>setNotice('No tienes notificaciones nuevas.')}><Bell size={19}/><i/></button></header>
      {notice && <div className="toast">{notice}<button onClick={()=>setNotice('')}><X size={15}/></button></div>}
      {page==='Inicio' && <Home items={catalogue.slice(0,3)} featured={featuredProduct} go={go} onSearch={searchProducts} toggle={toggle} saved={saved} setSaved={setSaved} compare={compare} setCompare={setCompare} />}
      {page==='Explorar' && <Explore items={items} query={query} loading={marketLoading} error={marketError} live={marketItems.length>0} onSearch={searchProducts} toggle={toggle} saved={saved} setSaved={setSaved} compare={compare} setCompare={setCompare}/>} 
      {page==='Mi espacio' && <Saved items={catalogue.filter(p=>saved.includes(p.id))} go={go} toggle={toggle} saved={saved} setSaved={setSaved} compare={compare} setCompare={setCompare}/>} 
      {page==='Comparador' && <Compare items={catalogue.filter(p=>compare.includes(p.id))} toggle={toggle} compare={compare} setCompare={setCompare} go={go}/>} 
      {page==='Inteligencia de precios' && <PriceIntelligence setNotice={setNotice}/>} 
      {page==='Análisis de reseñas' && <Reviews item={catalogue[0]}/>} 
      {page==='Costo real' && <CostCalculator item={catalogue[0]}/>} 
      {page==='Informes' && <Reports items={catalogue.filter(p=>compare.includes(p.id)).slice(0,2)} setNotice={setNotice}/>} 
      {page==='Perfil' && <Profile user={user} localAvatar={localAvatar} setLocalAvatar={setLocalAvatar} avatarKey={avatarKey} saved={saved} compare={compare} preferences={preferences} onLogout={onLogout} setNotice={setNotice}/>} 
      {page==='Configuración' && <SettingsPage setNotice={setNotice} preferences={preferences} setPreferences={setPreferences}/>} 
      {page==='Veyra AI' && <Assistant chat={chat} message={message} setMessage={setMessage} send={send} loading={aiLoading}/>} 
    </main>
  </div>
}

function Welcome({onEnter}) {
  const [mode,setMode] = useState('login');
  const [email,setEmail] = useState(''); const [password,setPassword] = useState(''); const [error,setError] = useState('');
  const enter = () => { if (!email.includes('@') || password.length < 6) return setError('Usa un correo válido y una contraseña de al menos 6 caracteres.'); onEnter(); };
  return <div className="welcome"><section className="welcome-story"><div className="welcome-logo"><span>▼</span> veyra<em>.</em></div><div className="story-main"><span className="story-eyebrow">● &nbsp; COMPRA CON INTELIGENCIA</span><h1>Tu próxima compra.<br/>Una mejor <em>decisión.</em></h1><p>Toda la información que necesitas para elegir bien.<br/>Menos dudas, más perspectiva.</p></div><div className="feature-card"><div className="laptop">💻</div><div><span>TU PRÓXIMA BUENA COMPRA</span><b>MacBook Air 13″ M2</b><p>Investiga antes de decidir.</p></div><div className="feature-bottom">Una compra con más criterio <small>Precio, calidad y lo que importa para ti.</small></div></div><div className="story-footer"><span>Investiga</span><span>Compara</span><span>Decide mejor</span><b>No vendemos productos. Te ayudamos a elegirlos.</b></div></section><section className="welcome-form"><div className="account-link">¿Primera vez en Veyra? <button onClick={()=>setMode('register')}>Crea tu cuenta ↗</button></div><div className="form-box"><span className="form-kicker">◈ &nbsp; TU ESPACIO PARA DECIDIR MEJOR</span><h2>{mode==='login'?'Qué bueno verte de nuevo.':'Empieza a decidir mejor.'}</h2><p>{mode==='login'?'Retoma tus investigaciones y acércate a tu próxima buena compra.':'Crea tu espacio para guardar, comparar e investigar productos.'}</p><div className="mode-toggle"><button className={mode==='login'?'current':''} onClick={()=>setMode('login')}>Iniciar sesión</button><button className={mode==='register'?'current':''} onClick={()=>setMode('register')}>Crear cuenta</button></div><label>Correo electrónico<input value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com" type="email"/></label><label>Contraseña de demostración<input value={password} onChange={e=>setPassword(e.target.value)} placeholder="Ingresa una contraseña de prueba" type="password"/></label><small className="form-help">Usa al menos 6 caracteres. No uses tu contraseña real.</small>{error&&<div className="form-error">{error}</div>}<button className="enter-button" onClick={enter}>{mode==='login'?'Entrar a Veyra':'Crear mi espacio'} <ArrowUpRight size={17}/></button><div className="or"><span/>o explora primero<span/></div><button className="explore-button" onClick={onEnter}>Conocer Veyra sin una cuenta</button><div className="demo-note">✦ &nbsp; Estás en una demostración. El acceso es simulado: no se crea una cuenta ni se almacenan credenciales.</div></div><footer>© 2026 Veyra <span>Compra con inteligencia.</span></footer></section></div>
}

function Home({items,featured,go,onSearch,...props}) { const item=featured ?? items[0]; return <section className="content"><div className="hero"><div><span className="eyebrow">INTELIGENCIA DE COMPRAS</span><h1>Compra con más<br/><em>claridad.</em></h1><p>Busca publicaciones reales, compáralas y decide con más contexto.</p><button className="primary" onClick={()=>onSearch('tecnología')}>Explorar productos <ArrowUpRight size={17}/></button></div><div className="hero-feature">{item?.thumbnail?<img src={item.thumbnail} alt=""/>:<span>{item?.image ?? '⌕'}</span>}<div><small>OFERTA DESTACADA · CAMBIA CADA 2 HORAS</small><b>{item?.name ?? 'Buscando una oferta para ti…'}</b><span>{item?.price ? money(item.price) : 'Mercado Libre'}</span></div></div></div><section className="section-head"><div><span className="eyebrow">SELECCIÓN INICIAL</span><h2>Explora productos para empezar</h2></div><button className="text-button" onClick={()=>go('Explorar')}>Ver todo <ArrowUpRight size={16}/></button></section><div className="product-grid">{items.map(p=><ProductCard key={p.id} p={p} {...props}/>)}</div></section> }
function ProductCard({p,toggle,saved,setSaved,compare,setCompare}) { const isSaved=saved.includes(p.id), isCompared=compare.includes(p.id); return <article className="product-card"><div className={`product-image ${p.color ?? 'blue'}`}><span className="product-tag">{p.tag}</span><button className={`heart ${isSaved?'liked':''}`} onClick={()=>toggle(p.id,saved,setSaved)}><Heart size={18} fill={isSaved?'currentColor':'none'}/></button>{p.thumbnail?<img src={p.thumbnail} alt={p.name} loading="lazy"/>:<span className="product-emoji">{p.image}</span>}</div><div className="product-info"><small>{p.kind}{p.condition?` · ${p.condition}`:''}</small><h3>{p.name}</h3>{p.score&&<div className="rating"><Star size={14} fill="currentColor"/> {(p.score > 1 ? p.score : p.score * 5).toFixed(1)} <span>{p.reviews?`(${p.reviews})`:''}</span></div>}<div className="price-row"><b>{money(p.price)}</b>{p.old&&<del>{money(p.old)}</del>}</div><div className="shop"><span>{p.shop}</span><span>{p.delivery}</span></div><div className="card-actions"><button className={`compare-button ${isCompared?'selected':''}`} onClick={()=>toggle(p.id,compare,setCompare,5)}>{isCompared?<><PackageCheck size={16}/> En comparador</>:<><Plus size={16}/> Comparar</>}</button>{p.permalink&&<a href={p.permalink} target="_blank" rel="noreferrer" className="offer-link" aria-label="Ver publicación original"><ExternalLink size={16}/></a>}</div></div></article> }
function Explore({items,query,loading,error,live,onSearch,...props}) { return <section className="content"><span className="eyebrow">CATÁLOGO</span><h1 className="page-title">Explora con criterio</h1><p className="page-copy">Busca publicaciones activas de Mercado Libre Colombia con precio, tienda y fotos reales.</p><form className="market-search" onSubmit={event=>{event.preventDefault();onSearch(event.currentTarget.elements.term.value)}}><Search size={18}/><input name="term" defaultValue={query} placeholder="Ej. iPhone 15, audífonos Sony, portátil…"/><button className="primary" disabled={loading}>{loading?<LoaderCircle className="spin" size={16}/>:<>Buscar <ArrowUpRight size={16}/></>}</button></form><div className="filters"><button><SlidersHorizontal size={16}/> Filtros</button>{['Todos','Tecnología','Hogar','Gaming','Audio'].map((x,i)=><button key={x} className={i===0?'chosen':''}>{x}</button>)}</div>{error&&<div className="market-error">{error}</div>}<div className="results-row"><b>{live?`${items.length} publicaciones reales de Mercado Libre`:`${items.length} productos de demostración`}</b><button>Ordenar: recomendados <ChevronDown size={15}/></button></div><div className="product-grid">{items.map(p=><ProductCard key={p.id} p={p} {...props}/>)}</div></section> }
function Saved({items,go,...props}) { return <section className="content"><span className="eyebrow">MI ESPACIO</span><h1 className="page-title">Productos guardados</h1>{items.length?<div className="product-grid">{items.map(p=><ProductCard key={p.id} p={p} {...props}/>)}</div>:<Empty icon={<Bookmark/>} title="Aún no has guardado productos" text="Explora el catálogo y guarda lo que te interese para revisarlo después." action="Explorar productos" onClick={()=>go('Explorar')}/>}</section> }
function Compare({items,toggle,compare,setCompare,go}) { return <section className="content"><span className="eyebrow">LABORATORIO</span><h1 className="page-title">Comparador</h1><p className="page-copy">Compara hasta cinco productos y toma una decisión con contexto.</p>{items.length?<div className="compare-wrap"><div className="compare-products">{items.map(p=><div key={p.id} className="compare-product"><button onClick={()=>toggle(p.id,compare,setCompare,5)}><X size={15}/></button><div className={`mini-image ${p.color}`}>{p.image}</div><h3>{p.name}</h3><b>{money(p.price)}</b></div>)}</div><div className="compare-table">{[['Calificación',p=>`${p.score} / 5`],['Tienda',p=>p.shop],['Entrega',p=>p.delivery],['Ahorro',p=>money(p.old-p.price)]].map(([label,fn])=><div className="compare-line" key={label}><b>{label}</b>{items.map(p=><span key={p.id}>{fn(p)}</span>)}</div>)}</div></div>:<Empty icon={<Scale/>} title="El comparador está listo" text="Añade productos desde el catálogo para ver sus diferencias lado a lado." action="Explorar productos" onClick={()=>go('Explorar')}/>}</section> }
function Opportunities({items,...props}) { return <section className="content"><span className="eyebrow">MERCADO INTELIGENTE</span><h1 className="page-title">Oportunidades detectadas</h1><div className="insight"><TrendingDown/><div><b>Precios por debajo de su promedio</b><p>Estos hallazgos usan información de demostración hasta conectar proveedores.</p></div></div><div className="product-grid">{items.map(p=><ProductCard key={p.id} p={p} {...props}/>)}</div></section> }
function Alerts({setNotice,active,setActive}) { return <section className="content"><span className="eyebrow">MI ESPACIO</span><h1 className="page-title">Alertas de precio</h1><div className="alert-card"><div><Bell/><h3>Recibe señales, no ruido.</h3><p>Activa alertas cuando un producto alcance el precio que esperas.</p></div><button className={`switch ${active?'on':''}`} onClick={()=>{setActive(!active); setNotice(!active?'Alertas activadas.':'Alertas pausadas.')}}><i/></button></div><Empty icon={<Bell/>} title="No hay alertas configuradas" text="Podrás crearlas desde la ficha de cada producto cuando conectemos las fuentes de precios." /></section> }
function Assistant({chat,message,setMessage,send,loading}) { return <section className="assistant-page"><div className="ai-top"><span className="ai-glyph"><Sparkles/></span><div><span className="eyebrow">ASISTENTE DE INVESTIGACIÓN · PYTHON</span><h1>Veyra AI</h1><p>Recomendaciones explicables calculadas por el motor Python.</p></div></div><div className="chat">{chat.map((m,i)=><div className={`bubble ${m.from}`} key={i}>{m.text}</div>)}{loading&&<div className="bubble ai"><LoaderCircle className="spin" size={16}/> Analizando precio, reputación y entrega…</div>}</div><div className="chat-input"><input value={message} disabled={loading} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>e.key==='Enter'&&send()} placeholder="Ej. Busco audífonos rápidos por menos de 500000"/><button disabled={loading} onClick={send}>{loading?<LoaderCircle className="spin" size={18}/>:<Send size={18}/>}</button></div><p className="ai-note">Veyra AI no compra ni decide por ti. Confirma los datos comerciales antes de comprar.</p></section> }
function Empty({icon,title,text,action,onClick}) { return <div className="empty">{icon}<h3>{title}</h3><p>{text}</p>{action&&<button className="primary" onClick={onClick}>{action}</button>}</div> }

function PriceIntelligence({setNotice}) {
  const points = [42,42,51,48,57,53,63,59,70,65,76,71,82,78,86,83];
  return <section className="content compact-page"><span className="eyebrow">INTELIGENCIA DE PRECIOS</span><h1 className="page-title">El momento también importa.</h1><p className="page-copy">Pon el precio de hoy en perspectiva antes de decidir.</p><div className="metric-grid">{[['Precio actual','$3.899.000'],['Mínimo registrado','$3.743.040'],['Promedio histórico','$4.366.880'],['Máximo registrado','$4.678.800']].map(([a,b])=><div className="metric-card" key={a}><small>{a}</small><b>{b}</b><span>Referencia informativa</span></div>)}</div><div className="chart-card"><div><h3>Evolución de precio</h3><small>Historial ilustrativo: con fuentes comerciales se actualizará.</small></div><svg viewBox="0 0 520 150" preserveAspectRatio="none" aria-label="Gráfico de precio"><polyline points={points.map((p,i)=>`${i*34},${p+18}`).join(' ')} fill="none" stroke="#10a36e" strokeWidth="3"/><path d={`M0,${points[0]+18} ${points.map((p,i)=>`L${i*34},${p+18}`).join(' ')} L510,145 L0,145 Z`} fill="rgba(16,163,110,.10)"/></svg></div><div className="split-panels"><div className="panel"><h3>Que el precio llegue a ti.</h3><p>Define un objetivo para recibir una señal cuando conectes la fuente de datos.</p><div className="inline-form"><input defaultValue="3500000" aria-label="Precio objetivo"/><button className="primary" onClick={()=>setNotice('Objetivo de precio guardado.')}>Crear alerta</button></div></div><div className="panel soft"><span className="tag">EN PERSPECTIVA</span><p>El precio actual está por debajo del promedio de referencia. Esto no predice variaciones futuras.</p></div></div></section>
}

function Reviews({item}) { return <section className="content compact-page reviews-page"><div className="page-heading"><div><span className="eyebrow">ANÁLISIS DE RESEÑAS</span><h1 className="page-title">Escucha lo que se repite.</h1><p className="page-copy">Patrones claros para decidir sin perderte entre cientos de opiniones.</p></div><button className="outline">Comparar productos</button></div><div className="review-layout"><article className="review-score"><div className="mini-image blue">{item?.thumbnail?<img src={item.thumbnail} alt=""/>:'💻'}</div><b>{item?.name ?? 'Producto seleccionado'}</b><strong>4.8<small>/5</small></strong><span>240 opiniones analizadas</span><div className="stars">★★★★★</div><div className="rating-list"><span>5 estrellas <i style={{width:'74%'}}/></span><span>4 estrellas <i style={{width:'17%'}}/></span><span>3 estrellas <i style={{width:'6%'}}/></span></div></article><article className="review-bars"><div className="review-card-heading"><div><h3>Satisfacción por tema</h3><p>Resumen de los aspectos que más se mencionan.</p></div><span className="tag">POSITIVO</span></div>{[['Calidad de construcción',92],['Rendimiento',89],['Facilidad de uso',85],['Relación calidad-precio',76],['Garantía y soporte',68]].map(([label,value])=><div className="bar-row" key={label}><div><span>{label}</span><small>{value}% positivo</small></div><i><b style={{width:`${value}%`}}/></i></div>)}</article></div><div className="review-insights"><div className="insight-card good"><span>✦</span><div><b>Lo más valorado</b><p>Comodidad de uso, acabado y experiencia cotidiana consistente.</p></div></div><div className="insight-card"><span>○</span><div><b>Puntos para revisar</b><p>Costos de accesorios y condiciones de soporte local.</p></div></div></div><p className="source-note">Fuente: análisis de señales disponibles. Las reseñas comerciales deben validarse antes de decidir.</p></section> }

function CostCalculator({item}) { const [values,setValues]=useState({initial:item?.price ?? 3899000,accessories:180000,maintenance:120000,energy:60000,years:4}); const controls=[['initial','Precio inicial',500000,12000000,100000],['accessories','Accesorios iniciales',0,3000000,50000],['maintenance','Mantenimiento anual',0,1500000,25000],['energy','Energía anual',0,1000000,20000],['years','Duración estimada',1,10,1]]; const recurring=Number(values.maintenance)+Number(values.energy); const total=Number(values.initial)+Number(values.accessories)+recurring*Number(values.years); const update=(key,value)=>setValues(v=>({...v,[key]:Number(value)||0})); return <section className="content compact-page cost-page"><span className="eyebrow">COSTO REAL</span><h1 className="page-title">El precio es solo el principio.</h1><p className="page-copy">Mueve los controles y entiende el costo total antes de decidir.</p><div className="cost-layout"><div className="cost-form panel"><div className="cost-form-title"><ReceiptText size={18}/><div><h3>Construye tu escenario</h3><p>Ajusta tus supuestos en segundos.</p></div></div>{controls.map(([key,label,min,max,step])=><label className="slider-field" key={key}><span><b>{label}</b><strong>{key==='years'?`${values[key]} años`:money(values[key])}</strong></span><input type="range" min={min} max={max} step={step} value={values[key]} onChange={e=>update(key,e.target.value)} style={{'--value':`${((values[key]-min)/(max-min))*100}%`}}/></label>)}</div><div className="cost-summary"><span className="eyebrow">COSTO PROYECTADO</span><small>Uso acumulado en {values.years} años</small><b>{money(total)}</b><div className="cost-stat"><span>Compra y accesorios<strong>{money(Number(values.initial)+Number(values.accessories))}</strong></span><span>Uso recurrente<strong>{money(recurring*Number(values.years))}</strong></span></div><div className="cost-rule"><i/><i/><i/><i/></div><div className="cost-bottom"><span>Mensual estimado<strong>{money(Math.round(total/(values.years*12)))}</strong></span><span>Anual estimado<strong>{money(Math.round(total/values.years))}</strong></span></div></div></div><div className="cost-explainer"><Sparkles size={17}/><div><b>Cómo se calcula</b><p>Precio inicial + accesorios + costos recurrentes anuales × duración estimada. Es una proyección, no una cuota de financiación.</p></div></div></section> }

function Reports({items,setNotice}) { const reportItems=items.length?items:products.slice(0,2); const downloadCsv=()=>{const csv=['Producto,Marca,Precio,Entrega',...reportItems.map(p=>`"${p.name}","${p.brand}",${p.price},"${p.delivery}"`)].join('\n'); const link=document.createElement('a'); link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); link.download='informe-veyra.csv'; link.click(); URL.revokeObjectURL(link.href); setNotice('Informe CSV descargado.');}; return <section className="content report-page"><span className="eyebrow">INFORMES</span><h1 className="page-title">De la investigación a la decisión.</h1><p className="page-copy">Reúne lo que seleccionaste en un resumen claro y compartible.</p><article className="report-sheet"><div className="report-head"><b>veyra.</b><span>INFORME DE INVESTIGACIÓN</span><small>{new Date().toLocaleDateString('es-CO')}</small></div><hr/><h2>Tu próxima compra, en perspectiva.</h2><p>Selección actual y valores en pesos colombianos.</p>{reportItems.map(p=><div className="report-item" key={p.id}><span>{p.thumbnail?<img src={p.thumbnail} alt=""/>:p.image}</span><div><b>{p.name}</b><small>{p.kind} · {p.delivery}</small><strong>{money(p.price)}</strong></div></div>)}<hr/><h3>Criterios y limitaciones</h3><p>Los precios y fechas de entrega se deben confirmar en la publicación antes de comprar.</p><div className="report-actions"><button className="primary" onClick={()=>window.print()}>Imprimir / Guardar PDF</button><button className="outline" onClick={downloadCsv}>Exportar CSV</button></div></article></section> }

function Profile({user,onLogout,localAvatar,setLocalAvatar,avatarKey,saved,compare,preferences,setNotice}) {
  const [dragging,setDragging] = useState(false);
  const avatar = localAvatar || user?.photoURL;
  const initials = user?.displayName?.slice(0,2).toUpperCase() ?? 'VE';
  const saveAvatar = file => {
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return setNotice('Usa una imagen PNG, JPG o WebP.');
    if (file.size > 800 * 1024) return setNotice('La foto debe pesar máximo 800 KB para guardarla en este navegador.');
    const reader = new FileReader();
    reader.onload = () => { localStorage.setItem(avatarKey, String(reader.result)); setLocalAvatar(String(reader.result)); setNotice('Foto de perfil actualizada en este navegador.'); };
    reader.readAsDataURL(file);
  };
  return <section className="content compact-page profile-page"><span className="eyebrow">CUENTA</span><h1 className="page-title">Tu perfil</h1><p className="page-copy">Tu identidad, actividad y preferencias de compra en un solo lugar.</p><div className="profile-hero panel"><label className={`avatar-dropzone ${dragging?'is-dragging':''}`} onDragOver={e=>{e.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);saveAvatar(e.dataTransfer.files?.[0])}}>{avatar?<img className="big-avatar photo-avatar" src={avatar} alt="Foto de perfil"/>:<span className="big-avatar">{initials}</span>}<span><b>Actualizar foto</b><small>Arrastra una imagen aquí o elige un archivo</small></span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>saveAvatar(e.target.files?.[0])}/></label><div><h2>{user?.displayName ?? 'Explorador Veyra'}</h2><p>{user?.email ?? 'Estás explorando sin una cuenta conectada.'}</p><span className="profile-badge">{user ? 'Cuenta personal' : 'Modo de exploración'}</span></div><p className="profile-storage-note">La foto se guarda solo en este navegador; así funciona sin Firebase Storage.</p></div><div className="profile-stat-grid"><div><Bookmark/><b>{saved.length}</b><small>Guardados</small></div><div><Scale/><b>{compare.length}</b><small>Comparaciones</small></div><div><Bell/><b>{preferences.priceAlerts?'Activas':'Pausadas'}</b><small>Alertas de precio</small></div></div><div className="profile-panels"><section className="panel"><h3>Información personal</h3><dl className="profile-details"><div><dt>Nombre</dt><dd>{user?.displayName ?? 'Explorador Veyra'}</dd></div><div><dt>Correo</dt><dd>{user?.email ?? 'No aplica en modo exploración'}</dd></div><div><dt>Tipo de cuenta</dt><dd>{user ? 'Cuenta personal' : 'Modo de exploración'}</dd></div><div><dt>Plan</dt><dd>{preferences.license}</dd></div></dl>{onLogout&&<button className="danger-link" onClick={onLogout}>Cerrar sesión</button>}</section><section className="panel profile-preferences"><h3>Tu espacio de decisión</h3><p>Veyra adapta las señales visibles a tus preferencias actuales.</p><div><span>Ubicación de entrega</span><b>{preferences.city}, {preferences.country}</b></div><div><span>Fechas de entrega</span><b>{preferences.deliveryEstimates?'Visibles al comparar':'Ocultas'}</b></div><div><span>Notificaciones del equipo</span><b>{preferences.desktopNotifications?'Activadas':'Desactivadas'}</b></div></section></div></section>
}

function SettingsPage({setNotice,preferences,setPreferences}) {
  const toggleDesktop = async () => {
    if (preferences.desktopNotifications) return setPreferences(p=>({...p,desktopNotifications:false}));
    if (!('Notification' in window)) return setNotice('Este navegador no admite notificaciones del computador.');
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    if (permission !== 'granted') return setNotice('No se autorizó el envío de notificaciones del computador.');
    setPreferences(p=>({...p,desktopNotifications:true}));
    new Notification('Veyra está listo', {body:'Te avisaremos cuando haya una señal importante de tu investigación.'});
    setNotice('Notificaciones del computador activadas.');
  };
  return <section className="content compact-page"><span className="eyebrow">PREFERENCIAS</span><h1 className="page-title">Configuración</h1><p className="page-copy">Elige qué señales te ayudan a decidir, sin llenar tu espacio de ruido.</p><div className="settings-list">{[['priceAlerts','Alertas de precio','Avísame si una publicación alcanza mi precio objetivo.'],['deliveryEstimates','Fechas de entrega','Muestra estimaciones de llegada al comparar.']].map(([key,title,text])=><div className="setting-row" key={key}><div><b>{title}</b><p>{text}</p></div><button aria-label={title} className={`switch ${preferences[key]?'on':''}`} onClick={()=>setPreferences(p=>({...p,[key]:!p[key]}))}><i/></button></div>)}<div className="setting-row"><div><b><Monitor size={15}/> Notificaciones del computador</b><p>Recibe alertas de Veyra directamente en este equipo.</p></div><button aria-label="Notificaciones del computador" className={`switch ${preferences.desktopNotifications?'on':''}`} onClick={toggleDesktop}><i/></button></div></div><div className="settings-two-columns"><section className="panel"><h3>Ubicación de entrega</h3><p>La usamos para contextualizar envíos y precios.</p><label className="field">País<select value={preferences.country} onChange={e=>setPreferences(p=>({...p,country:e.target.value,city:e.target.value==='Colombia'?'Bogotá':'Ciudad de México'}))}><option>Colombia</option><option>México</option></select></label><label className="field">Ciudad<input value={preferences.city} onChange={e=>setPreferences(p=>({...p,city:e.target.value}))}/></label></section><section className="panel"><h3>Licencia</h3><p>El plan actual define las herramientas que puedes usar.</p><div className="license-card"><b>{preferences.license}</b><span>Comparador, alertas y análisis de decisiones.</span></div><button className="outline" onClick={()=>setNotice('La administración de licencias estará disponible al conectar un proveedor de pagos.')}>Ver detalles del plan</button></section></div></section>
}
createRoot(document.getElementById('root')).render(<AuthProvider><App/></AuthProvider>);
