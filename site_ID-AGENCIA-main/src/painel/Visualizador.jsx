// Moldura do visualizador isolado (ver src/visualizador/main.js).
// O HTML colado nunca entra no documento do painel: vai por postMessage para um iframe
// sandbox (origem opaca), que limpa e exibe. Aqui só tratamos pedidos validados:
// copiar texto (até 20 mil caracteres) e abrir link externo (com confirmação).
import { ExternalLink } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { mensagemValida } from '../visualizador/preparar.js';
import { Botao, Modal } from './ui.jsx';

const ORIGEM_VISUALIZADOR = 'null'; // iframe sandbox sem allow-same-origin

function canalAleatorio() {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default function Visualizador({ html, titulo = 'Documento', altura }) {
  const ref = useRef(null);
  const canal = useMemo(canalAleatorio, []);
  const [pronto, setPronto] = useState(false);
  const [link, setLink] = useState(null);

  useEffect(() => {
    function aoReceber(e) {
      const janela = ref.current?.contentWindow;
      if (!janela || e.source !== janela || e.origin !== ORIGEM_VISUALIZADOR) return;
      const m = e.data;
      if (!mensagemValida(m, canal)) return;
      if (m.tipo === 'pronto') setPronto(true);
      if (m.tipo === 'copiar') {
        navigator.clipboard
          .writeText(m.texto)
          .then(() => true)
          .catch(() => false)
          .then((ok) => janela.postMessage({ canal, tipo: 'copiado', ok, pedido: m.pedido }, '*'));
      }
      if (m.tipo === 'abrir-link') setLink(m.url);
    }
    window.addEventListener('message', aoReceber);
    return () => window.removeEventListener('message', aoReceber);
  }, [canal]);

  useEffect(() => {
    if (pronto && typeof html === 'string') ref.current?.contentWindow?.postMessage({ canal, tipo: 'renderizar', html }, '*');
  }, [pronto, html, canal]);

  return (
    <>
      <iframe
        ref={ref}
        className="visualizador"
        title={titulo}
        src={`/visualizador/#canal=${canal}`}
        sandbox="allow-scripts"
        allow="clipboard-write 'none'"
        referrerPolicy="no-referrer"
        loading="lazy"
        style={altura ? { '--altura': altura } : undefined}
      />
      {link && (
        <Modal titulo="Abrir link *externo*?" texto="Este link está no documento e abre outro site numa nova aba." aoFechar={() => setLink(null)}>
          <p className="link-externo">{link}</p>
          <div className="modal-acoes">
            <Botao variante="contorno" onClick={() => setLink(null)}>Cancelar</Botao>
            <Botao
              icone={ExternalLink}
              onClick={() => {
                window.open(link, '_blank', 'noopener,noreferrer');
                setLink(null);
              }}
            >
              Abrir
            </Botao>
          </div>
        </Modal>
      )}
    </>
  );
}
