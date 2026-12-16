import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const RouterContext = createContext(null);

function parseLocation() {
  if (typeof window === 'undefined') {
    return { pathname: '/', search: '', state: null };
  }
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
    state: window.history.state || null,
  };
}

export function RouterProvider({ children }) {
  const [location, setLocation] = useState(parseLocation);

  useEffect(() => {
    const handlePopState = () => {
      setLocation(parseLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to, options = {}) => {
    const { replace = false, scrollToTop = true, state = null } = options;
    const url = new URL(to, window.location.origin);
    const nextPath = url.pathname;
    const nextSearch = url.search;
    const full = `${nextPath}${nextSearch}${url.hash}`;

    if (replace) {
      window.history.replaceState(state, '', full);
    } else {
      window.history.pushState(state, '', full);
    }

    setLocation({ pathname: nextPath, search: nextSearch, state });

    if (url.hash) {
      const targetId = url.hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      });
    } else if (scrollToTop) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, []);

  const searchParams = new URLSearchParams(location.search);

  return (
    <RouterContext.Provider
      value={{
        pathname: location.pathname,
        search: location.search,
        state: location.state,
        searchParams,
        navigate,
      }}
    >
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}

export function Link({ to, className, children, onClick, ...rest }) {
  const { navigate } = useRouter();

  const handleClick = (e) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };

  return (
    <a href={to} onClick={handleClick} className={className} {...rest}>
      {children}
    </a>
  );
}
