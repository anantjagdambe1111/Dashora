import { Instagram, Linkedin, Twitter } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand"><Link to="/" className="brand brand-footer"><img src="/dashora-mark.svg" alt="" /><span>DASHORA<small>FRESHNESS MEETS SPEED</small></span></Link><p>Your neighbourhood's favourite things, brought to your doorstep before the kettle boils.</p><div className="social-links"><a href="https://instagram.com" aria-label="Instagram"><Instagram size={17} /></a><a href="https://twitter.com" aria-label="Twitter"><Twitter size={17} /></a><a href="https://linkedin.com" aria-label="LinkedIn"><Linkedin size={17} /></a></div></div>
        <div className="footer-column"><strong>Explore</strong><Link to="/#shop">Shop all</Link><Link to="/#categories">Categories</Link><Link to="/#story">Our story</Link></div>
        <div className="footer-column"><strong>Say hello</strong><a href="mailto:hello@dashora.demo">hello@dashora.demo</a><span>+91 80 5555 0101</span><span>Indiranagar, Bengaluru</span></div>
        <div className="footer-note"><span>GOOD THINGS, FAST.</span><p>Thoughtful everyday essentials. Delivered in a dash.</p><div className="footer-sun">✳</div></div>
      </div>
      <div className="footer-bottom"><span>© 2025 Dashora. Made for the everyday.</span><span>Demo storefront · No real orders or deliveries</span></div>
    </footer>
  );
}
