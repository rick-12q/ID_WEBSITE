import { useSyncExternalStore } from 'react';
import { rotas } from './routes.js';

// Rotas pela History API, sem dependência. Cada página tem endereço próprio: /servicos/, /cases/...
const BASE = import.meta.env.BASE_URL;

// Endereços do site antigo, de uma página só (#servicos), continuam funcionando
const ancoras = { '#servicos': 'servicos', '#jornada': 'jornada', '#cases': 'cases', '#sobre': 'sobre', '#contato': 'contato', '#para-quem': 'para-quem' };
if (ancoras[window.location.hash]) {
  window.history.replaceState(null, '', `${BASE}${ancoras[window.location.hash]}/`);
}

const ouvintes = new Set();
const avisar = () => ouvintes.forEach((fn) => fn());
window.addEventListener('popstate', avisar);

const atual = () => {
  const { pathname } = window.location;
  const resto = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.slice(1);
  return resto.replace(/index\.html$/, '').replace(/\/+$/, '');
};

export const usePath = () =>
  useSyncExternalStore((fn) => {
    ouvintes.add(fn);
    return () => ouvintes.delete(fn);
  }, atual);

export const href = (path, query = '') => `${BASE}${path ? `${path}/` : ''}${query}`;

export function navegar(path, query) {
  const destino = href(path, query);
  if (destino !== window.location.pathname + window.location.search) {
    window.history.pushState(null, '', destino);
    avisar();
  }
}

export function Link({ to, query, onClick, ...rest }) {
  return (
    <a
      href={href(to, query)}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navegar(to, query);
      }}
      {...rest}
    />
  );
}

export const proxima = (path) => rotas[(rotas.findIndex((r) => r.path === path) + 1) % rotas.length];
