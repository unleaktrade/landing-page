import { useState, useEffect, useRef } from "react";
import { Link } from "react-router";
import { useAcademyUrl } from "./utils/academy";
import { Menu, X, QrCode } from "lucide-react";
import logoImage from "../assets/logo-256.webp";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { LazyQRCodeDialog } from "./LazyDialogs";

function MovingSquares() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Logo colors - pure purple and cyan/blue
    const PURPLE = { r: 139, g: 92, b: 246 }; // #8B5CF6
    const CYAN = { r: 14, g: 165, b: 233 };   // #0EA5E9 - More blue, less green
    const MAX_SIZE = 34;
    const MIN_SIZE = 8;
    const DENSITY = 0.00084; // 30% less cubes
    const SPEED_X = [15, 60]; // Slower speed

    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

    function getRandomColor(t: number) {
      // Randomly pick purple or cyan (not gradient)
      const color = Math.random() > 0.5 ? PURPLE : CYAN;
      
      // Brighter: increase brightness based on position
      const brightness = lerp(0.75, 0.5, t); // top 75% brightness, bottom 50%
      return `rgb(${Math.round(color.r * brightness)}, ${Math.round(color.g * brightness)}, ${Math.round(color.b * brightness)})`;
    }

    interface Square {
      x: number;
      y: number;
      size: number;
      color: string;
      speed: number;
      rot: number;
      rotSpeed: number;
    }

    let squares: Square[] = [];

    function spawn(xStart?: number): Square {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const safeH = h - MAX_SIZE;
      
      // Bias towards bottom: use squared random for y distribution
      const randomY = Math.random();
      const biasedY = randomY * randomY; // More density at bottom
      const y = MAX_SIZE / 2 + biasedY * safeH;
      
      const t = clamp(y / h, 0, 1);
      const size = Math.round(lerp(MIN_SIZE, MAX_SIZE, t)); // INVERTED: small on top, big on bottom
      const color = getRandomColor(t);
      const speed = lerp(SPEED_X[1], SPEED_X[0], 1 - t) * (0.6 + 0.8 * Math.random());
      const rot = Math.random() * Math.PI * 2;
      const rotSpeed = Math.random() * 0.6 - 0.3;
      return { x: xStart ?? -size, y, size, color, speed, rot, rotSpeed };
    }

    let lastW = -1;
    let lastH = -1;

    // Only rebuilds the squares when the WIDTH changes (orientation). A height
    // change (mobile URL bar collapsing on scroll fires `resize`) just rescales
    // the buffer and keeps every square where it is, so nothing flickers.
    function resize() {
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const { clientWidth: w, clientHeight: h } = canvas;
      if (w === lastW && h === lastH) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (w !== lastW) {
        const count = Math.max(8, Math.floor(w * h * DENSITY));
        squares = new Array(count).fill(0).map(() => spawn(-Math.random() * w));
      }
      lastW = w;
      lastH = h;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let prev = performance.now();
    let animationId = 0;

    function tick(now: number) {
      // clamp dt so a resumed tab does not teleport every square
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      const w = canvas.clientWidth, h = canvas.clientHeight;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < squares.length; i++) {
        const s = squares[i];
        s.x += s.speed * dt;
        s.rot += s.rotSpeed * dt;

        if (s.x - s.size > w) Object.assign(s, spawn(-s.size));

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = lerp(0.7, 0.35, s.size / MAX_SIZE); // Darker opacity
        const half = s.size / 2;
        ctx.fillRect(-half, -half, s.size, s.size);
        ctx.restore();
      }

      if (!reduceMotion && !document.hidden) animationId = requestAnimationFrame(tick);
      else animationId = 0;
    }

    const onVisibility = () => {
      if (!document.hidden && !reduceMotion && !animationId) {
        prev = performance.now();
        animationId = requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    animationId = requestAnimationFrame(tick); // reduced motion: one static frame

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />;
}

export function Navigation() {
  const academyUrl = useAcademyUrl();
  const [isOpen, setIsOpen] = useState(false);
  const [isQROpen, setIsQROpen] = useState(false);

  const [hasWalletAddress, setHasWalletAddress] = useState(false);

  useEffect(() => {
    // Check if user has a wallet address (is registered)
    const address = localStorage.getItem("waitlist_wallet_address");
    setHasWalletAddress(!!address);
  }, []);

  const closeMenu = () => setIsOpen(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 nav-bar border-b border-white/5">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <img src={logoImage} alt="UnleakTrade" width={32} height={32} className="h-8 w-8" />
            <span className="tracking-tight">
              <span className="text-white/60">Unleak</span>
              <span className="text-white">Trade</span>
            </span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6"> 
            <Link to="/faq" className="text-sm text-white/60 hover:text-white transition-colors">
              FAQ
            </Link>
            <Link to={academyUrl} className="text-sm text-white/60 hover:text-white transition-colors">
              Academy
            </Link>
            <a 
              href="https://unleaktrade.gitbook.io/unleaktrade-docs" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-sm text-white/60 hover:text-white transition-colors"
            >
              Documentation
            </a>
            <Link to="/roadmap" className="text-sm text-white/60 hover:text-white transition-colors">
              Roadmap
            </Link>
            {/*<Link to="/team" className="text-sm text-white/60 hover:text-white transition-colors">
              Team
            </Link>*/}
            
            {/* QR Code Button - Only show if user has wallet address */}
            {hasWalletAddress && (
              <button
                onClick={() => setIsQROpen(true)}
                className="relative p-2 rounded-lg border border-white/10 hover:border-purple-400/50 transition-all group overflow-hidden"
                title="Share Referral QR Code"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                <QrCode className="relative w-5 h-5 text-white/60 group-hover:text-purple-400 transition-colors" />
              </button>
            )}
            
            <Link 
              to="/app" 
              className="relative inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-500/20 to-cyan-400/20 border border-white/10 hover:border-white/20 transition-all group overflow-hidden"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative text-sm bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                Request Access
              </span>
              {/* <span className="relative text-[9px] text-white/60 tracking-wide">
                COMING SOON
              </span> */}
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <button className="p-2 text-white/60 hover:text-white transition-colors" aria-label="Open menu">
                <Menu className="h-6 w-6" />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-black border-white/10 p-0 overflow-hidden">
              {/* Mobile Menu Items - Centered */}
              <nav className="relative flex flex-col h-full">
                <div className="flex flex-col items-center px-8 pt-8 pb-6">
                  <Link 
                    to="/faq" 
                    onClick={closeMenu}
                    className="w-full text-center py-4 text-white/60 hover:text-white transition-colors"
                  >
                    FAQ
                  </Link>

                  <Link 
                    to={academyUrl}
                    onClick={closeMenu}
                    className="w-full text-center py-4 text-white/60 hover:text-white transition-colors"
                  >
                    Academy
                  </Link>

                  <a 
                    href="https://unleaktrade.gitbook.io/unleaktrade-docs" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    onClick={closeMenu}
                    className="w-full text-center py-4 text-white/60 hover:text-white transition-colors"
                  >
                    Documentation
                  </a>

                  <Link 
                    to="/roadmap" 
                    onClick={closeMenu}
                    className="w-full text-center py-4 text-white/60 hover:text-white transition-colors"
                  >
                    Roadmap
                  </Link>
                  
                  {/*<Link 
                    to="/team" 
                    onClick={closeMenu}
                    className="w-full text-center py-4 text-white/60 hover:text-white transition-colors"
                  >
                    Team
                  </Link>*/}

                  {/* QR Code Button - Mobile */}
                  {hasWalletAddress && (
                    <button
                      onClick={() => {
                        closeMenu();
                        setIsQROpen(true);
                      }}
                      className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-lg border border-white/10 hover:border-purple-400/50 transition-all group"
                    >
                      <QrCode className="w-5 h-5 text-white/60 group-hover:text-purple-400 transition-colors" />
                      <span className="text-white/60 group-hover:text-white transition-colors">
                        My Referral QR
                      </span>
                    </button>
                  )}

                  {/* CTA Button */}
                  <div className="w-full mt-6">
                    <Link 
                      to="/app" 
                      onClick={closeMenu}
                      className="relative w-full flex flex-col items-center gap-1.5 px-4 py-3 rounded-lg bg-gradient-to-r from-purple-500/20 to-cyan-400/20 border border-white/10 hover:border-white/20 transition-all group overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span className="relative bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                        Request Access
                      </span>
                      {/* <span className="relative text-[9px] text-white/60 tracking-wide">
                        COMING SOON
                      </span> */}
                    </Link>
                  </div>
                </div>

                {/* Canvas particle stream */}
                <div className="flex-1 relative overflow-hidden">
                  <MovingSquares />
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      
      {/* QR Code Dialog */}
      <LazyQRCodeDialog open={isQROpen} onOpenChange={setIsQROpen} />
    </nav>
  );
}
