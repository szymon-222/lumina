import { useState, useEffect, useRef, createContext, useContext } from "react";

async function compressImage(file, { maxWidth=1920, maxHeight=1920, quality=0.82 } = {}) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width  = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => resolve(new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), { type:"image/jpeg" })),
          "image/jpeg", quality
        );
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}
import { motion, AnimatePresence } from "framer-motion";
import {
  X, Check, Clock, XCircle, ChevronDown, Trash2, Plus, Upload,
  Heart, Eye, Calendar, Mail, Phone, ArrowLeft, Loader2,
  Image, Users, BookOpen, Settings, LogOut, RefreshCw,
  AlertCircle, Download, Search, Filter
} from "lucide-react";

// Supabase klient — ustawiany z App.jsx przy montowaniu
let _supabase = null;
const getSb = () => _supabase;

// ⚠️ Zmień hasło przed wrzuceniem na produkcję!
const ADMIN_PASSWORD = "lumina2024";

/* ─────────────────────────────────────────────
   TOKENS
───────────────────────────────────────────── */
const c = {
  cream: "#F7F3EE", warm: "#EDE6DC", warm2: "#DDD3C5",
  charcoal: "#1A1A1A", charcoal2: "#2D2D2D",
  gold: "#B8966E", goldLight: "#D4B896", goldPale: "#F0E6D8",
  white: "#FDFCFB",
  green: "#4CAF7D", greenPale: "#E8F5EE",
  red: "#E05252", redPale: "#FDEAEA",
  blue: "#5B8DEF", bluePale: "#EEF3FD",
  sidebar: "#111111",
};

const STATUS_CONFIG = {
  pending:   { label: "Oczekuje",    color: c.gold,  bg: c.goldPale, icon: Clock },
  confirmed: { label: "Potwierdzona", color: c.green, bg: c.greenPale, icon: Check },
  rejected:  { label: "Odrzucona",   color: c.red,   bg: c.redPale,  icon: XCircle },
};

/* ─────────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────────── */
const injectAdminStyles = () => {
  if (document.getElementById("admin-styles")) return;
  const s = document.createElement("style");
  s.id = "admin-styles";
  s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&family=Jost:wght@200;300;400;500;600&display=swap');
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadein { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
    .admin-scroll::-webkit-scrollbar { width: 4px; }
    .admin-scroll::-webkit-scrollbar-track { background: #1a1a1a; }
    .admin-scroll::-webkit-scrollbar-thumb { background: ${c.gold}; border-radius: 2px; }
    .admin-input:focus { border-color: ${c.gold} !important; outline: none; }
    .admin-row:hover { background: ${c.cream} !important; }
    .spin { animation: spin 1s linear infinite; }
  `;
  document.head.appendChild(s);
};

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */
const fmt = (date) => date ? new Date(date).toLocaleDateString("pl-PL", { day:"numeric", month:"short", year:"numeric" }) : "—";
const fmtFull = (date) => date ? new Date(date).toLocaleDateString("pl-PL", { day:"numeric", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit" }) : "—";

const Badge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:"5px", padding:"4px 10px", background:cfg.bg, borderRadius:"20px" }}>
      <Icon size={11} color={cfg.color} />
      <span style={{ fontFamily:"Jost", fontWeight:500, fontSize:"11px", color:cfg.color }}>{cfg.label}</span>
    </span>
  );
};

const Stat = ({ label, value, sub, color }) => (
  <div style={{ background:c.white, padding:"24px 28px", borderRadius:"4px", boxShadow:"0 2px 12px rgba(0,0,0,0.04)" }}>
    <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:"#999", marginBottom:"8px" }}>{label}</p>
    <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"40px", fontWeight:300, color: color || c.charcoal, lineHeight:1 }}>{value}</p>
    {sub && <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"#bbb", marginTop:"6px" }}>{sub}</p>}
  </div>
);

const SectionHeader = ({ title, subtitle, action }) => (
  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:"24px" }}>
    <div>
      <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"28px", fontWeight:300 }}>{title}</h2>
      {subtitle && <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#999", marginTop:"4px" }}>{subtitle}</p>}
    </div>
    {action}
  </div>
);

/* ─────────────────────────────────────────────
   LOGIN
───────────────────────────────────────────── */
function AdminLogin({ onLogin }) {
  const [pw, setPw] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      if (pw === ADMIN_PASSWORD) { onLogin(); }
      else { setError(true); setLoading(false); setPw(""); }
    }, 600);
  };

  return (
    <div style={{ minHeight:"100vh", background:c.sidebar, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"Jost" }}>
      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }}
        style={{ width:"380px", background:c.white, padding:"56px 48px" }}>
        <div style={{ textAlign:"center", marginBottom:"48px" }}>
          <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"20px", letterSpacing:"5px", marginBottom:"8px" }}>
            LUMINA<span style={{ color:c.gold, margin:"0 6px", fontSize:"7px", verticalAlign:"middle" }}>◆</span>ADMIN
          </div>
          <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"#aaa", letterSpacing:"2px", textTransform:"uppercase" }}>Panel zarządzania</p>
        </div>
        <form onSubmit={submit}>
          <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Hasło</label>
          <input type="password" className="admin-input" value={pw} onChange={e=>{ setPw(e.target.value); setError(false); }}
            style={{ width:"100%", padding:"14px 16px", border:`1px solid ${error ? c.red : c.warm2}`, fontFamily:"Jost", fontSize:"15px", letterSpacing:"4px", background:c.cream, marginBottom:"8px", transition:"border-color 0.3s" }}
            placeholder="••••••••" autoFocus />
          {error && <p style={{ fontFamily:"Jost", fontSize:"12px", color:c.red, marginBottom:"12px" }}>Nieprawidłowe hasło</p>}
          <motion.button type="submit" whileHover={{ background:c.gold }}
            style={{ width:"100%", padding:"14px", background:c.charcoal, border:"none", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color:c.white, display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", marginTop:"8px", transition:"background 0.3s" }}>
            {loading ? <Loader2 size={14} className="spin" /> : null}
            {loading ? "Logowanie..." : "Zaloguj się"}
          </motion.button>
        </form>
        <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"#ccc", textAlign:"center", marginTop:"24px" }}>
          Demo hasło: <strong style={{ color:c.gold }}>lumina2024</strong>
        </p>
      </motion.div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   BOOKINGS TAB
───────────────────────────────────────────── */
function BookingsTab() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [updating, setUpdating] = useState(null);
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    const { data } = await _supabase.from("bookings").select("*").order("created_at", { ascending: false });
    setBookings(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const updateStatus = async (id, status) => {
    setUpdating(id);
    await _supabase.from("bookings").update({ status }).eq("id", id);
    setBookings(prev => prev.map(b => b.id === id ? { ...b, status } : b));
    if (selected?.id === id) setSelected(prev => ({ ...prev, status }));
    setUpdating(null);
  };

  const deleteBooking = async (id) => {
    if (!confirm("Usunąć tę rezerwację?")) return;
    await _supabase.from("bookings").delete().eq("id", id);
    setBookings(prev => prev.filter(b => b.id !== id));
    if (selected?.id === id) setSelected(null);
  };

  const filtered = bookings
    .filter(b => filter === "all" || b.status === filter)
    .filter(b => !search || b.name.toLowerCase().includes(search.toLowerCase()) || b.email.toLowerCase().includes(search.toLowerCase()));

  const counts = {
    all: bookings.length,
    pending: bookings.filter(b => b.status === "pending").length,
    confirmed: bookings.filter(b => b.status === "confirmed").length,
    rejected: bookings.filter(b => b.status === "rejected").length,
  };

  return (
    <div style={{ display:"grid", gridTemplateColumns: selected ? "1fr 380px" : "1fr", gap:"24px", height:"100%" }}>
      {/* List */}
      <div>
        <SectionHeader title="Rezerwacje" subtitle={`${counts.all} łącznie · ${counts.pending} oczekuje`}
          action={
            <button onClick={load} style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 16px", background:"transparent", border:`1px solid ${c.warm2}`, fontFamily:"Jost", fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:"#999", cursor:"pointer", transition:"all 0.3s" }}
              onMouseEnter={e=>{ e.currentTarget.style.borderColor=c.charcoal; e.currentTarget.style.color=c.charcoal; }}
              onMouseLeave={e=>{ e.currentTarget.style.borderColor=c.warm2; e.currentTarget.style.color="#999"; }}>
              <RefreshCw size={12} /> Odśwież
            </button>
          }
        />

        {/* Filters + Search */}
        <div style={{ display:"flex", gap:"12px", marginBottom:"20px", flexWrap:"wrap" }}>
          <div style={{ position:"relative", flex:1, minWidth:"200px" }}>
            <Search size={14} color="#ccc" style={{ position:"absolute", left:"12px", top:"50%", transform:"translateY(-50%)" }} />
            <input className="admin-input" value={search} onChange={e=>setSearch(e.target.value)}
              placeholder="Szukaj po nazwie lub emailu..." style={{ width:"100%", padding:"10px 12px 10px 36px", border:`1px solid ${c.warm2}`, fontFamily:"Jost", fontSize:"13px", background:c.white, transition:"border-color 0.3s" }} />
          </div>
          <div style={{ display:"flex", gap:"4px" }}>
            {[["all","Wszystkie"],["pending","Oczekuje"],["confirmed","Potwierdzone"],["rejected","Odrzucone"]].map(([val,label]) => (
              <button key={val} onClick={()=>setFilter(val)} style={{
                padding:"8px 14px", fontFamily:"Jost", fontWeight:400, fontSize:"11px", letterSpacing:"1px",
                border:"none", cursor:"pointer", transition:"all 0.2s",
                background: filter===val ? c.charcoal : c.cream,
                color: filter===val ? c.white : "#888",
              }}>{label} {counts[val] > 0 && <span style={{ marginLeft:"4px", opacity:0.6 }}>({counts[val]})</span>}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign:"center", padding:"60px", color:"#ccc" }}>
            <Loader2 size={24} color={c.gold} className="spin" style={{ margin:"0 auto" }} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:"center", padding:"60px", color:"#ccc" }}>
            <BookOpen size={32} style={{ margin:"0 auto 12px", opacity:0.3 }} />
            <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"14px" }}>Brak rezerwacji</p>
          </div>
        ) : (
          <div style={{ background:c.white, borderRadius:"4px", overflow:"hidden", boxShadow:"0 2px 12px rgba(0,0,0,0.04)" }}>
            {/* Header */}
            <div style={{ display:"grid", gridTemplateColumns:"2fr 2fr 1.2fr 1.2fr 1fr 80px", gap:"12px", padding:"12px 20px", background:c.cream, borderBottom:`1px solid ${c.warm2}` }}>
              {["Klient","Email","Data sesji","Typ","Status",""].map(h=>(
                <span key={h} style={{ fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"2px", textTransform:"uppercase", color:"#aaa" }}>{h}</span>
              ))}
            </div>
            {filtered.map((b, i) => (
              <div key={b.id} className="admin-row"
                style={{ display:"grid", gridTemplateColumns:"2fr 2fr 1.2fr 1.2fr 1fr 80px", gap:"12px", padding:"14px 20px", borderBottom:`1px solid ${c.warm}`, cursor:"pointer", background: selected?.id===b.id ? c.goldPale : "transparent", transition:"background 0.2s", alignItems:"center" }}
                onClick={()=>setSelected(selected?.id===b.id ? null : b)}
              >
                <span style={{ fontFamily:"Jost", fontWeight:400, fontSize:"13px", color:c.charcoal }}>{b.name}</span>
                <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"#888", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{b.email}</span>
                <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"#888" }}>{fmt(b.session_date)}</span>
                <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"#888" }}>{b.session_type || "—"}</span>
                <Badge status={b.status} />
                <div style={{ display:"flex", gap:"4px" }} onClick={e=>e.stopPropagation()}>
                  <button title="Usuń" onClick={()=>deleteBooking(b.id)}
                    style={{ width:"28px", height:"28px", display:"flex", alignItems:"center", justifyContent:"center", background:"transparent", border:"none", cursor:"pointer", borderRadius:"2px", transition:"background 0.2s" }}
                    onMouseEnter={e=>e.currentTarget.style.background=c.redPale}
                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                    <Trash2 size={13} color={c.red} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Detail panel */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity:0, x:24 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:24 }}
            style={{ background:c.white, borderRadius:"4px", padding:"32px", boxShadow:"0 2px 12px rgba(0,0,0,0.06)", height:"fit-content", position:"sticky", top:"0" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"28px" }}>
              <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"22px", fontWeight:300 }}>Szczegóły</h3>
              <button onClick={()=>setSelected(null)} style={{ background:"none", border:"none", cursor:"pointer", padding:"4px" }}>
                <X size={16} color="#ccc" />
              </button>
            </div>

            <div style={{ marginBottom:"28px" }}>
              <Badge status={selected.status} />
            </div>

            {[
              ["Klient", selected.name],
              ["Email", selected.email],
              ["Data sesji", fmt(selected.session_date)],
              ["Typ sesji", selected.session_type || "—"],
              ["Złożono", fmtFull(selected.created_at)],
            ].map(([l,v]) => (
              <div key={l} style={{ marginBottom:"16px", paddingBottom:"16px", borderBottom:`1px solid ${c.warm}` }}>
                <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"2px", textTransform:"uppercase", color:"#bbb", marginBottom:"4px" }}>{l}</p>
                <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"14px", color:c.charcoal }}>{v}</p>
              </div>
            ))}

            {selected.message && (
              <div style={{ marginBottom:"28px" }}>
                <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"2px", textTransform:"uppercase", color:"#bbb", marginBottom:"8px" }}>Wiadomość</p>
                <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#666", lineHeight:1.7, background:c.cream, padding:"14px", borderRadius:"4px" }}>{selected.message}</p>
              </div>
            )}

            <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"2px", textTransform:"uppercase", color:"#bbb", marginBottom:"10px" }}>Zmień status</p>
            <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
              {[["confirmed","Potwierdź","green"],["pending","Ustaw oczekującą","gold"],["rejected","Odrzuć","red"]].map(([s,l,col]) => (
                <motion.button key={s} onClick={()=>updateStatus(selected.id, s)}
                  disabled={selected.status===s || updating===selected.id}
                  style={{
                    padding:"10px 16px", border:`1px solid ${selected.status===s ? c[col] : c.warm2}`,
                    background: selected.status===s ? c[col+"Pale"] || c.goldPale : "transparent",
                    fontFamily:"Jost", fontWeight:400, fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase",
                    color: selected.status===s ? c[col] : "#888",
                    display:"flex", alignItems:"center", gap:"8px", cursor: selected.status===s ? "default" : "pointer",
                    transition:"all 0.2s", opacity: updating===selected.id ? 0.5 : 1
                  }}
                  whileHover={selected.status!==s ? { borderColor:c.charcoal, color:c.charcoal } : {}}>
                  {updating===selected.id ? <Loader2 size={12} className="spin" /> : null}
                  {l}
                  {selected.status===s && <Check size={11} style={{ marginLeft:"auto" }} />}
                </motion.button>
              ))}
            </div>

            <a href={`mailto:${selected.email}?subject=Lumina Studio — Twoja rezerwacja`}
              style={{ display:"flex", alignItems:"center", gap:"8px", marginTop:"20px", padding:"12px 16px", background:c.charcoal, color:c.white, textDecoration:"none", fontFamily:"Jost", fontWeight:400, fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", transition:"background 0.3s" }}
              onMouseEnter={e=>e.currentTarget.style.background=c.gold}
              onMouseLeave={e=>e.currentTarget.style.background=c.charcoal}>
              <Mail size={13} /> Napisz email
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SESSIONS TAB
───────────────────────────────────────────── */
function SessionsTab() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [selections, setSelections] = useState([]);
  const [photosLoading, setPhotosLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const fileRef = useRef(null);
  const [newSession, setNewSession] = useState({ code:"", client_name:"", session_date:"", max_selections:20 });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const sb = _supabase;
      if (!sb) { console.error("Supabase not initialized"); setLoading(false); return; }
      const { data, error } = await _supabase.from("client_sessions").select("*").order("id", { ascending:false });
      if (error) console.error("Sessions error:", error);
      setSessions(data || []);
    } catch(e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadSessions(); }, []);

  const loadPhotos = async (session) => {
    setSelected(session);
    setPhotosLoading(true);
    const { data: photoData } = await _supabase.from("session_photos").select("*").eq("session_id", session.id).order("display_order");
    const { data: selData } = await _supabase.from("photo_selections").select("photo_id").eq("session_id", session.id);
    setPhotos(photoData || []);
    setSelections((selData || []).map(s => s.photo_id));
    setPhotosLoading(false);
  };

  const deleteSession = async (id) => {
    if (!confirm("Usunąć sesję i wszystkie jej zdjęcia?")) return;
    await _supabase.from("client_sessions").delete().eq("id", id);
    setSessions(prev => prev.filter(s => s.id !== id));
    if (selected?.id === id) { setSelected(null); setPhotos([]); }
  };

  const deletePhoto = async (photoId) => {
    await _supabase.from("session_photos").delete().eq("id", photoId);
    setPhotos(prev => prev.filter(p => p.id !== photoId));
  };

  const addSession = async (e) => {
    e.preventDefault();
    if (!newSession.code || !newSession.client_name) { setAddError("Kod i nazwa klienta są wymagane"); return; }
    setAddLoading(true);
    const { error } = await _supabase.from("client_sessions").insert([{
      code: newSession.code.toUpperCase().trim(),
      client_name: newSession.client_name,
      session_date: newSession.session_date || null,
      max_selections: newSession.max_selections,
    }]);
    if (error) {
      setAddError(error.message.includes("unique") ? "Ten kod już istnieje" : error.message);
      setAddLoading(false);
      return;
    }
    setShowAdd(false);
    setNewSession({ code:"", client_name:"", session_date:"", max_selections:20 });
    setAddError("");
    loadSessions();
    setAddLoading(false);
  };

  // Upload zdjęć przez URL (bez Storage — działa bez dodatkowej konfiguracji)
  const addPhotoByUrl = async (url, filename) => {
    if (!selected) return;
    const { data, error } = await _supabase.from("session_photos").insert([{
      session_id: selected.id,
      url, filename: filename || url.split("/").pop(),
      display_order: photos.length + 1
    }]).select().single();
    if (!error && data) setPhotos(prev => [...prev, data]);
  };

  // Upload przez Supabase Storage
  const handleFileUpload = async (e) => {
    if (!selected) return;
    const files = Array.from(e.target.files);
    if (!files.length) return;
    setUploading(true);
    setUploadProgress(0);

    for (let i = 0; i < files.length; i++) {
      const originalFile = files[i];
      try {
        // Kompresuj przed uploadem — max 1920px, ~80% jakość JPEG
        const originalMB = (originalFile.size / 1024 / 1024).toFixed(1);
        const compressed = await compressImage(originalFile, { maxWidth:1920, maxHeight:1920, quality:0.82 });
        const compressedMB = (compressed.size / 1024 / 1024).toFixed(1);
        console.log(`📦 ${originalFile.name}: ${originalMB}MB → ${compressedMB}MB`);

        const path = `sessions/${selected.id}/${Date.now()}_${i}.jpg`;
        const { data: uploadData, error: uploadError } = await _supabase.storage
          .from("session-photos")
          .upload(path, compressed, { upsert: true, contentType: "image/jpeg" });

        if (uploadError) {
          console.warn("Storage error:", uploadError.message);
          continue;
        }

        const { data: { publicUrl } } = _supabase.storage.from("session-photos").getPublicUrl(path);
        await addPhotoByUrl(publicUrl, originalFile.name);
      } catch (err) {
        console.error(err);
      }
      setUploadProgress(Math.round(((i + 1) / files.length) * 100));
    }

    setUploading(false);
    setUploadProgress(0);
    if (fileRef.current) fileRef.current.value = "";
  };

  const [urlInput, setUrlInput] = useState("");
  const handleAddUrl = async () => {
    if (!urlInput.trim()) return;
    await addPhotoByUrl(urlInput.trim());
    setUrlInput("");
  };

  const inp = {
    width:"100%", padding:"12px 14px",
    border:`1px solid ${c.warm2}`, fontFamily:"Jost", fontSize:"13px",
    background:c.white, transition:"border-color 0.3s"
  };

  return (
    <div style={{ display:"grid", gridTemplateColumns: selected ? "300px 1fr" : "1fr", gap:"24px" }}>
      {/* Sessions list */}
      <div>
        <SectionHeader title="Sesje klientów" subtitle={`${sessions.length} sesji`}
          action={
            <button onClick={()=>setShowAdd(true)} style={{ display:"flex", alignItems:"center", gap:"6px", padding:"8px 16px", background:c.charcoal, border:"none", fontFamily:"Jost", fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:c.white, cursor:"pointer", transition:"background 0.3s" }}
              onMouseEnter={e=>e.currentTarget.style.background=c.gold}
              onMouseLeave={e=>e.currentTarget.style.background=c.charcoal}>
              <Plus size={13} /> Nowa sesja
            </button>
          }
        />

        {loading ? (
          <div style={{ textAlign:"center", padding:"40px" }}><Loader2 size={24} color={c.gold} className="spin" style={{ margin:"0 auto" }} /></div>
        ) : (
          <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
            {sessions.map(s => (
              <motion.div key={s.id} layout
                onClick={()=>selected?.id===s.id ? setSelected(null) : loadPhotos(s)}
                style={{
                  padding:"16px 20px", background: selected?.id===s.id ? c.goldPale : c.white,
                  borderRadius:"4px", cursor:"pointer",
                  border:`1px solid ${selected?.id===s.id ? c.gold : "transparent"}`,
                  boxShadow:"0 2px 8px rgba(0,0,0,0.04)", transition:"all 0.2s"
                }}
                whileHover={{ borderColor: c.warm2 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div>
                    <p style={{ fontFamily:"Jost", fontWeight:500, fontSize:"13px", color:c.charcoal, marginBottom:"4px" }}>{s.client_name}</p>
                    <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"#aaa" }}>{fmt(s.session_date)}</p>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:"8px" }}>
                    <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"13px", padding:"3px 10px", background:c.goldPale, color:c.gold, letterSpacing:"2px" }}>{s.code}</span>
                    <button onClick={e=>{ e.stopPropagation(); deleteSession(s.id); }} style={{ background:"none", border:"none", cursor:"pointer", padding:"2px" }}>
                      <Trash2 size={13} color="#ccc" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Photo manager */}
      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity:0, x:16 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:"24px" }}>
              <div>
                <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"28px", fontWeight:300 }}>{selected.client_name}</h2>
                <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#999", marginTop:"4px" }}>
                  {photos.length} zdjęć · {selections.length} wybranych do retuszu · max {selected.max_selections}
                </p>
              </div>
              <button onClick={()=>{ setSelected(null); setPhotos([]); setSelections([]); }}
                style={{ background:"none", border:"none", cursor:"pointer", padding:"4px" }}>
                <X size={18} color="#ccc" />
              </button>
            </div>

            {/* Upload section */}
            <div style={{ background:c.white, padding:"24px", borderRadius:"4px", marginBottom:"24px", boxShadow:"0 2px 12px rgba(0,0,0,0.04)" }}>
              <p style={{ fontFamily:"Jost", fontWeight:400, fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:"#aaa", marginBottom:"16px" }}>Dodaj zdjęcia</p>

              {/* File upload */}
              <div style={{ marginBottom:"16px" }}>
                <input ref={fileRef} type="file" accept="image/*" multiple onChange={handleFileUpload} style={{ display:"none" }} id="file-upload" />
                <label htmlFor="file-upload" style={{
                  display:"flex", alignItems:"center", gap:"10px", padding:"14px 20px",
                  border:`2px dashed ${c.warm2}`, borderRadius:"4px", cursor:"pointer",
                  fontFamily:"Jost", fontWeight:300, fontSize:"13px", color:"#999",
                  transition:"all 0.3s", justifyContent:"center"
                }}
                onMouseEnter={e=>{ e.currentTarget.style.borderColor=c.gold; e.currentTarget.style.color=c.gold; }}
                onMouseLeave={e=>{ e.currentTarget.style.borderColor=c.warm2; e.currentTarget.style.color="#999"; }}>
                  {uploading ? (
                    <><Loader2 size={16} className="spin" /> Uploading... {uploadProgress}%</>
                  ) : (
                    <><Upload size={16} /> Kliknij lub przeciągnij zdjęcia — auto-kompresja do ~400KB</>
                  )}
                </label>
              </div>

              {/* URL input */}
              <div style={{ display:"flex", gap:"8px" }}>
                <input className="admin-input" value={urlInput} onChange={e=>setUrlInput(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&handleAddUrl()}
                  placeholder="Lub wklej URL zdjęcia..."
                  style={{ ...inp, flex:1 }} />
                <button onClick={handleAddUrl}
                  style={{ padding:"12px 20px", background:c.charcoal, border:"none", fontFamily:"Jost", fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:c.white, cursor:"pointer", whiteSpace:"nowrap", transition:"background 0.3s" }}
                  onMouseEnter={e=>e.currentTarget.style.background=c.gold}
                  onMouseLeave={e=>e.currentTarget.style.background=c.charcoal}>
                  Dodaj
                </button>
              </div>
            </div>

            {/* Photos grid */}
            {photosLoading ? (
              <div style={{ textAlign:"center", padding:"40px" }}><Loader2 size={24} color={c.gold} className="spin" style={{ margin:"0 auto" }} /></div>
            ) : photos.length === 0 ? (
              <div style={{ textAlign:"center", padding:"60px", background:c.white, borderRadius:"4px", color:"#ccc" }}>
                <Image size={32} style={{ margin:"0 auto 12px", opacity:0.3 }} />
                <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"14px" }}>Brak zdjęć w tej sesji</p>
              </div>
            ) : (
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(160px,1fr))", gap:"12px" }}>
                {photos.map(photo => {
                  const isSelected = selections.includes(photo.id);
                  return (
                    <motion.div key={photo.id} layout
                      style={{ position:"relative", borderRadius:"4px", overflow:"hidden",
                        boxShadow: isSelected ? `0 0 0 2.5px ${c.gold}` : "0 2px 8px rgba(0,0,0,0.08)" }}>
                      <img src={photo.url} alt={photo.filename}
                        style={{ width:"100%", height:"140px", objectFit:"cover", display:"block" }} />

                      {/* Selected badge */}
                      {isSelected && (
                        <div style={{ position:"absolute", top:"8px", left:"8px", background:c.gold, borderRadius:"50%", width:"24px", height:"24px", display:"flex", alignItems:"center", justifyContent:"center" }}>
                          <Heart size={12} fill="white" color="white" />
                        </div>
                      )}

                      {/* Delete */}
                      <button onClick={()=>deletePhoto(photo.id)}
                        style={{ position:"absolute", top:"8px", right:"8px", width:"26px", height:"26px", background:"rgba(224,82,82,0.9)", border:"none", borderRadius:"50%", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <Trash2 size={11} color="white" />
                      </button>

                      <div style={{ padding:"8px 10px", background:c.cream }}>
                        <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", color:"#aaa", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{photo.filename || "Bez nazwy"}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Selections summary */}
            {selections.length > 0 && (
              <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}
                style={{ marginTop:"24px", padding:"20px 24px", background:c.charcoal, borderRadius:"4px", display:"flex", alignItems:"center", gap:"16px" }}>
                <Heart size={18} fill={c.gold} color={c.gold} />
                <div>
                  <p style={{ fontFamily:"Jost", fontWeight:400, fontSize:"13px", color:c.white }}>
                    Klient wybrał <strong style={{ color:c.goldLight }}>{selections.length} zdjęć</strong> do retuszu
                  </p>
                  <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"rgba(253,252,251,0.4)", marginTop:"2px" }}>
                    Zaznaczone żółtą ramką powyżej
                  </p>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add session modal */}
      <AnimatePresence>
        {showAdd && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, zIndex:200, background:"rgba(26,26,26,0.6)", backdropFilter:"blur(8px)", display:"flex", alignItems:"center", justifyContent:"center" }}
            onClick={()=>setShowAdd(false)}>
            <motion.div initial={{ scale:0.95, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ scale:0.95, opacity:0 }}
              onClick={e=>e.stopPropagation()}
              style={{ background:c.white, padding:"48px", width:"460px", borderRadius:"4px", boxShadow:"0 40px 80px rgba(0,0,0,0.2)" }}>
              <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"28px", fontWeight:300, marginBottom:"32px" }}>Nowa sesja</h3>
              <form onSubmit={addSession} style={{ display:"flex", flexDirection:"column", gap:"20px" }}>
                <div>
                  <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Kod sesji *</label>
                  <input className="admin-input" value={newSession.code} onChange={e=>setNewSession({...newSession,code:e.target.value.toUpperCase()})}
                    placeholder="np. KOWAL2024" style={inp} />
                </div>
                <div>
                  <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Nazwa klienta *</label>
                  <input className="admin-input" value={newSession.client_name} onChange={e=>setNewSession({...newSession,client_name:e.target.value})}
                    placeholder="np. Anna & Michał Kowalscy" style={inp} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"16px" }}>
                  <div>
                    <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Data sesji</label>
                    <input type="date" className="admin-input" value={newSession.session_date} onChange={e=>setNewSession({...newSession,session_date:e.target.value})} style={inp} />
                  </div>
                  <div>
                    <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Max wyborów</label>
                    <input type="number" className="admin-input" value={newSession.max_selections} onChange={e=>setNewSession({...newSession,max_selections:parseInt(e.target.value)})} style={inp} min={1} max={100} />
                  </div>
                </div>
                {addError && <p style={{ fontFamily:"Jost", fontSize:"12px", color:c.red }}>{addError}</p>}
                <div style={{ display:"flex", gap:"12px", justifyContent:"flex-end", marginTop:"8px" }}>
                  <button type="button" onClick={()=>setShowAdd(false)} style={{ padding:"12px 24px", background:"transparent", border:`1px solid ${c.warm2}`, fontFamily:"Jost", fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:"#999", cursor:"pointer" }}>Anuluj</button>
                  <motion.button type="submit" whileHover={{ background:c.gold }} disabled={addLoading}
                    style={{ padding:"12px 24px", background:c.charcoal, border:"none", fontFamily:"Jost", fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:c.white, display:"flex", alignItems:"center", gap:"8px", transition:"background 0.3s" }}>
                    {addLoading && <Loader2 size={12} className="spin" />}
                    Utwórz sesję
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────────────────────────────────────
   DASHBOARD TAB (overview)
───────────────────────────────────────────── */
function DashboardTab() {
  const [stats, setStats] = useState({ bookings:0, pending:0, sessions:0, photos:0, selections:0 });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [bRes, sRes, pRes, selRes] = await Promise.all([
        _supabase.from("bookings").select("id, status, name, email, session_type, created_at"),
        _supabase.from("client_sessions").select("id", { count:"exact" }),
        _supabase.from("session_photos").select("id", { count:"exact" }),
        _supabase.from("photo_selections").select("id", { count:"exact" }),
      ]);
      const bookings = bRes.data || [];
      setStats({
        bookings: bookings.length,
        pending: bookings.filter(b=>b.status==="pending").length,
        sessions: sRes.count || 0,
        photos: pRes.count || 0,
        selections: selRes.count || 0,
      });
      setRecentBookings(bookings.slice(0,5));
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div style={{ textAlign:"center", padding:"80px" }}><Loader2 size={28} color={c.gold} className="spin" style={{ margin:"0 auto" }} /></div>;

  return (
    <div>
      <SectionHeader title="Dashboard" subtitle="Przegląd wszystkich aktywności" />

      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"16px", marginBottom:"40px" }}>
        <Stat label="Wszystkie rezerwacje" value={stats.bookings} sub="łącznie" />
        <Stat label="Oczekuje odpowiedzi" value={stats.pending} color={stats.pending>0 ? c.gold : c.charcoal} sub={stats.pending > 0 ? "wymaga uwagi" : "wszystko ok"} />
        <Stat label="Sesje klientów" value={stats.sessions} sub="aktywnych" />
        <Stat label="Wybory do retuszu" value={stats.selections} color={c.blue} sub="zdjęć wybranych" />
      </div>

      <div style={{ background:c.white, borderRadius:"4px", padding:"32px", boxShadow:"0 2px 12px rgba(0,0,0,0.04)" }}>
        <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"22px", fontWeight:300, marginBottom:"24px" }}>Ostatnie rezerwacje</h3>
        {recentBookings.length === 0 ? (
          <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#ccc", textAlign:"center", padding:"32px" }}>Brak rezerwacji</p>
        ) : recentBookings.map(b => (
          <div key={b.id} className="admin-row" style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"14px 0", borderBottom:`1px solid ${c.warm}`, transition:"background 0.2s" }}>
            <div>
              <p style={{ fontFamily:"Jost", fontWeight:400, fontSize:"13px" }}>{b.name}</p>
              <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"#aaa" }}>{b.email} · {b.session_type || "—"}</p>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:"16px" }}>
              <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"#ccc" }}>{fmt(b.created_at)}</p>
              <Badge status={b.status} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN ADMIN PANEL
───────────────────────────────────────────── */
export default function AdminPanel({ onClose, supabaseClient }) {
  // Ustaw klienta NATYCHMIAST — przed jakimkolwiek renderem
  _supabase = supabaseClient;
  const [loggedIn, setLoggedIn] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [sbReady, setSbReady] = useState(!!supabaseClient);
  
  useEffect(() => {
    if (supabaseClient) { _supabase = supabaseClient; setSbReady(true); }
  }, [supabaseClient]);

  useEffect(() => { injectAdminStyles(); }, []);

  if (!sbReady) return <div style={{minHeight:"100vh",background:"#111",display:"flex",alignItems:"center",justifyContent:"center",color:"#666",fontFamily:"Jost"}}>Łączenie z bazą...</div>;
  if (!loggedIn) return <AdminLogin onLogin={()=>setLoggedIn(true)} />;

  const TABS = [
    { id:"dashboard", label:"Dashboard",    icon:Eye },
    { id:"bookings",  label:"Rezerwacje",   icon:BookOpen },
    { id:"sessions",  label:"Sesje",        icon:Users },
  ];

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      style={{ position:"fixed", inset:0, zIndex:800, display:"flex", fontFamily:"Jost", background:c.cream }}>

      {/* Sidebar */}
      <div style={{ width:"220px", background:c.sidebar, display:"flex", flexDirection:"column", flexShrink:0 }}>
        <div style={{ padding:"32px 24px 24px", borderBottom:"1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"17px", letterSpacing:"4px", color:c.white }}>
            LUMINA<span style={{ color:c.gold, margin:"0 5px", fontSize:"6px", verticalAlign:"middle" }}>◆</span>ADMIN
          </div>
          <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", color:"rgba(255,255,255,0.3)", letterSpacing:"2px", textTransform:"uppercase", marginTop:"4px" }}>Panel zarządzania</p>
        </div>

        <nav style={{ flex:1, padding:"16px 0" }}>
          {TABS.map(({ id, label, icon:Icon }) => (
            <button key={id} onClick={()=>setTab(id)} style={{
              width:"100%", display:"flex", alignItems:"center", gap:"12px",
              padding:"12px 24px", background: tab===id ? "rgba(184,150,110,0.12)" : "transparent",
              border:"none", borderLeft: tab===id ? `2px solid ${c.gold}` : "2px solid transparent",
              fontFamily:"Jost", fontWeight: tab===id ? 400 : 300, fontSize:"13px",
              color: tab===id ? c.gold : "rgba(255,255,255,0.45)",
              cursor:"pointer", textAlign:"left", transition:"all 0.2s"
            }}
            onMouseEnter={e=>{ if(tab!==id) e.currentTarget.style.color="rgba(255,255,255,0.8)"; }}
            onMouseLeave={e=>{ if(tab!==id) e.currentTarget.style.color="rgba(255,255,255,0.45)"; }}>
              <Icon size={15} /> {label}
            </button>
          ))}
        </nav>

        <div style={{ padding:"16px 24px", borderTop:"1px solid rgba(255,255,255,0.06)", display:"flex", flexDirection:"column", gap:"8px" }}>
          {onClose && (
            <button onClick={onClose} style={{ display:"flex", alignItems:"center", gap:"10px", padding:"10px 0", background:"none", border:"none", fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"rgba(255,255,255,0.3)", cursor:"pointer", transition:"color 0.2s" }}
              onMouseEnter={e=>e.currentTarget.style.color="rgba(255,255,255,0.7)"}
              onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.3)"}>
              <ArrowLeft size={13} /> Powrót do strony
            </button>
          )}
          <button onClick={()=>setLoggedIn(false)} style={{ display:"flex", alignItems:"center", gap:"10px", padding:"10px 0", background:"none", border:"none", fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"rgba(255,255,255,0.3)", cursor:"pointer", transition:"color 0.2s" }}
            onMouseEnter={e=>e.currentTarget.style.color=c.red}
            onMouseLeave={e=>e.currentTarget.style.color="rgba(255,255,255,0.3)"}>
            <LogOut size={13} /> Wyloguj
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="admin-scroll" style={{ flex:1, overflowY:"auto", padding:"40px 48px", background:c.cream }}>
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity:0, y:12 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }} transition={{ duration:0.25 }}>
            {tab === "dashboard" && <DashboardTab />}
            {tab === "bookings"  && <BookingsTab />}
            {tab === "sessions"  && <SessionsTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}