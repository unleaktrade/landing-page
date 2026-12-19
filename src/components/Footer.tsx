import logoImage from "../assets/logo-256.webp";
import { Link } from "react-router";
import { useAcademyUrl } from "./utils/academy";
import { TELEGRAM_URL, TIKTOK_URL, YOUTUBE_URL } from "./utils/links";

export function Footer() {
  const academyUrl = useAcademyUrl();
  return (
    <footer className="nav-bar border-t border-white/5 px-6 lg:px-8 py-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          {/* Copyright - Better mobile layout */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <img src={logoImage} alt="UnleakTrade" width={24} height={24} loading="lazy" className="h-6 w-6" />
              <span className="text-sm text-white/60">© 2026 UnleakTrade</span>
            </div>
            <span className="hidden sm:inline text-white/60">·</span>
            <span className="text-sm text-white/60">
              An independent project built by{" "}
              <Link
                to="/builder"
                className="text-purple-400 hover:text-purple-300 transition-colors underline decoration-dotted underline-offset-2"
              >
                whyvrafvr
              </Link>
            </span>
          </div>
          
          {/* Social links */}
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link to={academyUrl} className="text-sm text-white/60 hover:text-white/90 transition-colors">
              Academy
            </Link>
            <a href="https://github.com/unleaktrade" target="_blank" rel="noopener noreferrer" className="text-sm text-white/60 hover:text-white/90 transition-colors">
              GitHub
            </a>
            <a href="https://twitter.com/unleaktrade" target="_blank" rel="noopener noreferrer" className="text-sm text-white/60 hover:text-white/90 transition-colors">
              Twitter
            </a>
            <a href={TELEGRAM_URL} target="_blank" rel="noopener noreferrer" className="text-sm text-white/60 hover:text-white/90 transition-colors">
              Telegram
            </a>
            <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="text-sm text-white/60 hover:text-white/90 transition-colors">
              YouTube
            </a>
            <a href={TIKTOK_URL} target="_blank" rel="noopener noreferrer" className="text-sm text-white/60 hover:text-white/90 transition-colors">
              TikTok
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
