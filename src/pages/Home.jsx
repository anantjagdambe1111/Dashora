import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, Clock3, Sparkles } from 'lucide-react';
import { categories } from '../data/products';
import ProductCard from '../components/ProductCard';

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCategory, setActiveCategory] = useState('All');
  const [products, setProducts] = useState([]);
  const [catalogueLoading, setCatalogueLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState('');
  const query = searchParams.get('q') || '';

  useEffect(() => {
    let active = true;
    fetch('/api/products')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load products.');
        return result.products;
      })
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((error) => {
        if (active) setCatalogueError(error.message || 'Could not reach the product catalogue.');
      })
      .finally(() => {
        if (active) setCatalogueLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const matchesQuery = !query || `${product.name} ${product.category} ${product.detail}`.toLowerCase().includes(query.toLowerCase());
    const matchesCategory = Boolean(query) || activeCategory === 'All' || product.category === activeCategory;
    return matchesQuery && matchesCategory;
  }), [products, query, activeCategory]);

  useEffect(() => {
    if (query) document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [query]);

  return (
    <main>
      <section className="hero">
        <div className="hero-grain" />
        <div className="hero-copy">
          <div className="hero-kicker"><span className="kicker-spark">✳</span> YOUR LOCAL QUICK SHOP</div>
          <h1>Everything you need.<br /><em>Before you even wait.</em></h1>
          <p>Good food, everyday essentials, and a little more time for you. All at your door in 10 minutes.</p>
          <a className="button button-lime hero-button" href="#shop">Shop the good stuff <ArrowRight size={18} /></a>
          <div className="hero-trust"><div className="avatar-stack"><span>🥑</span><span>🍊</span><span>🥛</span></div><span><strong>Fresh from nearby.</strong><br />Loved by your neighbours.</span></div>
        </div>
        <div className="hero-art" aria-label="Fresh groceries ready for delivery">
          <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
          <div className="hero-image-frame"><img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=85" alt="A colourful selection of fresh market produce" /></div>
          <div className="float-card float-delivery"><span className="float-icon"><Clock3 size={18} /></span><span><strong>At your door</strong><small>in about 10 mins</small></span></div>
          <div className="float-card float-fresh"><span className="fresh-stamp">✳</span><span><strong>Picked fresh</strong><small>Every single day</small></span></div>
          <span className="hero-spark spark-a">✳</span><span className="hero-spark spark-b">✳</span>
          <div className="hero-vertical-note">GOOD THINGS, ON THEIR WAY</div>
        </div>
        <div className="hero-bottom-note"><span>01 — MADE FOR YOUR EVERYDAY</span><a href="#categories" aria-label="Explore categories"><ArrowDownRight size={21} /></a></div>
      </section>

      <section className="promise-strip" id="story"><div><span>01</span><strong>Closer to home</strong><small>Good things from nearby.</small></div><div><span>02</span><strong>Fresh, always</strong><small>Picked with a little care.</small></div><div><span>03</span><strong>There in a dash</strong><small>10 minutes. Give or take.</small></div><div className="promise-stamp"><Sparkles size={17} /> YOUR NEIGHBOURHOOD, REIMAGINED</div></section>

      <section className="category-section content-wrap" id="categories">
        <div className="section-heading"><div><span className="eyebrow">A LITTLE BIT OF EVERYTHING</span><h2>Shop by <em>craving.</em></h2></div><span className="section-aside">The everyday things, all in one place <span>↘</span></span></div>
        <div className="category-grid">{categories.map((category, index) => <button className={`category-card category-tone-${index % 4}`} key={category.name} onClick={() => { setActiveCategory(category.name); setSearchParams({}); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>
          <span className="category-image"><img src={`https://images.unsplash.com/${category.image}?auto=format&fit=crop&w=400&q=75`} alt="" loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.parentElement.classList.add('category-image-fallback'); }} /><span className="category-emoji">{category.icon}</span></span><span className="category-name">{category.name}</span><ArrowRight size={15} className="category-arrow" />
        </button>)}</div>
      </section>

      <section className="promo-band content-wrap"><div className="promo-doodle">✳</div><div className="promo-copy"><span>THE 10-MINUTE GOOD MOOD</span><h2>Fresh picks.<br /><em>Crazy quick delivery.</em></h2><p>That one thing you forgot? Already on its way.</p></div><div className="promo-art"><span className="promo-fruit fruit-one">🍊</span><span className="promo-fruit fruit-two">🥑</span><span className="promo-fruit fruit-three">🍋</span><span className="promo-ribbon">FRESH<br />AS EVER</span></div><a className="promo-link" href="#shop" aria-label="Shop fresh picks"><ArrowRight size={19} /></a></section>

      <section className="products-section content-wrap" id="shop">
        <div className="section-heading products-heading"><div><span className="eyebrow">{query ? 'YOUR SEARCH, SORTED' : 'THE NEIGHBOURHOOD FAVOURITES'}</span><h2>{query ? <>Results for <em>“{query}”</em></> : activeCategory === 'All' ? <>Popular <em>near you.</em></> : <>{activeCategory} <em>near you.</em></>}</h2></div><div className="products-caption"><span className="caption-dot" /> Fresh finds, delivered in 10 mins</div></div>
        <div className="filter-row"><button className={`filter-pill ${activeCategory === 'All' ? 'selected' : ''}`} onClick={() => setActiveCategory('All')}>Everything</button>{categories.map((category) => <button key={category.name} className={`filter-pill ${activeCategory === category.name ? 'selected' : ''}`} onClick={() => setActiveCategory(category.name)}>{category.name}</button>)}</div>
        {catalogueLoading && <p className="catalogue-message" role="status">Loading today’s catalogue…</p>}
        {catalogueError && <p className="catalogue-message catalogue-error" role="alert">{catalogueError}</p>}
        {!catalogueLoading && !catalogueError && filteredProducts.length ? <div className="product-grid">{filteredProducts.map((product, index) => <ProductCard key={product.id} product={product} index={index} />)}</div> : null}
        {!catalogueLoading && !catalogueError && !filteredProducts.length && <div className="empty-results"><span>🧺</span><h3>Nothing in the basket for “{query}” just yet.</h3><p>Try another search or take a peek at all our good stuff.</p><button className="button button-dark" onClick={() => { setSearchParams({}); setActiveCategory('All'); }}>See everything <ArrowRight size={16} /></button></div>}
      </section>

      <section className="closing-note content-wrap"><span className="closing-spark">✳</span><div><span className="eyebrow">A GOOD LITTLE REMINDER</span><h2>Life’s busy.<br /><em>Your grocery run doesn’t have to be.</em></h2></div><button className="button button-dark" onClick={() => { setActiveCategory('All'); setSearchParams({}); document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' }); }}>Find your favourites <ArrowRight size={17} /></button></section>
    </main>
  );
}
