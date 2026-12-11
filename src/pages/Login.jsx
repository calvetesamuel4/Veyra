import { useState } from 'react';
import { ArrowUpRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useAuth } from '../components/AuthContext';

const errorMessage = error => ({
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/email-already-in-use': 'Ya existe una cuenta con este correo.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/invalid-email': 'Escribe un correo válido.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
}[error?.code] ?? 'No pudimos completar la acción. Inténtalo de nuevo.');

export default function Login({ onExplore }) {
  const { signInWithGoogle, signInWithEmail, registerWithEmail, resetPassword, isFirebaseConfigured } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault();
    setStatus(''); setBusy(true);
    try { mode === 'register' ? await registerWithEmail(email, password) : await signInWithEmail(email, password); }
    catch (error) { setStatus(errorMessage(error)); }
    finally { setBusy(false); }
  };
  const google = async () => {
    setStatus(''); setBusy(true);
    try { await signInWithGoogle(); }
    catch (error) { if (error.code !== 'auth/popup-closed-by-user') setStatus(errorMessage(error)); }
    finally { setBusy(false); }
  };
  const recover = async () => {
    if (!email) return setStatus('Escribe tu correo primero para enviarte el enlace de recuperación.');
    setBusy(true); setStatus('');
    try { await resetPassword(email); setStatus('Te enviamos un enlace para recuperar tu contraseña.'); }
    catch (error) { setStatus(errorMessage(error)); }
    finally { setBusy(false); }
  };
  return <div className="welcome"><section className="welcome-story"><div className="welcome-logo"><span>▼</span> veyra<em>.</em></div><div className="story-main"><span className="story-eyebrow">● &nbsp; COMPRA CON INTELIGENCIA</span><h1>Tu próxima compra.<br/>Una mejor <em>decisión.</em></h1><p>Decide con contexto: precio, características, alternativas y lo que realmente importa.</p></div><div className="feature-card"><div className="laptop">💻</div><div><span>TU PRÓXIMA BUENA COMPRA</span><b>MacBook Air 13″ M2</b><p>Investiga antes de decidir.</p></div><div className="feature-bottom">Una compra con más criterio <small>Guarda, compara y vuelve cuando quieras.</small></div></div><div className="story-footer"><span>Investiga</span><span>Compara</span><span>Decide mejor</span><b>No vendemos productos. Te ayudamos a elegirlos.</b></div></section><section className="welcome-form"><div className="account-link">{mode==='login'?'¿Primera vez en Veyra?':'¿Ya tienes una cuenta?'} <button type="button" onClick={()=>{setMode(mode==='login'?'register':'login');setStatus('');}}>{mode==='login'?'Crea tu cuenta ↗':'Inicia sesión ↗'}</button></div><form className="form-box" onSubmit={submit}><span className="form-kicker">◈ &nbsp; TU ESPACIO PARA DECIDIR MEJOR</span><h2>{mode==='login'?'Qué bueno verte de nuevo.':'Tu próxima compra empieza aquí.'}</h2><p>{mode==='login'?'Inicia sesión para recuperar tus investigaciones, comparaciones y alertas.':'Crea tu cuenta gratuita y conserva tus decisiones en un solo lugar.'}</p><div className="mode-toggle"><button type="button" className={mode==='login'?'current':''} onClick={()=>setMode('login')}>Iniciar sesión</button><button type="button" className={mode==='register'?'current':''} onClick={()=>setMode('register')}>Crear cuenta</button></div><label>Correo electrónico<input required value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com" type="email" autoComplete="email"/></label><label>Contraseña<div className="password-input"><input required minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo 6 caracteres" type={showPassword?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'}/><button type="button" onClick={()=>setShowPassword(!showPassword)} aria-label="Mostrar contraseña">{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{mode==='login'&&<button className="forgot-password" type="button" onClick={recover} disabled={busy}>¿Olvidaste tu contraseña?</button>}{status&&<div className="form-status">{status}</div>}<button className="enter-button" disabled={busy||!isFirebaseConfigured}>{busy?<LoaderCircle className="spin" size={17}/>:mode==='login'?'Entrar a Veyra':'Crear mi cuenta'} {!busy&&<ArrowUpRight size={17}/>}</button>{!isFirebaseConfigured&&<div className="firebase-setup"><b>Veyra Database aún no está conectada.</b><span>Registra la aplicación web “Veyra” en Firebase y copia su configuración a <code>.env</code>.</span></div>}<div className="or"><span/>o continúa con<span/></div><button className="google-button" type="button" onClick={google} disabled={busy||!isFirebaseConfigured}><span>G</span> Continuar con Google</button><button className="explore-link" type="button" onClick={onExplore}>Explorar Veyra sin una cuenta</button><div className="demo-note">Tu contraseña se gestiona mediante Firebase Authentication. Veyra no la guarda ni puede verla.</div></form><footer>© 2026 Veyra <span>Compra con inteligencia.</span></footer></section></div>;
}
