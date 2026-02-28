import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useScroll, useTransform, useInView, useSpring, useMotionValue } from "framer-motion";
import { Heart, X, ChevronDown, Camera, Mail, Calendar, ArrowLeft, Check, Search, Quote, ArrowRight, Instagram, Loader2, Shield } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import AdminPanel from "./AdminPanel";

/* ─────────────────────────────────────────────
   SUPABASE CONFIG
───────────────────────────────────────────── */
const SUPABASE_URL  = "https://ftjlkvyemvpobeosginu.supabase.co";
const SUPABASE_ANON = "sb_publishable_GrIcKNuLONSNXWpt4tBnEQ_bjhSwj3h";  // publishable key

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

/* ─────────────────────────────────────────────
   SUPABASE SQL — wklej to w Supabase > SQL Editor
   -----------------------------------------------

   -- 1. REZERWACJE
   create table bookings (
     id uuid primary key default gen_random_uuid(),
     created_at timestamptz default now(),
     name text not null,
     email text not null,
     session_date date,
     session_type text,
     message text,
     status text default 'pending'
   );

   -- 2. SESJE KLIENTÓW
   create table client_sessions (
     id uuid primary key default gen_random_uuid(),
     code text unique not null,
     client_name text not null,
     session_date date,
     max_selections int default 20
   );

   -- 3. ZDJĘCIA SESJI
   create table session_photos (
     id uuid primary key default gen_random_uuid(),
     session_id uuid references client_sessions(id) on delete cascade,
     url text not null,
     filename text,
     display_order int default 0
   );

   -- 4. WYBORY KLIENTA (serduszka)
   create table photo_selections (
     id uuid primary key default gen_random_uuid(),
     created_at timestamptz default now(),
     session_id uuid references client_sessions(id),
     photo_id uuid references session_photos(id),
     unique(session_id, photo_id)
   );

   -- 5. OPINIE
   create table testimonials (
     id uuid primary key default gen_random_uuid(),
     created_at timestamptz default now(),
     name text not null,
     role text,
     avatar_url text,
     text text not null,
     stars int default 5,
     visible bool default true
   );

   -- RLS (Row Level Security) — publiczny odczyt
   alter table testimonials enable row level security;
   create policy "public read" on testimonials for select using (visible = true);
   create policy "public insert bookings" on bookings for insert with check (true);
   create policy "public insert selections" on photo_selections for insert with check (true);
   create policy "public delete selections" on photo_selections for delete using (true);
   create policy "public read sessions" on client_sessions for select using (true);
   create policy "public read photos" on session_photos for select using (true);

   -- PRZYKŁADOWE DANE (opcjonalne seed)
   insert into testimonials (name, role, avatar_url, text, stars) values
   ('Aleksandra Wiśniewska', 'Panna młoda, maj 2024',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80',
    'Marta chwyciła każdy detal naszego ślubu w sposób, który dosłownie odebrał mi dech. Każde zdjęcie to osobna historia. Polecam z całego serca.', 5),
   ('Tomasz & Karolina Nowak', 'Sesja rodzinna, marzec 2024',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80',
    'Profesjonalizm na najwyższym poziomie. Nasza córeczka była nieśmiała, a Marta sprawiła że się rozluźniła. Zdjęcia wyglądają jak z okładki magazynu.', 5),
   ('Moda Concept Store', 'Kampania produktowa, 2024',
    'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=120&q=80',
    'Współpracujemy z Luminą przy każdej kolekcji. Wizja artystyczna, terminowość, dbałość o brand identity — to jest klasa, której szukaliśmy.', 5);

   insert into client_sessions (code, client_name, session_date) values
   ('SESJA2024', 'Karolina & Piotr', '2024-06-15'),
   ('PORTRET01', 'Anna Kowalska', '2024-09-03');

───────────────────────────────────────────── */

/* ─────────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────────── */
const injectStyles = () => {
  if (document.getElementById("lumina-styles")) return;
  const s = document.createElement("style");
  s.id = "lumina-styles";
  s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400;1,600&family=Jost:wght@200;300;400;500;600&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --cream: #F7F3EE; --warm: #EDE6DC; --warm2: #DDD3C5;
      --charcoal: #1A1A1A; --charcoal2: #2D2D2D;
      --gold: #B8966E; --gold-light: #D4B896; --gold-pale: #F0E6D8;
      --white: #FDFCFB;
    }
    html { scroll-behavior: smooth; }
    body { background: var(--white); color: var(--charcoal); font-family: 'Jost', sans-serif; overflow-x: hidden; cursor: none; }
    h1,h2,h3,h4,h5 { font-family: 'Cormorant Garamond', serif; }
    ::selection { background: var(--gold-pale); color: var(--charcoal); }
    ::-webkit-scrollbar { width: 4px; }
    ::-webkit-scrollbar-track { background: var(--cream); }
    ::-webkit-scrollbar-thumb { background: var(--gold); border-radius: 2px; }
    a, button, input, select, textarea, [data-hover] { cursor: none !important; }
    @media (max-width: 768px) {
      body { cursor: auto !important; }
      a, button, input, select, textarea, [data-hover] { cursor: auto !important; }
      .lumina-cursor { display: none !important; }
    }
    @keyframes grain {
      0%,100% { transform:translate(0,0) }
      10% { transform:translate(-2%,-3%) }
      20% { transform:translate(3%,2%) }
      30% { transform:translate(-1%,4%) }
      40% { transform:translate(4%,-1%) }
      50% { transform:translate(-3%,3%) }
      60% { transform:translate(2%,-4%) }
      70% { transform:translate(-4%,1%) }
      80% { transform:translate(1%,-2%) }
      90% { transform:translate(3%,4%) }
    }
    body::after {
      content: '';
      position: fixed; inset: 0; width: 100%; height: 100%;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E");
      opacity: 0.025; animation: grain 8s steps(10) infinite;
      pointer-events: none; z-index: 9998;
    }
  `;
  document.head.appendChild(s);
};

/* ─────────────────────────────────────────────
   TOKENS
───────────────────────────────────────────── */
const c = {
  cream:"#F7F3EE", warm:"#EDE6DC", warm2:"#DDD3C5",
  charcoal:"#1A1A1A", gold:"#B8966E", goldLight:"#D4B896", goldPale:"#F0E6D8",
  white:"#FDFCFB",
};

/* ─────────────────────────────────────────────
   FALLBACK DATA (gdy Supabase nie skonfigurowany)
───────────────────────────────────────────── */
const FALLBACK_TESTIMONIALS = [
  { id:1, name:"Aleksandra Wiśniewska", role:"Panna młoda, maj 2024", avatar_url:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80", text:"Marta chwyciła każdy detal naszego ślubu w sposób, który dosłownie odebrał mi dech. Każde zdjęcie to osobna historia.", stars:5 },
  { id:2, name:"Tomasz & Karolina Nowak", role:"Sesja rodzinna, marzec 2024", avatar_url:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80", text:"Profesjonalizm na najwyższym poziomie. Nasza córeczka była nieśmiała, a Marta sprawiła że się rozluźniła. Zdjęcia wyglądają jak z okładki magazynu.", stars:5 },
  { id:3, name:"Moda Concept Store", role:"Kampania produktowa, 2024", avatar_url:"https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=120&q=80", text:"Współpracujemy z Luminą przy każdej kolekcji. Wizja artystyczna, terminowość i dbałość o brand identity — to jest klasa której szukaliśmy.", stars:5 },
];

const GALLERY_IMAGES = [
  { id:1,  cat:"Śluby",      src:"https://images.unsplash.com/photo-1519741497674-611481863552?w=1200&q=85", pos:"center 30%" },
  { id:2,  cat:"Portrety",   src:"https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&q=85",  pos:"center 20%" },
  { id:3,  cat:"Portrety",   src:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&q=85",     pos:"center 15%" },
  { id:4,  cat:"Komercyjne", src:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=85",  pos:"center center" },
  { id:5,  cat:"Śluby",      src:"https://images.unsplash.com/photo-1606800052052-a08af7148866?w=1200&q=85", pos:"center 25%" },
  { id:6,  cat:"Komercyjne", src:"https://images.unsplash.com/photo-1554048612-b6a482bc67e5?w=800&q=85",     pos:"center 40%" },
  { id:7,  cat:"Portrety",   src:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=85",  pos:"center 15%" },
  { id:8,  cat:"Śluby",      src:"https://images.unsplash.com/photo-1537633552985-df8429e8048b?w=800&q=85",  pos:"center 20%" },
  { id:9,  cat:"Portrety",   src:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&q=85",  pos:"center 15%" },
  { id:10, cat:"Śluby",      src:"https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=1200&q=85", pos:"center 35%" },
];

const PRICING = [
  { name:"Essentials", price:"1 800", desc:"Idealne na początki", highlighted:false, features:["3h sesja plenerowa","100 gotowych zdjęć","Galeria online 30 dni","10 zdjęć retuszowanych","Dostawa 14 dni"] },
  { name:"Signature",  price:"3 500", desc:"Najpopularniejszy wybór", highlighted:true, features:["6h pełen dzień zdjęć","250 gotowych zdjęć","Galeria online 90 dni","30 zdjęć retuszowanych","Album premium 20×20","Dostawa 10 dni"] },
  { name:"Prestige",   price:"6 200", desc:"Bez kompromisów", highlighted:false, features:["Cały dzień bez limitu","Nielimitowane zdjęcia","Galeria bezterminowo","Pełny retusz wszystkich","Album 30×30 + pendrive","Next Day Edit"] },
];

/* ─────────────────────────────────────────────
   ANIMATION VARIANTS
───────────────────────────────────────────── */
const fadeUp = {
  hidden: { opacity:0, y:50 },
  visible: (i=0) => ({ opacity:1, y:0, transition:{ duration:0.9, delay:i*0.1, ease:[0.16,1,0.3,1] } })
};

/* ─────────────────────────────────────────────
   CUSTOM CURSOR — naprawiony
───────────────────────────────────────────── */
function CustomCursor() {
  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const [hovered, setHovered] = useState(false);
  const [clicking, setClicking] = useState(false);

  const springCfg = { stiffness: 600, damping: 45, mass: 0.5 };
  const cursorX = useSpring(mouseX, springCfg);
  const cursorY = useSpring(mouseY, springCfg);

  // Outer ring — slower follow
  const outerX = useSpring(mouseX, { stiffness: 150, damping: 25, mass: 0.8 });
  const outerY = useSpring(mouseY, { stiffness: 150, damping: 25, mass: 0.8 });

  useEffect(() => {
    const onMove = (e) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    const onDown = () => setClicking(true);
    const onUp   = () => setClicking(false);
    const onOver = (e) => {
      const el = e.target.closest("button,a,input,select,textarea,[data-hover],label");
      setHovered(!!el);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup",   onUp);
    window.addEventListener("mouseover", onOver);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup",   onUp);
      window.removeEventListener("mouseover", onOver);
    };
  }, [mouseX, mouseY]);

  return (
    <>
      {/* Outer ring */}
      <motion.div className="lumina-cursor"
        style={{
          position: "fixed", top: 0, left: 0,
          x: outerX, y: outerY,
          translateX: "-50%", translateY: "-50%",
          pointerEvents: "none", zIndex: 99999,
          width:  hovered ? "48px" : clicking ? "20px" : "32px",
          height: hovered ? "48px" : clicking ? "20px" : "32px",
          border: `1.5px solid ${hovered ? c.gold : "rgba(184,150,110,0.5)"}`,
          borderRadius: "50%",
          background: hovered ? "rgba(184,150,110,0.08)" : "transparent",
          transition: "width 0.3s, height 0.3s, border-color 0.3s, background 0.3s",
        }}
      />
      {/* Inner dot */}
      <motion.div className="lumina-cursor"
        style={{
          position: "fixed", top: 0, left: 0,
          x: cursorX, y: cursorY,
          translateX: "-50%", translateY: "-50%",
          pointerEvents: "none", zIndex: 100000,
          width:  clicking ? "3px" : "5px",
          height: clicking ? "3px" : "5px",
          background: c.gold,
          borderRadius: "50%",
          transition: "width 0.15s, height 0.15s",
        }}
      />
    </>
  );
}

/* ─────────────────────────────────────────────
   HOOKS
───────────────────────────────────────────── */
function useIsMobile() {
  const [mobile, setMobile] = useState(typeof window !== "undefined" ? window.innerWidth <= 768 : false);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth <= 768);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

/* ─────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────── */
function Navbar({ onPortal }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMobile = useIsMobile();
  const links = [["#portfolio","Portfolio"],["#about","O mnie"],["#pricing","Oferta"],["#contact","Kontakt"]];

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const bg = scrolled || menuOpen;

  return (
    <>
      <motion.nav initial={{ y:-80, opacity:0 }} animate={{ y:0, opacity:1 }}
        transition={{ duration:1, ease:[0.16,1,0.3,1] }}
        style={{
          position:"fixed", top:0, left:0, right:0, zIndex:200,
          padding: isMobile ? "16px 24px" : bg ? "14px 56px" : "28px 56px",
          background: bg ? "rgba(253,252,251,0.97)" : "transparent",
          backdropFilter: bg ? "blur(24px)" : "none",
          borderBottom: bg ? `1px solid rgba(184,150,110,0.12)` : "none",
          display:"flex", alignItems:"center", justifyContent:"space-between",
          transition:"all 0.5s cubic-bezier(0.16,1,0.3,1)"
        }}>
        <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize: isMobile?"17px":"19px", letterSpacing:"5px", fontWeight:400, color: bg ? c.charcoal : c.white }}>
          LUMINA<span style={{ color:c.gold, margin:"0 6px", fontSize:"6px", verticalAlign:"middle" }}>◆</span>STUDIO
        </div>

        {/* Desktop */}
        {!isMobile && (
          <div style={{ display:"flex", gap:"44px", alignItems:"center" }}>
            {links.map(([h,l]) => (
              <a key={h} href={h} data-hover style={{ fontFamily:"Jost", fontWeight:300, fontSize:"11px", letterSpacing:"3px", color: scrolled ? c.charcoal : "rgba(253,252,251,0.8)", textDecoration:"none", textTransform:"uppercase", transition:"color 0.3s" }}
                onMouseEnter={e=>e.target.style.color=c.gold}
                onMouseLeave={e=>e.target.style.color=scrolled?c.charcoal:"rgba(253,252,251,0.8)"}>{l}</a>
            ))}
            <button data-hover onClick={onPortal} style={{ padding:"10px 24px", background:"transparent", border:`1px solid ${scrolled?c.gold:"rgba(253,252,251,0.4)"}`, color:scrolled?c.gold:c.white, fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"3px", textTransform:"uppercase", transition:"all 0.3s" }}
              onMouseEnter={e=>{ e.currentTarget.style.background=c.gold; e.currentTarget.style.borderColor=c.gold; e.currentTarget.style.color=c.white; }}
              onMouseLeave={e=>{ e.currentTarget.style.background="transparent"; e.currentTarget.style.borderColor=scrolled?c.gold:"rgba(253,252,251,0.4)"; e.currentTarget.style.color=scrolled?c.gold:c.white; }}>
              Panel Klienta
            </button>
          </div>
        )}

        {/* Mobile hamburger */}
        {isMobile && (
          <button onClick={()=>setMenuOpen(v=>!v)} style={{ background:"none", border:"none", padding:"8px", display:"flex", flexDirection:"column", gap:"5px" }}>
            {[0,1,2].map(i=>(
              <motion.div key={i}
                animate={{ rotate: menuOpen?(i===0?45:i===2?-45:0):0, y: menuOpen?(i===0?7:i===2?-7:0):0, opacity: menuOpen&&i===1?0:1 }}
                style={{ width:"22px", height:"1.5px", background: bg?c.charcoal:c.white, transformOrigin:"center", display:"block" }}
              />
            ))}
          </button>
        )}
      </motion.nav>

      {/* Mobile menu fullscreen */}
      <AnimatePresence>
        {isMobile && menuOpen && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, zIndex:199, background:"rgba(253,252,251,0.98)", backdropFilter:"blur(20px)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"4px" }}>
            {links.map(([h,l],i)=>(
              <motion.a key={h} href={h} onClick={()=>setMenuOpen(false)}
                initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ delay:i*0.06 }}
                style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"38px", fontWeight:300, color:c.charcoal, textDecoration:"none", padding:"10px 0", letterSpacing:"2px" }}>{l}</motion.a>
            ))}
            <motion.button initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.28 }}
              onClick={()=>{ onPortal(); setMenuOpen(false); }}
              style={{ marginTop:"28px", padding:"14px 40px", background:c.charcoal, border:"none", fontFamily:"Jost", fontSize:"11px", letterSpacing:"3px", textTransform:"uppercase", color:c.white }}>
              Panel Klienta
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/* ─────────────────────────────────────────────
   HERO
───────────────────────────────────────────── */
function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target:ref, offset:["start start","end start"] });
  const bgY   = useTransform(scrollYProgress, [0,1], ["0%","25%"]);
  const textY = useTransform(scrollYProgress, [0,1], ["0%","35%"]);
  const op    = useTransform(scrollYProgress, [0,0.7], [1,0]);
  const [loaded, setLoaded] = useState(false);

  return (
    <section ref={ref} style={{ height:"100vh", position:"relative", overflow:"hidden", display:"flex", alignItems:"center", justifyContent:"center", background:c.charcoal }}>
      <motion.div style={{ position:"absolute", inset:"-15%", y:bgY, zIndex:0 }}>
        <img src="https://images.unsplash.com/photo-1519741497674-611481863552?w=1800&q=90"
          alt="" onLoad={()=>setLoaded(true)}
          style={{ width:"100%", height:"100%", objectFit:"cover", filter:"brightness(0.42)", display:"block" }} />
      </motion.div>
      <div style={{ position:"absolute", inset:0, zIndex:1, background:"linear-gradient(135deg,rgba(26,26,26,0.65) 0%,transparent 60%,rgba(26,26,26,0.35) 100%)" }} />
      <motion.div initial={{ scaleY:0 }} animate={{ scaleY: loaded?1:0 }} transition={{ duration:1.4, delay:0.8, ease:[0.16,1,0.3,1] }}
        style={{ position:"absolute", left:56, top:"50%", translateY:"-50%", transformOrigin:"top", width:"1px", height:"120px", background:`linear-gradient(to bottom, transparent, ${c.gold}, transparent)`, zIndex:2 }} />

      <motion.div style={{ y:textY, opacity:op, position:"relative", zIndex:3, padding:"0 56px", maxWidth:"1100px", width:"100%" }}>
        <motion.p variants={fadeUp} initial="hidden" animate={loaded?"visible":"hidden"} custom={0}
          style={{ fontFamily:"Jost", fontWeight:300, fontSize:"11px", letterSpacing:"6px", color:c.goldLight, textTransform:"uppercase", marginBottom:"32px" }}>
          Fotografia artystyczna · Warszawa · Od 2012
        </motion.p>
        <div style={{ overflow:"hidden", marginBottom:"8px" }}>
          <motion.h1 initial={{ y:120 }} animate={{ y:loaded?0:120 }} transition={{ duration:1.1, delay:0.3, ease:[0.16,1,0.3,1] }}
            style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(64px,11vw,140px)", color:c.white, fontWeight:300, lineHeight:0.9, letterSpacing:"-2px" }}>
            Każda chwila
          </motion.h1>
        </div>
        <div style={{ overflow:"hidden", marginBottom:"52px" }}>
          <motion.h1 initial={{ y:120 }} animate={{ y:loaded?0:120 }} transition={{ duration:1.1, delay:0.45, ease:[0.16,1,0.3,1] }}
            style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(64px,11vw,140px)", color:"transparent", fontWeight:600, lineHeight:0.9, letterSpacing:"-2px", fontStyle:"italic", WebkitTextStroke:`1px ${c.goldLight}` }}>
            zasługuje
          </motion.h1>
        </div>
        <motion.div variants={fadeUp} initial="hidden" animate={loaded?"visible":"hidden"} custom={3} style={{ display:"flex", gap:"20px", flexWrap:"wrap" }}>
          <a href="#contact" data-hover style={{
            padding:"16px 40px", background:c.gold, fontFamily:"Jost", fontWeight:400, fontSize:"11px",
            letterSpacing:"4px", textTransform:"uppercase", color:c.white, textDecoration:"none", transition:"all 0.4s", display:"inline-block"
          }}
          onMouseEnter={e=>{ e.currentTarget.style.background=c.white; e.currentTarget.style.color=c.charcoal; }}
          onMouseLeave={e=>{ e.currentTarget.style.background=c.gold; e.currentTarget.style.color=c.white; }}>
            Zarezerwuj sesję
          </a>
          <a href="#portfolio" data-hover style={{ display:"flex", alignItems:"center", gap:"12px", fontFamily:"Jost", fontWeight:300, fontSize:"11px", letterSpacing:"3px", textTransform:"uppercase", color:"rgba(253,252,251,0.7)", textDecoration:"none", transition:"color 0.3s" }}
          onMouseEnter={e=>e.currentTarget.style.color=c.goldLight}
          onMouseLeave={e=>e.currentTarget.style.color="rgba(253,252,251,0.7)"}>
            <div style={{ width:"32px", height:"1px", background:c.gold }} /> Zobacz portfolio
          </a>
        </motion.div>
      </motion.div>

      <motion.div variants={fadeUp} initial="hidden" animate={loaded?"visible":"hidden"} custom={4}
        style={{ position:"absolute", bottom:"48px", right:"56px", zIndex:3, display:"flex", gap:"48px" }}>
        {[["500+","Sesji"],["12","Lat"],["98%","Zadow."]].map(([n,l])=>(
          <div key={l} style={{ textAlign:"right" }}>
            <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"28px", color:c.white, fontWeight:300 }}>{n}</p>
            <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", letterSpacing:"3px", textTransform:"uppercase", color:"rgba(253,252,251,0.35)" }}>{l}</p>
          </div>
        ))}
      </motion.div>

      <motion.div initial={{ opacity:0 }} animate={{ opacity:loaded?0.6:0 }} transition={{ delay:2.5 }}
        style={{ position:"absolute", bottom:"44px", left:"56px", zIndex:3, display:"flex", alignItems:"center", gap:"10px" }}>
        <motion.div animate={{ y:[0,6,0] }} transition={{ repeat:Infinity, duration:2.5 }}>
          <ChevronDown size={16} color={c.goldLight} />
        </motion.div>
        <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", letterSpacing:"3px", textTransform:"uppercase", color:c.goldLight }}>Scroll</span>
      </motion.div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   FLOATING CTA
───────────────────────────────────────────── */
function FloatingCTA() {
  const [visible, setVisible] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    const fn = () => {
      const scrollY = window.scrollY;
      const winH = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      // Pokaż po 60% strony, ukryj gdy blisko stopki (ostatnie 300px)
      const nearBottom = scrollY + winH > docH - 300;
      setVisible(scrollY > winH * 0.6 && !nearBottom);
    };
    window.addEventListener("scroll", fn, { passive:true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.a href="#contact" data-hover
          initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:24 }}
          transition={{ duration:0.5, ease:[0.16,1,0.3,1] }}
          style={{
            position:"fixed",
            bottom: isMobile ? "20px" : "36px",
            right: isMobile ? "16px" : "36px",
            zIndex:400,
            display:"flex", alignItems:"center", gap:"12px",
            padding: isMobile ? "13px 20px" : "16px 28px",
            background:c.charcoal,
            color:c.white, textDecoration:"none",
            fontFamily:"Jost", fontWeight:400,
            fontSize: isMobile ? "9px" : "10px",
            letterSpacing:"4px", textTransform:"uppercase",
            boxShadow:"0 16px 48px rgba(26,26,26,0.3)",
            transition:"background 0.3s",
            maxWidth: isMobile ? "calc(100vw - 32px)" : "none",
          }}
          onMouseEnter={e=>e.currentTarget.style.background=c.gold}
          onMouseLeave={e=>e.currentTarget.style.background=c.charcoal}
        >
          <motion.div
            animate={{ scale:[1,1.15,1] }}
            transition={{ repeat:Infinity, duration:2.5 }}
            style={{ width:"7px", height:"7px", borderRadius:"50%", background:c.gold, flexShrink:0 }}
          />
          Zarezerwuj sesję
        </motion.a>
      )}
    </AnimatePresence>
  );
}

/* ─────────────────────────────────────────────
   GALLERY — Editorial Layout
───────────────────────────────────────────── */
const CATS = ["Wszystkie","Śluby","Portrety","Komercyjne"];

const GalleryImage = ({ img, style, onClick, index }) => (
  <motion.div
    variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true, amount:0.1 }} custom={index}
    data-hover onClick={onClick}
    style={{ position:"relative", overflow:"hidden", cursor:"pointer", display:"block", ...style }}
  >
    <img src={img.src} alt={img.cat}
      style={{ width:"100%", height:"100%", objectFit:"cover", objectPosition: img.pos || "center center", display:"block", position:"absolute", inset:0 }} />
    <motion.div initial={{ opacity:0 }} whileHover={{ opacity:1 }} transition={{ duration:0.4 }}
      style={{ position:"absolute", inset:0, background:"linear-gradient(to top, rgba(26,26,26,0.85) 0%, transparent 60%)", display:"flex", flexDirection:"column", justifyContent:"flex-end", padding:"24px", zIndex:1 }}>
      <motion.div initial={{ y:10, opacity:0 }} whileHover={{ y:0, opacity:1 }} transition={{ duration:0.35 }}>
        <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"9px", letterSpacing:"4px", color:c.goldLight, textTransform:"uppercase", marginBottom:"5px" }}>{img.cat}</p>
        <div style={{ width:"20px", height:"1px", background:c.gold }} />
      </motion.div>
    </motion.div>
  </motion.div>
);

function Gallery() {
  const [active, setActive] = useState("Wszystkie");
  const [lb, setLb] = useState(null);
  const filtered = active==="Wszystkie" ? GALLERY_IMAGES : GALLERY_IMAGES.filter(i=>i.cat===active);

  // Dla filtrowania — columns layout
  const isFiltered = active !== "Wszystkie";

  return (
    <section id="portfolio" style={{ background:c.cream, padding:"130px 0" }}>
      <div style={{ maxWidth:"1400px", margin:"0 auto", padding:"0 56px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:"72px", flexWrap:"wrap", gap:"32px" }}>
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}>
            <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"5px", textTransform:"uppercase", color:c.gold, marginBottom:"16px" }}>Portfolio</p>
            <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(40px,6vw,72px)", fontWeight:300, lineHeight:1 }}>
              Wybrane<br /><em style={{ fontStyle:"italic", fontWeight:400 }}>realizacje</em>
            </h2>
          </motion.div>
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={1} style={{ display:"flex", gap:"4px" }}>
            {CATS.map(cat=>(
              <button data-hover key={cat} onClick={()=>setActive(cat)} style={{
                padding:"10px 22px", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"3px",
                textTransform:"uppercase", border:"none",
                background: active===cat ? c.charcoal : "transparent",
                color: active===cat ? c.white : c.gold, transition:"all 0.3s"
              }}>{cat}</button>
            ))}
          </motion.div>
        </div>

        {/* EDITORIAL GRID — widoczny tylko dla "Wszystkie" */}
        {!isFiltered && (
          <div style={{ display:"flex", flexDirection:"column", gap:"12px" }}>

            {/* ROW 1: duże poziome (2/3) + 2x pionowe (1/3) */}
            <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:"12px", height:"500px" }}>
              <GalleryImage img={GALLERY_IMAGES[0]} style={{ height:"500px" }} index={0} onClick={()=>setLb(GALLERY_IMAGES[0])} />
              <div style={{ display:"flex", flexDirection:"column", gap:"12px", height:"500px" }}>
                <GalleryImage img={GALLERY_IMAGES[1]} style={{ height:"244px" }} index={1} onClick={()=>setLb(GALLERY_IMAGES[1])} />
                <GalleryImage img={GALLERY_IMAGES[2]} style={{ height:"244px" }} index={2} onClick={()=>setLb(GALLERY_IMAGES[2])} />
              </div>
            </div>

            {/* ROW 2: 3x równe */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"12px" }}>
              <GalleryImage img={GALLERY_IMAGES[3]} style={{ height:"340px" }} index={3} onClick={()=>setLb(GALLERY_IMAGES[3])} />
              <GalleryImage img={GALLERY_IMAGES[4]} style={{ height:"340px" }} index={4} onClick={()=>setLb(GALLERY_IMAGES[4])} />
              <GalleryImage img={GALLERY_IMAGES[5]} style={{ height:"340px" }} index={5} onClick={()=>setLb(GALLERY_IMAGES[5])} />
            </div>

            {/* ROW 3: 2x pionowe (1/3) + duże (2/3) */}
            <div style={{ display:"grid", gridTemplateColumns:"1fr 2fr", gap:"12px", height:"500px" }}>
              <div style={{ display:"flex", flexDirection:"column", gap:"12px", height:"500px" }}>
                <GalleryImage img={GALLERY_IMAGES[6]} style={{ height:"244px" }} index={6} onClick={()=>setLb(GALLERY_IMAGES[6])} />
                <GalleryImage img={GALLERY_IMAGES[7]} style={{ height:"244px" }} index={7} onClick={()=>setLb(GALLERY_IMAGES[7])} />
              </div>
              <GalleryImage img={GALLERY_IMAGES[8]} style={{ height:"500px" }} index={8} onClick={()=>setLb(GALLERY_IMAGES[8])} />
            </div>

            {/* ROW 4: panorama */}
            <GalleryImage img={GALLERY_IMAGES[9]} style={{ height:"300px", width:"100%" }} index={9} onClick={()=>setLb(GALLERY_IMAGES[9])} />

          </div>
        )}

        {/* COLUMNS LAYOUT — dla filtrowania po kategorii */}
        {isFiltered && (
          <div style={{ columns:"3 260px", columnGap:"12px" }}>
            <AnimatePresence mode="popLayout">
              {filtered.map((img,i)=>(
                <motion.div key={img.id} layout
                  variants={fadeUp} initial="hidden" animate="visible" exit={{ opacity:0, scale:0.95 }} custom={i}
                  data-hover onClick={()=>setLb(img)}
                  style={{ breakInside:"avoid", marginBottom:"12px", position:"relative", overflow:"hidden", aspectRatio:"4/5" }}
                >
                  <motion.img src={img.src} alt="" style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}
                    whileHover={{ scale:1.05 }} transition={{ duration:0.7, ease:[0.16,1,0.3,1] }} />
                  <motion.div initial={{ opacity:0 }} whileHover={{ opacity:1 }}
                    style={{ position:"absolute", inset:0, background:"linear-gradient(to top, rgba(26,26,26,0.8) 0%, transparent 55%)", display:"flex", flexDirection:"column", justifyContent:"flex-end", padding:"24px" }}>
                    <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"9px", letterSpacing:"4px", color:c.goldLight, textTransform:"uppercase" }}>{img.cat}</p>
                  </motion.div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} style={{ textAlign:"center", marginTop:"80px" }}>
          <a href="#contact" data-hover style={{ display:"inline-flex", alignItems:"center", gap:"14px", fontFamily:"Jost", fontWeight:400, fontSize:"11px", letterSpacing:"4px", textTransform:"uppercase", color:c.charcoal, textDecoration:"none", borderBottom:`1px solid ${c.gold}`, paddingBottom:"4px", transition:"color 0.3s" }}
          onMouseEnter={e=>e.currentTarget.style.color=c.gold}
          onMouseLeave={e=>e.currentTarget.style.color=c.charcoal}>
            Zapytaj o swoją sesję <ArrowRight size={13} />
          </a>
        </motion.div>
      </div>

      <AnimatePresence>
        {lb && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, zIndex:500, background:"rgba(26,26,26,0.96)", backdropFilter:"blur(32px)", display:"flex", alignItems:"center", justifyContent:"center", padding:"40px" }}
            onClick={()=>setLb(null)}>
            <motion.img initial={{ scale:0.9, opacity:0 }} animate={{ scale:1, opacity:1 }} exit={{ scale:0.9, opacity:0 }}
              transition={{ duration:0.5, ease:[0.16,1,0.3,1] }}
              src={lb.src?.replace("w=900","w=1400").replace("w=600","w=1000")}
              onClick={e=>e.stopPropagation()}
              style={{ maxWidth:"92vw", maxHeight:"88vh", objectFit:"contain", boxShadow:"0 40px 100px rgba(0,0,0,0.6)", display:"block" }} />
            <button data-hover onClick={()=>setLb(null)} style={{
              position:"fixed", top:"28px", right:"28px", background:"transparent",
              border:`1px solid rgba(184,150,110,0.35)`, borderRadius:"50%", width:"44px", height:"44px",
              display:"flex", alignItems:"center", justifyContent:"center", transition:"background 0.3s"
            }}
            onMouseEnter={e=>e.currentTarget.style.background=c.gold}
            onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <X size={17} color={c.white} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

/* ─────────────────────────────────────────────
   ABOUT
───────────────────────────────────────────── */
function About() {
  const ref = useRef(null);
  const inView = useInView(ref, { once:true, amount:0.2 });
  const isMobile = useIsMobile();
  return (
    <section id="about" ref={ref} style={{ background:c.white, padding:"clamp(60px,10vw,130px) clamp(20px,4vw,56px)", overflow:"hidden" }}>
      <div style={{ maxWidth:"1280px", margin:"0 auto", display:"grid", gridTemplateColumns:isMobile?"1fr":"1.1fr 1fr", gap:isMobile?"48px":"100px", alignItems:"center" }}>
        <div style={{ position:"relative" }}>
          <motion.div initial={{ clipPath:"inset(100% 0 0 0)" }} animate={{ clipPath:inView?"inset(0% 0 0 0)":"inset(100% 0 0 0)" }}
            transition={{ duration:1.2, ease:[0.16,1,0.3,1] }} style={{ position:"relative", overflow:"hidden" }}>
            <img src="https://images.unsplash.com/photo-1554048612-b6a482bc67e5?w=800&q=85" alt=""
              style={{ width:"100%", height:isMobile?"300px":"680px", objectFit:"cover", objectPosition:"center 30%", display:"block" }} />
            <div style={{ position:"absolute", inset:0, background:"linear-gradient(to bottom, transparent 60%, rgba(26,26,26,0.25) 100%)" }} />
          </motion.div>
          <motion.div initial={{ opacity:0, x:40 }} animate={{ opacity:inView?1:0, x:inView?0:40 }}
            transition={{ duration:0.9, delay:0.6, ease:[0.16,1,0.3,1] }}
            style={{ position:"absolute", bottom:isMobile?"12px":"-28px", right:isMobile?"12px":"-28px", background:c.charcoal, padding:isMobile?"18px 22px":"32px 36px", boxShadow:"0 24px 60px rgba(26,26,26,0.25)" }}>
            <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"48px", color:c.gold, fontWeight:300, lineHeight:1 }}>12+</p>
            <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color:"rgba(253,252,251,0.45)", marginTop:"6px" }}>Lat doświadczenia</p>
          </motion.div>
          <motion.div initial={{ scaleY:0 }} animate={{ scaleY:inView?1:0 }} transition={{ duration:0.8, delay:0.3 }}
            style={{ position:"absolute", top:0, left:"-24px", width:"1px", height:"100%", background:`linear-gradient(to bottom, ${c.gold}, transparent)`, transformOrigin:"top" }} />
        </div>
        <div>
          <motion.p variants={fadeUp} initial="hidden" animate={inView?"visible":"hidden"}
            style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"5px", textTransform:"uppercase", color:c.gold, marginBottom:"24px" }}>O mnie</motion.p>
          <motion.h2 variants={fadeUp} initial="hidden" animate={inView?"visible":"hidden"} custom={1}
            style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(40px,5vw,60px)", fontWeight:300, lineHeight:1.1, marginBottom:"32px" }}>
            Sztuka patrzenia<br /><em style={{ fontStyle:"italic", color:c.gold }}>inaczej</em>
          </motion.h2>
          <motion.div variants={fadeUp} initial="hidden" animate={inView?"visible":"hidden"} custom={2}
            style={{ width:"40px", height:"1px", background:c.gold, marginBottom:"32px" }} />
          {["Nazywam się Marta Wiśniewska. Od ponad dekady dokumentuję życie w jego najpiękniejszych chwilach — od wzruszających ślubów, przez intymne sesje portretowe, aż po wymagające projekty komercyjne.",
            "Wierzę, że najlepsze zdjęcia powstają wtedy, gdy człowiek zapomina o aparacie. Moją rolą jest stworzyć przestrzeń, w której możesz być w pełni sobą — resztą zajmę się ja."].map((t,i)=>(
            <motion.p key={i} variants={fadeUp} initial="hidden" animate={inView?"visible":"hidden"} custom={3+i}
              style={{ fontFamily:"Jost", fontWeight:200, fontSize:"15px", lineHeight:2, color:"#666", marginBottom:"24px" }}>{t}</motion.p>
          ))}
          <motion.div variants={fadeUp} initial="hidden" animate={inView?"visible":"hidden"} custom={5}
            style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:"32px", margin:"48px 0 56px", paddingTop:"40px", borderTop:`1px solid ${c.warm2}` }}>
            {[["500+","Sesji"],["98%","Zadow."],["45+","Nagród"]].map(([n,l])=>(
              <div key={l}>
                <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"40px", color:c.gold, fontWeight:300 }}>{n}</p>
                <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginTop:"4px" }}>{l}</p>
              </div>
            ))}
          </motion.div>
          <motion.div variants={fadeUp} initial="hidden" animate={inView?"visible":"hidden"} custom={6} style={{ display:"flex", gap:"16px" }}>
            <button data-hover style={{ padding:"14px 36px", background:c.charcoal, border:"none", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color:c.white, transition:"background 0.4s" }}
              onMouseEnter={e=>e.currentTarget.style.background=c.gold}
              onMouseLeave={e=>e.currentTarget.style.background=c.charcoal}>
              Moja historia
            </button>
            <a href="https://instagram.com" data-hover style={{ padding:"14px 20px", border:`1px solid ${c.warm2}`, display:"flex", alignItems:"center", gap:"8px", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"3px", color:c.charcoal, textDecoration:"none", transition:"all 0.3s" }}
              onMouseEnter={e=>{ e.currentTarget.style.borderColor=c.gold; e.currentTarget.style.color=c.gold; }}
              onMouseLeave={e=>{ e.currentTarget.style.borderColor=c.warm2; e.currentTarget.style.color=c.charcoal; }}>
              <Instagram size={14} /> @lumina.studio
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   TESTIMONIALS — z Supabase
───────────────────────────────────────────── */
function Testimonials() {
  const [list, setList] = useState(FALLBACK_TESTIMONIALS);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from("testimonials")
          .select("*")
          .eq("visible", true)
          .order("created_at", { ascending: false });
        if (!error && data?.length > 0) setList(data);
      } catch { /* używamy fallback */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  return (
    <section style={{ background:c.charcoal, padding:"130px 56px", position:"relative", overflow:"hidden" }}>
      <div style={{ position:"absolute", inset:0, opacity:0.04, backgroundImage:`radial-gradient(${c.gold} 1px, transparent 1px)`, backgroundSize:"40px 40px" }} />
      <div style={{ maxWidth:"860px", margin:"0 auto", position:"relative", zIndex:1, textAlign:"center" }}>
        <motion.p variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}
          style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"5px", textTransform:"uppercase", color:c.gold, marginBottom:"16px" }}>Opinie</motion.p>
        <motion.h2 variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={1}
          style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(36px,5vw,60px)", fontWeight:300, color:c.white, marginBottom:"80px" }}>
          Co mówią <em style={{ fontStyle:"italic", color:c.goldLight }}>klienci</em>
        </motion.h2>

        {loading ? (
          <Loader2 size={24} color={c.gold} style={{ margin:"40px auto", display:"block", animation:"spin 1s linear infinite" }} />
        ) : (
          <>
            <AnimatePresence mode="wait">
              <motion.div key={active} initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-20 }} transition={{ duration:0.5 }}>
                <Quote size={28} color={c.gold} style={{ margin:"0 auto 28px", opacity:0.5 }} />
                <p style={{ fontFamily:"'Cormorant Garamond',serif", fontWeight:300, fontStyle:"italic", fontSize:"clamp(18px,2.5vw,24px)", color:"rgba(253,252,251,0.85)", lineHeight:1.75, marginBottom:"48px" }}>
                  "{list[active]?.text}"
                </p>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:"16px" }}>
                  <img src={list[active]?.avatar_url} alt=""
                    style={{ width:"50px", height:"50px", borderRadius:"50%", objectFit:"cover", border:`2px solid ${c.gold}` }} />
                  <div style={{ textAlign:"left" }}>
                    <p style={{ fontFamily:"Jost", fontWeight:400, fontSize:"14px", color:c.white }}>{list[active]?.name}</p>
                    <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:c.gold }}>{list[active]?.role}</p>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
            <div style={{ display:"flex", gap:"10px", justifyContent:"center", marginTop:"52px" }}>
              {list.map((_,i) => (
                <button data-hover key={i} onClick={()=>setActive(i)} style={{
                  width: active===i ? "32px" : "8px", height:"8px",
                  background: active===i ? c.gold : "rgba(184,150,110,0.3)",
                  border:"none", borderRadius:"4px", transition:"all 0.4s"
                }} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   PRICING
───────────────────────────────────────────── */
function Pricing() {
  const isMobile = useIsMobile();
  return (
    <section id="pricing" style={{ background:c.cream, padding:"clamp(60px,10vw,130px) clamp(20px,4vw,56px)" }}>
      <div style={{ maxWidth:"1200px", margin:"0 auto" }}>
        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} style={{ textAlign:"center", marginBottom:"clamp(40px,6vw,80px)" }}>
          <p style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"5px", textTransform:"uppercase", color:c.gold, marginBottom:"16px" }}>Oferta</p>
          <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(40px,5vw,64px)", fontWeight:300, lineHeight:1.1 }}>
            Inwestycja w <em style={{ fontStyle:"italic", color:c.gold }}>wspomnienia</em>
          </h2>
        </motion.div>
        <div style={{ display:"grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3,1fr)", gap:"24px", alignItems:"stretch" }}>
          {PRICING.map((pkg,i)=>(
            <motion.div key={pkg.name} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={i}
              whileHover={{ y: isMobile ? -4 : pkg.highlighted ? -18 : -6 }}
              style={{ background: pkg.highlighted ? c.charcoal : c.white, padding:"52px 40px", position:"relative",
                boxShadow: pkg.highlighted ? "0 40px 80px rgba(26,26,26,0.2)" : "0 4px 24px rgba(26,26,26,0.05)",
                transform: (!isMobile && pkg.highlighted) ? "translateY(-12px)" : "none" }}>
              {pkg.highlighted && (
                <div style={{ position:"absolute", top:"-1px", left:"50%", transform:"translateX(-50%)", background:c.gold, padding:"6px 20px", fontFamily:"Jost", fontWeight:400, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:c.white }}>Najpopularniejszy</div>
              )}
              <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color: pkg.highlighted ? c.goldLight : c.gold, marginBottom:"12px" }}>{pkg.name}</p>
              <div style={{ display:"flex", alignItems:"baseline", gap:"4px", marginBottom:"8px" }}>
                <span style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"52px", fontWeight:300, color: pkg.highlighted ? c.white : c.charcoal, lineHeight:1 }}>{pkg.price}</span>
                <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color: pkg.highlighted ? "rgba(253,252,251,0.4)" : "#aaa" }}>PLN</span>
              </div>
              <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color: pkg.highlighted ? "rgba(253,252,251,0.45)" : "#aaa", marginBottom:"40px" }}>{pkg.desc}</p>
              <div style={{ borderTop:`1px solid ${pkg.highlighted ? "rgba(253,252,251,0.08)" : c.warm2}`, paddingTop:"32px", marginBottom:"40px" }}>
                {pkg.features.map(f=>(
                  <div key={f} style={{ display:"flex", alignItems:"center", gap:"12px", marginBottom:"16px" }}>
                    <div style={{ width:"16px", height:"16px", background: pkg.highlighted ? "rgba(184,150,110,0.15)" : c.goldPale, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                      <Check size={9} color={c.gold} strokeWidth={3} />
                    </div>
                    <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color: pkg.highlighted ? "rgba(253,252,251,0.7)" : "#666" }}>{f}</span>
                  </div>
                ))}
              </div>
              <a href="#contact" data-hover style={{
                display:"block", width:"100%", padding:"14px", textAlign:"center",
                background: pkg.highlighted ? c.gold : "transparent",
                border: pkg.highlighted ? "none" : `1px solid ${c.warm2}`,
                fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"3px", textTransform:"uppercase",
                color: pkg.highlighted ? c.white : c.charcoal, textDecoration:"none", transition:"all 0.3s"
              }}
              onMouseEnter={e=>{ if(pkg.highlighted){ e.currentTarget.style.background=c.white; e.currentTarget.style.color=c.charcoal; } else { e.currentTarget.style.background=c.charcoal; e.currentTarget.style.borderColor=c.charcoal; e.currentTarget.style.color=c.white; } }}
              onMouseLeave={e=>{ if(pkg.highlighted){ e.currentTarget.style.background=c.gold; e.currentTarget.style.color=c.white; } else { e.currentTarget.style.background="transparent"; e.currentTarget.style.borderColor=c.warm2; e.currentTarget.style.color=c.charcoal; } }}>
                Wybierz pakiet
              </a>
            </motion.div>
          ))}
        </div>
        <motion.p variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}
          style={{ textAlign:"center", fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#aaa", marginTop:"36px" }}>
          Ceny zawierają VAT · Możliwa płatność ratalna · Każda sesja konfigurowana indywidualnie
        </motion.p>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   CONTACT — zapis do Supabase
───────────────────────────────────────────── */
function Contact() {
  const isMobile = useIsMobile();
  const [form, setForm] = useState({ name:"", email:"", session_date:"", session_type:"", message:"" });
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const inp = { width:"100%", padding:"16px 0", background:"transparent", border:"none", borderBottom:`1px solid ${c.warm2}`, fontFamily:"Jost", fontWeight:200, fontSize:"14px", color:c.charcoal, outline:"none", transition:"border-color 0.3s" };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("loading");
    try {
      const { error } = await supabase.from("bookings").insert([{
        name: form.name,
        email: form.email,
        session_date: form.session_date || null,
        session_type: form.session_type,
        message: form.message,
        status: "pending"
      }]);
      if (error) throw error;
      setStatus("success");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  return (
    <section id="contact" style={{ background:c.white, padding:"clamp(60px,10vw,130px) clamp(20px,4vw,56px)" }}>
      <div style={{ maxWidth:"1100px", margin:"0 auto", display:"grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1.4fr", gap:"clamp(48px,6vw,100px)", alignItems:"start" }}>
        <div>
          <motion.p variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }}
            style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"5px", textTransform:"uppercase", color:c.gold, marginBottom:"24px" }}>Kontakt</motion.p>
          <motion.h2 variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={1}
            style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"clamp(36px,5vw,56px)", fontWeight:300, lineHeight:1.1, marginBottom:"40px" }}>
            Stwórzmy coś<br /><em style={{ fontStyle:"italic", color:c.gold }}>wyjątkowego</em>
          </motion.h2>
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={2}
            style={{ width:"40px", height:"1px", background:c.gold, marginBottom:"40px" }} />
          {[["📍","Warszawa, Polska"],["✉️","marta@luminastudio.pl"],["📞","+48 600 123 456"]].map(([ico,val],i)=>(
            <motion.div key={val} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={3+i}
              style={{ display:"flex", gap:"16px", alignItems:"center", marginBottom:"20px" }}>
              <span>{ico}</span>
              <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"14px", color:"#666" }}>{val}</span>
            </motion.div>
          ))}
          <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={6}
            style={{ display:"flex", gap:"20px", marginTop:"48px" }}>
            {["Instagram","Pinterest","Facebook"].map(s=>(
              <a key={s} href="#" data-hover style={{ fontFamily:"Jost", fontWeight:300, fontSize:"10px", letterSpacing:"3px", textTransform:"uppercase", color:"#bbb", textDecoration:"none", transition:"color 0.3s" }}
                onMouseEnter={e=>e.target.style.color=c.gold}
                onMouseLeave={e=>e.target.style.color="#bbb"}>{s}</a>
            ))}
          </motion.div>
        </div>

        <motion.div variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once:true }} custom={1}>
          <AnimatePresence mode="wait">
            {status==="success" ? (
              <motion.div key="ok" initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} style={{ textAlign:"center", padding:"80px 0" }}>
                <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ type:"spring", stiffness:200, delay:0.2 }}
                  style={{ width:"72px", height:"72px", background:c.goldPale, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 24px" }}>
                  <Check size={28} color={c.gold} />
                </motion.div>
                <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"32px", fontWeight:300, marginBottom:"12px" }}>Wiadomość wysłana!</h3>
                <p style={{ fontFamily:"Jost", fontWeight:200, color:"#888", fontSize:"14px", lineHeight:1.8 }}>Rezerwacja trafiła do bazy. Odpiszę w ciągu 24 godzin.</p>
              </motion.div>
            ) : (
              <motion.form key="form" onSubmit={handleSubmit} style={{ display:"flex", flexDirection:"column", gap:"28px" }}>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:"28px" }}>
                  {[["name","Imię i nazwisko","Anna Kowalska","text"],["email","Email","anna@email.com","email"]].map(([f,l,p,t])=>(
                    <div key={f}>
                      <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>{l}</label>
                      <input type={t} required style={inp} placeholder={p} value={form[f]} onChange={e=>setForm({...form,[f]:e.target.value})}
                        onFocus={e=>e.target.style.borderBottomColor=c.gold}
                        onBlur={e=>e.target.style.borderBottomColor=c.warm2} />
                    </div>
                  ))}
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:"28px" }}>
                  <div>
                    <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Preferowana data</label>
                    <input type="date" style={inp} value={form.session_date} onChange={e=>setForm({...form,session_date:e.target.value})}
                      onFocus={e=>e.target.style.borderBottomColor=c.gold}
                      onBlur={e=>e.target.style.borderBottomColor=c.warm2} />
                  </div>
                  <div>
                    <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Typ sesji</label>
                    <select style={{ ...inp, appearance:"none" }} value={form.session_type} onChange={e=>setForm({...form,session_type:e.target.value})}
                      onFocus={e=>e.target.style.borderBottomColor=c.gold}
                      onBlur={e=>e.target.style.borderBottomColor=c.warm2}>
                      <option value="">Wybierz...</option>
                      <option>Sesja ślubna</option>
                      <option>Portret</option>
                      <option>Sesja komercyjna</option>
                      <option>Sesja ciążowa</option>
                      <option>Inne</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"3px", textTransform:"uppercase", color:"#aaa", marginBottom:"8px" }}>Opowiedz mi o swoich marzeniach</label>
                  <textarea style={{ ...inp, height:"120px", resize:"none" }} placeholder="Opisz wymarzoną sesję..."
                    value={form.message} onChange={e=>setForm({...form,message:e.target.value})}
                    onFocus={e=>e.target.style.borderBottomColor=c.gold}
                    onBlur={e=>e.target.style.borderBottomColor=c.warm2} />
                </div>
                {status==="error" && (
                  <p style={{ fontFamily:"Jost", fontSize:"12px", color:"#b85f5f" }}>Coś poszło nie tak. Sprawdź konfigurację Supabase.</p>
                )}
                <motion.button type="submit" data-hover disabled={status==="loading"}
                  style={{ alignSelf:"flex-start", padding:"16px 48px", background: status==="loading" ? c.warm2 : c.charcoal, border:"none", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color:c.white, display:"flex", alignItems:"center", gap:"10px", transition:"background 0.4s" }}
                  whileHover={{ background: status!=="loading" ? c.gold : c.warm2 }}>
                  {status==="loading" && <Loader2 size={14} style={{ animation:"spin 1s linear infinite" }} />}
                  {status==="loading" ? "Wysyłanie..." : "Wyślij zapytanie"}
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   CLIENT PORTAL — z Supabase
───────────────────────────────────────────── */
function ClientPortal({ onClose }) {
  const [code, setCode]       = useState("");
  const [session, setSession] = useState(null);
  const [photos, setPhotos]   = useState([]);
  const [favs, setFavs]       = useState(new Set());
  const [lb, setLb]           = useState(null);
  const [error, setError]     = useState("");
  const [loginLoading, setLoginLoading]   = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitted, setSubmitted]         = useState(false);

  const login = async () => {
    if (!code.trim()) return;
    setLoginLoading(true);
    setError("");
    try {
      const { data, error } = await supabase
        .from("client_sessions")
        .select("*, session_photos(*)")
        .eq("code", code.toUpperCase().trim())
        .single();
      if (error || !data) { setError("Nie znaleziono sesji. Sprawdź kod i spróbuj ponownie."); return; }
      setSession(data);
      setPhotos(data.session_photos?.sort((a,b)=>a.display_order-b.display_order) || []);
    } catch { setError("Błąd połączenia. Sprawdź konfigurację Supabase."); }
    finally { setLoginLoading(false); }
  };

  const toggleFav = (photoId) => {
    setFavs(prev => {
      const next = new Set(prev);
      next.has(photoId) ? next.delete(photoId) : next.add(photoId);
      return next;
    });
  };

  const submitSelections = async () => {
    if (!session || favs.size === 0) return;
    setSubmitLoading(true);
    try {
      // Usuń poprzednie wybory
      await supabase.from("photo_selections").delete().eq("session_id", session.id);
      // Wstaw nowe
      const rows = [...favs].map(photo_id => ({ session_id: session.id, photo_id }));
      const { error } = await supabase.from("photo_selections").insert(rows);
      if (error) throw error;
      setSubmitted(true);
    } catch (err) {
      console.error(err);
      alert("Błąd zapisu. Spróbuj ponownie.");
    } finally { setSubmitLoading(false); }
  };

  // Fallback — mock photos gdy nie ma Supabase
  const MOCK_PHOTOS = [
    { id:"m1", url:"https://images.unsplash.com/photo-1519741497674-611481863552?w=700&q=80", filename:"DSC_001" },
    { id:"m2", url:"https://images.unsplash.com/photo-1606800052052-a08af7148866?w=700&q=80", filename:"DSC_002" },
    { id:"m3", url:"https://images.unsplash.com/photo-1537633552985-df8429e8048b?w=700&q=80", filename:"DSC_003" },
    { id:"m4", url:"https://images.unsplash.com/photo-1511285560929-80b456fea0bc?w=700&q=80", filename:"DSC_004" },
    { id:"m5", url:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=700&q=80", filename:"DSC_005" },
    { id:"m6", url:"https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=700&q=80", filename:"DSC_006" },
  ];
  const MOCK_SESSION = { id:"mock", client_name:"Demo — Karolina & Piotr", session_date:"2024-06-15", max_selections:20 };

  const useMock = SUPABASE_URL === "TWOJ_SUPABASE_URL";

  const loginMock = () => {
    const mockCodes = ["SESJA2024","PORTRET01"];
    if (mockCodes.includes(code.toUpperCase().trim())) {
      setSession(MOCK_SESSION);
      setPhotos(MOCK_PHOTOS);
      setError("");
    } else {
      setError("Nie znaleziono sesji. Demo: SESJA2024 lub PORTRET01");
    }
    setLoginLoading(false);
  };

  const handleLogin = () => {
    setLoginLoading(true);
    setError("");
    if (useMock) { setTimeout(loginMock, 400); }
    else login();
  };

  const displayPhotos = photos;
  const maxSel = session?.max_selections || 20;

  return (
    <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
      style={{ position:"fixed", inset:0, zIndex:600, background:c.white, overflowY:"auto" }}>

      {/* Top bar */}
      <div style={{ position:"sticky", top:0, background:"rgba(253,252,251,0.96)", backdropFilter:"blur(20px)", borderBottom:`1px solid ${c.warm}`, padding:"18px 56px", display:"flex", alignItems:"center", justifyContent:"space-between", zIndex:10 }}>
        <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"18px", letterSpacing:"5px", fontWeight:300 }}>
          LUMINA<span style={{ color:c.gold, margin:"0 6px", fontSize:"7px", verticalAlign:"middle" }}>◆</span>Panel Klienta
        </div>
        {session && favs.size > 0 && (
          <motion.div initial={{ scale:0 }} animate={{ scale:1 }}
            style={{ display:"flex", alignItems:"center", gap:"10px", padding:"8px 20px", background:c.goldPale }}>
            <Heart size={13} fill={c.gold} color={c.gold} />
            <span style={{ fontFamily:"Jost", fontSize:"12px", fontWeight:400 }}>{favs.size} / {maxSel} wybranych</span>
          </motion.div>
        )}
        <button data-hover onClick={onClose} style={{ display:"flex", alignItems:"center", gap:"8px", background:"none", border:`1px solid ${c.warm2}`, padding:"8px 20px", fontFamily:"Jost", fontSize:"11px", letterSpacing:"2px", textTransform:"uppercase", color:c.charcoal, transition:"border-color 0.3s" }}
          onMouseEnter={e=>e.currentTarget.style.borderColor=c.charcoal}
          onMouseLeave={e=>e.currentTarget.style.borderColor=c.warm2}>
          <ArrowLeft size={13} /> Powrót
        </button>
      </div>

      <div style={{ padding:"72px 56px", maxWidth:"1280px", margin:"0 auto" }}>
        {!session ? (
          /* LOGIN */
          <motion.div initial={{ opacity:0, y:32 }} animate={{ opacity:1, y:0 }} style={{ maxWidth:"400px", margin:"60px auto" }}>
            <div style={{ textAlign:"center", marginBottom:"56px" }}>
              <div style={{ width:"64px", height:"64px", background:c.goldPale, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 24px" }}>
                <Camera size={24} color={c.gold} />
              </div>
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"40px", fontWeight:300, marginBottom:"12px" }}>
                Twoja <em style={{ fontStyle:"italic", color:c.gold }}>galeria</em>
              </h2>
              <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"14px", color:"#888", lineHeight:1.8 }}>Wprowadź kod sesji otrzymany od fotografa</p>
            </div>

            <div style={{ background:c.cream, padding:"48px 40px" }}>
              <label style={{ display:"block", fontFamily:"Jost", fontWeight:300, fontSize:"9px", letterSpacing:"4px", textTransform:"uppercase", color:"#aaa", marginBottom:"12px", textAlign:"center" }}>Kod Sesji</label>
              <input style={{ width:"100%", padding:"18px", textAlign:"center", letterSpacing:"6px", fontSize:"18px", fontFamily:"Jost", fontWeight:400, textTransform:"uppercase", background:c.white, border:`1px solid ${c.warm2}`, outline:"none", transition:"border-color 0.3s", marginBottom:"16px" }}
                placeholder="XXXXXXXX" value={code} onChange={e=>setCode(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&handleLogin()}
                onFocus={e=>e.target.style.borderColor=c.gold}
                onBlur={e=>e.target.style.borderColor=c.warm2} />
              <AnimatePresence>
                {error && (
                  <motion.p initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                    style={{ fontFamily:"Jost", fontSize:"12px", color:"#b85f5f", marginBottom:"16px", textAlign:"center" }}>{error}</motion.p>
                )}
              </AnimatePresence>
              <motion.button data-hover onClick={handleLogin} disabled={loginLoading}
                style={{ width:"100%", padding:"16px", background:c.charcoal, border:"none", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color:c.white, display:"flex", alignItems:"center", justifyContent:"center", gap:"10px", transition:"background 0.4s" }}
                whileHover={{ background: c.gold }}>
                {loginLoading ? <Loader2 size={15} style={{ animation:"spin 1s linear infinite" }} /> : <Search size={14} />}
                {loginLoading ? "Szukam..." : "Wejdź do galerii"}
              </motion.button>
            </div>
            {useMock && <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"#ccc", marginTop:"20px", textAlign:"center" }}>Demo: <strong style={{ color:c.gold }}>SESJA2024</strong> lub <strong style={{ color:c.gold }}>PORTRET01</strong></p>}
          </motion.div>

        ) : submitted ? (
          /* SUCCESS */
          <motion.div initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} style={{ textAlign:"center", padding:"120px 0" }}>
            <motion.div initial={{ scale:0 }} animate={{ scale:1 }} transition={{ type:"spring", stiffness:200, delay:0.2 }}
              style={{ width:"80px", height:"80px", background:c.goldPale, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 28px" }}>
              <Check size={32} color={c.gold} />
            </motion.div>
            <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"48px", fontWeight:300, marginBottom:"16px" }}>
              Wybór <em style={{ fontStyle:"italic", color:c.gold }}>zatwierdzony!</em>
            </h2>
            <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"15px", color:"#888", lineHeight:1.9 }}>
              Zapisano <strong style={{ color:c.charcoal }}>{favs.size} zdjęć</strong> do retuszu.<br />
              Gotowe w ciągu <strong style={{ color:c.charcoal }}>7 dni roboczych</strong> — wyślę link na email.
            </p>
          </motion.div>

        ) : (
          /* GALLERY */
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }}>
            <div style={{ marginBottom:"56px" }}>
              <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"10px", letterSpacing:"5px", textTransform:"uppercase", color:c.gold, marginBottom:"12px" }}>Sesja prywatna</p>
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"48px", fontWeight:300 }}>{session.client_name}</h2>
              {session.session_date && <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#aaa", marginTop:"6px" }}>
                {new Date(session.session_date).toLocaleDateString("pl-PL", { day:"numeric", month:"long", year:"numeric" })} · {displayPhotos.length} zdjęć
              </p>}
            </div>

            <div style={{ display:"flex", alignItems:"center", gap:"16px", padding:"18px 24px", background:c.cream, marginBottom:"48px" }}>
              <Heart size={14} color={c.gold} />
              <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"#666" }}>
                Zaznacz zdjęcia do retuszu — max <strong style={{ color:c.charcoal }}>{maxSel}</strong> zdjęć
              </span>
              <span style={{ marginLeft:"auto", fontFamily:"Jost", fontWeight:500, fontSize:"13px", color: favs.size>0 ? c.gold : "#ccc" }}>{favs.size} / {maxSel}</span>
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))", gap:"20px" }}>
              {displayPhotos.map((photo,i)=>{
                const isFav = favs.has(photo.id);
                const canAdd = favs.size < maxSel;
                return (
                  <motion.div key={photo.id} variants={fadeUp} initial="hidden" animate="visible" custom={i}
                    style={{ position:"relative", overflow:"hidden", boxShadow: isFav ? `0 0 0 2.5px ${c.gold}, 0 12px 40px rgba(184,150,110,0.2)` : "0 4px 20px rgba(26,26,26,0.07)", transition:"box-shadow 0.4s" }}>
                    <div style={{ height:"260px", overflow:"hidden" }} data-hover onClick={()=>setLb(photo)}>
                      <motion.img src={photo.url} alt={photo.filename}
                        style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}
                        whileHover={{ scale:1.05 }} transition={{ duration:0.6 }} />
                    </div>
                    <motion.button data-hover
                      onClick={()=>{ if(isFav || canAdd) toggleFav(photo.id); }}
                      whileHover={{ scale:1.1 }} whileTap={{ scale:0.85 }}
                      style={{ position:"absolute", top:"12px", right:"12px", width:"38px", height:"38px", borderRadius:"50%", background: isFav ? c.gold : "rgba(253,252,251,0.92)", border:"none", display:"flex", alignItems:"center", justifyContent:"center", backdropFilter:"blur(10px)", opacity: (!isFav && !canAdd) ? 0.4 : 1, transition:"background 0.3s" }}>
                      <Heart size={15} fill={isFav?c.white:"none"} color={isFav?c.white:c.gold} />
                    </motion.button>
                    <div style={{ padding:"10px 16px", display:"flex", justifyContent:"space-between", background:c.cream }}>
                      <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"#aaa", letterSpacing:"1px" }}>{photo.filename}</span>
                      {isFav && <motion.span initial={{ opacity:0 }} animate={{ opacity:1 }} style={{ fontFamily:"Jost", fontWeight:400, fontSize:"9px", letterSpacing:"2px", textTransform:"uppercase", color:c.gold }}>✓ Wybrane</motion.span>}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <AnimatePresence>
              {favs.size > 0 && !submitted && (
                <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                  style={{ marginTop:"56px", padding:"40px 56px", background:c.charcoal, display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:"24px" }}>
                  <div>
                    <p style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"28px", fontWeight:300, color:c.white }}>
                      Wybrano <em style={{ fontStyle:"italic", color:c.goldLight }}>{favs.size} {favs.size===1?"zdjęcie":"zdjęcia"}</em> do retuszu
                    </p>
                    <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"13px", color:"rgba(253,252,251,0.35)", marginTop:"4px" }}>Gotowe w 7 dni roboczych</p>
                  </div>
                  <motion.button data-hover onClick={submitSelections} disabled={submitLoading}
                    style={{ padding:"16px 48px", background:c.gold, border:"none", fontFamily:"Jost", fontWeight:400, fontSize:"10px", letterSpacing:"4px", textTransform:"uppercase", color:c.white, display:"flex", alignItems:"center", gap:"10px", transition:"background 0.4s" }}
                    whileHover={{ background: c.white, color: c.charcoal }}>
                    {submitLoading ? <Loader2 size={14} style={{ animation:"spin 1s linear infinite" }} /> : <Check size={14} />}
                    {submitLoading ? "Zapisuję..." : "Zatwierdź wybór"}
                  </motion.button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      <AnimatePresence>
        {lb && (
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} exit={{ opacity:0 }}
            style={{ position:"fixed", inset:0, zIndex:700, background:"rgba(26,26,26,0.96)", backdropFilter:"blur(24px)", display:"flex", alignItems:"center", justifyContent:"center" }}
            onClick={()=>setLb(null)}>
            <motion.img initial={{ scale:0.9 }} animate={{ scale:1 }} exit={{ scale:0.9 }}
              src={lb.url} onClick={e=>e.stopPropagation()}
              style={{ maxWidth:"90vw", maxHeight:"88vh", objectFit:"contain", display:"block" }} />
            <button data-hover onClick={()=>setLb(null)} style={{ position:"fixed", top:"24px", right:"24px", background:"transparent", border:`1px solid rgba(184,150,110,0.3)`, borderRadius:"50%", width:"44px", height:"44px", display:"flex", alignItems:"center", justifyContent:"center", transition:"background 0.3s" }}
              onMouseEnter={e=>e.currentTarget.style.background=c.gold}
              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
              <X size={17} color={c.white} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────
   FOOTER
───────────────────────────────────────────── */
function Footer({ onAdmin }) {
  return (
    <footer style={{ background:c.charcoal, padding:"56px 56px" }}>
      <div style={{ maxWidth:"1280px", margin:"0 auto" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", paddingBottom:"36px", borderBottom:"1px solid rgba(255,255,255,0.06)", marginBottom:"28px", flexWrap:"wrap", gap:"24px" }}>
          <div style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:"20px", letterSpacing:"6px", color:c.white, fontWeight:300 }}>
            LUMINA<span style={{ color:c.gold, margin:"0 8px", fontSize:"7px", verticalAlign:"middle" }}>◆</span>STUDIO
          </div>
          <div style={{ display:"flex", gap:"40px" }}>
            {["Portfolio","O mnie","Oferta","Kontakt"].map(l=>(
              <a key={l} href="#" data-hover style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", letterSpacing:"3px", textTransform:"uppercase", color:"rgba(253,252,251,0.35)", textDecoration:"none", transition:"color 0.3s" }}
                onMouseEnter={e=>e.target.style.color=c.gold}
                onMouseLeave={e=>e.target.style.color="rgba(253,252,251,0.35)"}>{l}</a>
            ))}
          </div>
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"16px" }}>
          <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"12px", color:"rgba(253,252,251,0.2)" }}>© 2024 Lumina Studio · Marta Wiśniewska</p>
          <p style={{ fontFamily:"Jost", fontWeight:200, fontSize:"11px", color:"rgba(253,252,251,0.15)", fontStyle:"italic" }}>Every moment deserves to be eternal.</p>
          <button onClick={onAdmin} title="Panel administracyjny (Ctrl+Shift+A)"
            style={{ background:"none", border:"1px solid rgba(184,150,110,0.2)", padding:"8px 14px", display:"flex", alignItems:"center", gap:"7px", opacity:0.45, transition:"opacity 0.3s" }}
            onMouseEnter={e=>e.currentTarget.style.opacity="1"}
            onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>
            <Shield size={14} color={c.gold} />
            <span style={{ fontFamily:"Jost", fontWeight:200, fontSize:"9px", letterSpacing:"2px", textTransform:"uppercase", color:"rgba(184,150,110,0.8)" }}>Admin</span>
          </button>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────
   APP
───────────────────────────────────────────── */
export default function App() {
  const [portal, setPortal] = useState(false);
  const [admin, setAdmin] = useState(false);

  // Sekretny skrót: Ctrl+Shift+A otwiera panel admina
  useEffect(() => {
    injectStyles();
    const s = document.createElement("style");
    s.textContent = "@keyframes spin { to { transform: rotate(360deg); } }";
    document.head.appendChild(s);
    const handler = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === "A") setAdmin(true);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  return (
    <div style={{ overflowX: "hidden", width: "100%", position: "relative" }}>
      <CustomCursor />
      <Navbar onPortal={()=>setPortal(true)} onAdmin={()=>setAdmin(true)} />
      <Hero />
      <Gallery />
      <About />
      <Testimonials />
      <Pricing />
      <Contact />
      <Footer onAdmin={()=>setAdmin(true)} />
      <FloatingCTA />
      <AnimatePresence>
        {portal && <ClientPortal onClose={()=>setPortal(false)} />}
      </AnimatePresence>
      <AnimatePresence>
        {admin && <AdminPanel onClose={()=>setAdmin(false)} supabaseClient={supabase} />}
      </AnimatePresence>
    </div>
  );
}