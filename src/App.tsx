import { useMemo, useState } from "react";
import { Search, Menu, X, ArrowLeft, BookOpen, Landmark, Feather, Compass, ScrollText, Leaf, ChevronLeft, Sparkles } from "lucide-react";

type Article = { title: string; category: string; excerpt: string; image: string; read: string };
const articles: Article[] = [
  { title: "تخت جمشید؛ روایت سنگی یک امپراتوری", category: "تاریخ و تمدن", excerpt: "نگاهی به معماری، نقش‌برجسته‌ها و جایگاه پارسه در جهان باستان.", image: "https://images.unsplash.com/photo-1603565816030-6b389eeb23cb?auto=format&fit=crop&w=900&q=85", read: "۸ دقیقه مطالعه" },
  { title: "سرو؛ درختی از جنس جاودانگی", category: "فرهنگ و آیین", excerpt: "سرو در هنر و ادبیات ایرانی، نماد آزادگی، پایداری و زیبایی.", image: "https://images.unsplash.com/photo-1518837695005-2083093ee35b?auto=format&fit=crop&w=900&q=85", read: "۵ دقیقه مطالعه" },
  { title: "فردوسی و حافظه فرهنگی ایران", category: "زبان و ادبیات", excerpt: "چگونه شاهنامه روایت‌های تاریخی و اسطوره‌ای را به حافظه جمعی پیوند داد.", image: "https://images.unsplash.com/photo-1513001900722-370f803f498d?auto=format&fit=crop&w=900&q=85", read: "۷ دقیقه مطالعه" },
  { title: "راه ابریشم؛ پیوند جهان‌ها", category: "جغرافیای تاریخی", excerpt: "راه‌ها، شهرها و مبادلاتی که ایران را به چهارراه تمدن‌ها بدل کرد.", image: "https://images.unsplash.com/photo-146 A?auto=format&fit=crop&w=900&q=85".replace("146 A","1469474968028-56623f02e42e"), read: "۶ دقیقه مطالعه" }
];
const topics = [
  { name: "تاریخ و تمدن", desc: "از ایران باستان تا روزگار معاصر", icon: Landmark },
  { name: "فرهنگ و آیین", desc: "جشن‌ها، سنت‌ها و زیست ایرانی", icon: Leaf },
  { name: "زبان و ادبیات", desc: "زبان‌ها، شعر و متون ماندگار", icon: Feather },
  { name: "اندیشه و فلسفه", desc: "جریان‌های فکری و حکمت ایرانی", icon: Sparkles },
  { name: "اسطوره‌شناسی", desc: "روایت‌ها و جهان اساطیری", icon: ScrollText },
  { name: "جغرافیای تاریخی", desc: "سرزمین‌ها، شهرها و مسیرها", icon: Compass }
];
function CypressMark({ small = false }: { small?: boolean }) {
  return <svg viewBox="0 0 64 64" className={small ? "mark mark-small" : "mark"} aria-hidden="true">
    <path d="M32 5 C29 13 20 19 25 26 C17 29 20 35 27 39 C20 43 24 49 32 53 C40 49 44 43 37 39 C44 35 47 29 39 26 C44 19 35 13 32 5Z" fill="currentColor"/>
    <path d="M32 16V54" stroke="#d3a64b" strokeWidth="2" strokeLinecap="round"/>
    <path d="M15 55 Q32 61 49 55" fill="none" stroke="#d3a64b" strokeWidth="2" strokeLinecap="round"/>
  </svg>;
}
export default function App() {
  const [query, setQuery] = useState("");
  const [activeTopic, setActiveTopic] = useState("همه");
  const [mobileMenu, setMobileMenu] = useState(false);
  const filtered = useMemo(() => articles.filter(a => (activeTopic === "همه" || a.category === activeTopic) && (a.title.includes(query.trim()) || a.excerpt.includes(query.trim()) || a.category.includes(query.trim()))), [query, activeTopic]);
  return <div className="site">
    <header className="header">
      <a className="brand" href="#" aria-label="گنج‌نامه، صفحه اصلی"><CypressMark small/><span><strong>گنج‌نامه</strong><small>دانشنامه بومی ایران</small></span></a>
      <nav className={mobileMenu ? "nav nav-open" : "nav"}>
        <a href="#topics" onClick={() => setMobileMenu(false)}>حوزه‌های دانش</a><a href="#articles" onClick={() => setMobileMenu(false)}>مقاله‌ها</a><a href="#timeline" onClick={() => setMobileMenu(false)}>گاه‌شمار</a><a href="#about" onClick={() => setMobileMenu(false)}>درباره گنج‌نامه</a>
      </nav>
      <div className="header-actions"><a className="contribute" href="#about">همکاری با ما <ArrowLeft size={16}/></a><button className="menu-btn" aria-label="باز کردن منو" onClick={() => setMobileMenu(v => !v)}>{mobileMenu ? <X/> : <Menu/>}</button></div>
    </header>
    <main>
      <section className="hero">
        <div className="hero-content"><div className="eyebrow"><span/> گنجینه دانایی سرزمین ایران</div>
          <h1>روایت ایران،<br/><em>از ریشه تا امروز</em></h1>
          <p>در گنج‌نامه، تاریخ و فرهنگ و اندیشه ایرانی را در مسیر کشف، پژوهش و شناخت دوباره ورق بزنید.</p>
          <form className="search" onSubmit={e => { e.preventDefault(); document.getElementById("articles")?.scrollIntoView({ behavior: "smooth" }); }}><Search size={20}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="در گنج‌نامه جست‌وجو کنید…"/><button type="submit">جست‌وجو</button></form>
          <div className="hero-tags"><span>پیشنهاد:</span><button onClick={() => setQuery("تخت جمشید")}>تخت جمشید</button><button onClick={() => setQuery("سرو")}>سرو ایرانی</button><button onClick={() => setQuery("شاهنامه")}>شاهنامه</button></div>
        </div>
        <div className="hero-art"><div className="art-ring"/><div className="art-card"><CypressMark/><span>گنج‌نامه</span><small>دانشنامه بومی ایران</small></div><div className="art-caption"><span className="caption-dot"/> میراثی برای امروز، دانشی برای فردا</div></div>
      </section>
      <section className="topics-section section" id="topics"><div className="section-heading"><div><span className="kicker">نقشه دانش</span><h2>در کدام گنجینه قدم بگذاریم؟</h2></div><a href="#articles" className="text-link">مشاهده همه حوزه‌ها <ChevronLeft size={18}/></a></div>
        <div className="topics-grid">{topics.map(({name,desc,icon:Icon},i)=><button className="topic-card" key={name} onClick={()=>{setActiveTopic(name);document.getElementById("articles")?.scrollIntoView({behavior:"smooth"});}}><span className="topic-number">۰{i+1}</span><span className="topic-icon"><Icon size={24}/></span><strong>{name}</strong><small>{desc}</small><ArrowLeft className="topic-arrow" size={18}/></button>)}</div>
      </section>
      <section className="articles-section section" id="articles"><div className="section-heading"><div><span className="kicker">خواندنی‌های گنج‌نامه</span><h2>تازه در دانشنامه</h2></div><a href="#articles" className="text-link">همه مقاله‌ها <ChevronLeft size={18}/></a></div>
        <div className="filters"><button className={activeTopic==="همه"?"filter active":"filter"} onClick={()=>setActiveTopic("همه")}>همه</button>{topics.slice(0,3).map(t=><button key={t.name} className={activeTopic===t.name?"filter active":"filter"} onClick={()=>setActiveTopic(t.name)}>{t.name}</button>)}</div>
        <div className="articles-grid">{filtered.length ? filtered.map((a,i)=><article className="article-card" key={a.title}><div className="article-image"><img src={a.image} alt="" loading="lazy"/><span>{a.category}</span></div><div className="article-body"><div className="article-meta"><BookOpen size={14}/> {a.read}</div><h3>{a.title}</h3><p>{a.excerpt}</p><a href="#about" className="read-link">خواندن مقاله <ArrowLeft size={16}/></a></div></article>) : <p className="empty">مقاله‌ای با این عبارت پیدا نشد. عبارت دیگری را جست‌وجو کنید.</p>}</div>
      </section>
      <section className="timeline-section" id="timeline"><div className="timeline-inner"><div><span className="kicker">در گذر زمان</span><h2>روایت پیوسته<br/>یک سرزمین کهن</h2><p>از نخستین تمدن‌ها تا ایران امروز؛ رویدادها را بر خط زمان دنبال کنید.</p><a href="#articles" className="light-link">کاوش در گاه‌شمار <ArrowLeft size={16}/></a></div><div className="timeline-track"><div><b>۳۲۰۰ پ.م.</b><span/> <strong>آغاز تمدن ایلام</strong></div><div><b>۵۵۰ پ.م.</b><span/><strong>برآمدن هخامنشیان</strong></div><div><b>۲۲۴ م.</b><span/><strong>دوران ساسانی</strong></div><div><b>امروز</b><span/><strong>ایران معاصر</strong></div></div></div></section>
      <section className="about section" id="about"><div className="about-mark"><CypressMark/></div><div><span className="kicker">درباره گنج‌نامه</span><h2>شناخت ریشه‌ها،<br/>ساختن فردا</h2><p>گنج‌نامه تلاشی برای گردآوری و بازنمایی دانش ایران در بستری بومی، پژوهش‌محور و در دسترس همگان است. هر روایت، با احترام به منابع و نگاه نقادانه، پلی میان میراث و امروز می‌سازد.</p><a className="text-link" href="mailto:hello@ganjnameh.ir">دعوت به همکاری <ArrowLeft size={18}/></a></div></section>
    </main>
    <footer className="footer"><a className="brand brand-footer" href="#"><CypressMark small/><span><strong>گنج‌نامه</strong><small>دانشنامه بومی ایران</small></span></a><p>دانش، ریشه‌ای برای فردا.</p><span className="copyright">© گنج‌نامه — نسخه آغازین</span></footer>
  </div>;
}