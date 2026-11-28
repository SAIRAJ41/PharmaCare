import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs, inr } from '../api';
import { Icon, CategoryArt } from '../components/Icons';
import { useStore } from './StoreContext';

// Dark-green perks strip with wavy bottom edge (like the reference)
function WaveBanner() {
  const perks = [
    [<Icon.shield size={26} />, 'Genuine medicines', 'From licensed suppliers'],
    [<Icon.rupee size={26} />, 'Pay your way', 'Cash, UPI or Card'],
    [<Icon.rx size={26} />, 'Pharmacist verified', 'Every Rx is checked'],
  ];
  return (
    <div className="wave-banner">
      <div className="perks">
        {perks.map(([ic, b, s]) => (
          <div className="perk" key={b}><div className="perk-ic">{ic}</div><div><b>{b}</b><span>{s}</span></div></div>
        ))}
      </div>
      <svg className="wave" viewBox="0 0 1440 28" preserveAspectRatio="none">
        <path d="M0 18 C120 8 200 22 320 14 S560 4 700 12 S940 24 1080 12 S1320 6 1440 16 V28 H0Z" fill="#eef8f4" />
      </svg>
    </div>
  );
}

// Original hero illustration: medicine bottle, box and capsules
function HeroArt() {
  return (
    <svg width="230" height="190" viewBox="0 0 230 190" aria-hidden>
      <ellipse cx="115" cy="176" rx="100" ry="10" fill="#d6ece6" />
      <rect x="28" y="70" width="92" height="104" rx="12" fill="#fff" stroke="#10847e" strokeWidth="3" />
      <rect x="40" y="48" width="68" height="26" rx="6" fill="#10847e" />
      <rect x="44" y="96" width="60" height="44" rx="8" fill="#e7f5f3" />
      <path d="M74 104v28M60 118h28" stroke="#10847e" strokeWidth="6" strokeLinecap="round" />
      <rect x="128" y="98" width="78" height="76" rx="10" fill="#0f6e5f" />
      <rect x="128" y="98" width="78" height="20" rx="10" fill="#0a4a35" />
      <text x="167" y="152" textAnchor="middle" fontFamily="Inter" fontWeight="800" fontSize="22" fill="#fff">Rx</text>
      <g transform="rotate(-30 170 62)"><rect x="140" y="50" width="60" height="24" rx="12" fill="#ef5b4c" /><rect x="170" y="50" width="30" height="24" rx="12" fill="#fff" stroke="#ef5b4c" strokeWidth="2.5" /></g>
      <circle cx="205" cy="30" r="9" fill="#f3a712" /><circle cx="22" cy="40" r="6" fill="#10847e" opacity=".4" />
    </svg>
  );
}

function ProductCard({ m }) {
  const { qtyOf, setQty } = useStore();
  const q = qtyOf(m.medicine_id);
  return (
    <div className="product">
      <div className="product-img">
        {m.requires_prescription ? <span className="rx-tag">Rx</span> : null}
        <CategoryArt category={m.category} size={84} />
      </div>
      <h4>{m.name}</h4>
      <span className="gen">{m.generic_name} · {m.manufacturer}</span>
      <div className="spaced" style={{ marginTop: 'auto', paddingTop: 8 }}>
        <span className="price">{inr(m.unit_price)}</span>
        {m.total_stock <= 10 && <span className="stock-note">Only {m.total_stock} left</span>}
      </div>
      {q ? (
        <div className="stepper">
          <button onClick={() => setQty(m, q - 1)}>−</button><span>{q}</span>
          <button onClick={() => setQty(m, q + 1)} disabled={q >= m.total_stock}>+</button>
        </div>
      ) : (
        <button className="btn btn-primary btn-block" onClick={() => setQty(m, 1)}>Add to cart</button>
      )}
    </div>
  );
}

export default function Home() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [sort, setSort] = useState('');
  const [cats, setCats] = useState([]);
  const [meds, setMeds] = useState([]);
  const cat = params.get('cat') || '';
  const productsRef = useRef(null);

  useEffect(() => { api('/store/categories').then(setCats); }, []);
  useEffect(() => {
    const t = setTimeout(() => api('/store/medicines' + qs({ q, category: cat, sort })).then(setMeds), 200);
    return () => clearTimeout(t);
  }, [q, cat, sort]);
  useEffect(() => { if (cat || location.hash === '#products') productsRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [cat]);

  const pickCat = (c) => setParams(c === cat ? {} : { cat: c });
  const RX_CATS = ['Antibiotics', 'Diabetes', 'Cardiac'];

  return (
    <>
      <WaveBanner />
      <section className="hero">
        <div className="hero-top">
          <HeroArt />
          <div>
            <h1>Get medicines fast</h1>
            <p className="sub">order online, pick up at your nearest PharmaCare</p>
            <span className="pill-outline">FEFO: FRESHEST STOCK, ALWAYS</span>
          </div>
        </div>
        <div className="search-wrap">
          <div className="search-box">
            <Icon.search size={24} style={{ color: '#8a9399' }} />
            <input placeholder="Search for Medicine" value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && productsRef.current?.scrollIntoView({ behavior: 'smooth' })} />
          </div>
          <div className="order-via">You can also</div>
          <div className="via-btns">
            <Link to="/orders"><Icon.rx size={22} style={{ color: 'var(--teal)' }} /> View my prescriptions</Link>
            <Link to="/orders"><Icon.bag size={22} style={{ color: 'var(--teal)' }} /> Track my orders</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <h2>Shop by category</h2>
        <div className="offerings">
          {cats.map((c) => (
            <div key={c.category} className={`offer ${cat === c.category ? 'active' : ''}`} onClick={() => pickCat(c.category)}>
              <div className="offer-tile">
                <span className="badge-tab">{RX_CATS.includes(c.category) ? 'Rx needed' : `${c.count} items`}</span>
                <CategoryArt category={c.category} size={72} />
              </div>
              <b>{c.category}</b>
            </div>
          ))}
        </div>
      </section>

      <section className="section" ref={productsRef} id="products">
        <div className="spaced" style={{ marginBottom: 18 }}>
          <h2 style={{ margin: 0 }}>{cat || (q ? `Results for "${q}"` : 'All medicines')} <span className="muted" style={{ fontSize: 16, fontWeight: 500 }}>({meds.length})</span></h2>
          <div className="toolbar" style={{ margin: 0 }}>
            {cat && <button className="btn btn-ghost btn-sm" onClick={() => setParams({})}>✕ {cat}</button>}
            <select className="input" style={{ width: 190 }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="">Sort: Name</option><option value="price_asc">Price: Low to high</option><option value="price_desc">Price: High to low</option>
            </select>
          </div>
        </div>
        <div className="grid">{meds.map((m) => <ProductCard key={m.medicine_id} m={m} />)}</div>
        {!meds.length && <p className="empty">No medicines found. Try another search.</p>}
      </section>
    </>
  );
}
