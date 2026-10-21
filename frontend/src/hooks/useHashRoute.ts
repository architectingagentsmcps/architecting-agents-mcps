import { useEffect, useState } from 'react';

const read = (): string => {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/';
};

export function useHashRoute(): string {
  const [route, setRoute] = useState<string>(read());
  useEffect(() => {
    const on = () => setRoute(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const navigate = (path: string): void => {
  window.location.hash = path;
};
