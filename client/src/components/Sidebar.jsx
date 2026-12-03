import { useEffect, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import BrandLogo from "./BrandLogo";

function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function Sidebar() {
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const user = getStoredUser();

  useEffect(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return;

    const mediaQuery = window.matchMedia("(max-width: 860px)");

    function syncPopoverMode() {
      if (mediaQuery.matches) {
        menuEl.setAttribute("popover", "auto");
      } else {
        menuEl.removeAttribute("popover");
      }
    }

    syncPopoverMode();
    mediaQuery.addEventListener("change", syncPopoverMode);
    return () => mediaQuery.removeEventListener("change", syncPopoverMode);
  }, []);

  function closeMobileMenu() {
    const menuEl = menuRef.current;
    if (menuEl && menuEl.hasAttribute("popover") && typeof menuEl.hidePopover === "function") {
      try {
        menuEl.hidePopover();
      } catch {
        // Ignore if already closed
      }
    }
  }

  function logout() {
    closeMobileMenu();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand-link" to="/dashboard" onClick={closeMobileMenu}>
          <BrandLogo theme="light" />
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <button
            className="menu-button"
            type="button"
            popoverTarget="site-menu"
            popoverTargetAction="toggle"
            aria-controls="site-menu"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M4 6h16M4 12h16M4 18h16"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            <span>Menu</span>
          </button>

          <ul id="site-menu" ref={menuRef} className="site-menu">
            <li>
              <NavLink to="/dashboard" className="nav-link" onClick={closeMobileMenu}>
                Dashboard
              </NavLink>
            </li>
            <li>
              <NavLink to="/income" className="nav-link" onClick={closeMobileMenu}>
                Income
              </NavLink>
            </li>
            <li>
              <NavLink to="/expense" className="nav-link" onClick={closeMobileMenu}>
                Expenses
              </NavLink>
            </li>

            <li className="sidebar-footer">
              {user && (
                <div className="user-badge">
                  <strong>{user.full_name}</strong>
                  <span>{user.email}</span>
                </div>
              )}
              <button type="button" onClick={logout} className="logout-button">
                Logout
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Sidebar;
