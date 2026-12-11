// =====================================================================
// Service worker do Sistema ITA-IME (deixa o site instalável como app).
//
// Regras de segurança:
//  - NADA que vem do Supabase passa por aqui nem fica guardado no aparelho
//    (dados de alunos, notas, CPF etc. continuam só no banco).
//  - A página principal (index.html) é sempre buscada na internet, então
//    toda atualização publicada no GitHub aparece na hora, como hoje.
//  - Só ficam guardados os ícones, o manifesto e a página "sem internet".
// Para forçar todos os aparelhos a renovar estes arquivos, mude a VERSAO.
// =====================================================================
const VERSAO = 'itaime-v1';
const ARQUIVOS = [
  './offline.html',
  './manifest.webmanifest',
  './icones/icone-192.png',
  './icones/icone-512.png',
  './icones/icone-maskable-192.png',
  './icones/icone-maskable-512.png',
  './icones/apple-touch-icon.png',
  './icones/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('itaime-') && n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // envios: direto para a internet
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;        // Supabase, bibliotecas, fontes: sem interferência

  // Abrir o sistema: sempre da internet; sem conexão, mostra o aviso
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./offline.html')));
    return;
  }

  // Ícones e manifesto: do aparelho (rápido), com a internet de reserva
  const caminho = url.pathname;
  if (caminho.includes('/icones/') || caminho.endsWith('/manifest.webmanifest') || caminho.endsWith('/offline.html')) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req)));
  }
  // qualquer outro arquivo: comportamento normal do navegador
});
