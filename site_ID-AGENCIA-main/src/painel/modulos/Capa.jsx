// Capa dos posts (como no Instagram) e a mídia do Drive dentro do post.
// A capa chega sempre pela /api (mesma origem): o navegador do cliente não fala com o Google
// até alguém apertar o play — o IP só vai para o Google por escolha de quem assiste.
import { Clapperboard, ExternalLink, Film, FolderOpen, ImagePlus, Images, Play, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { Aviso, Botao, Modal } from '../ui.jsx';

const IMAGEM = ['estatico', 'carrossel'];

export function urlCapa(item, { grande = false, origem } = {}) {
  const p = new URLSearchParams({ v: `${item.atualizado_em || ''}${item.capa_propria ? '-p' : ''}` });
  if (grande) p.set('tamanho', 'grande');
  if (origem) p.set('origem', origem);
  return `/api/conteudos/${item.id}/capa?${p}`;
}

const temCapaPossivel = (i) => i.capa_propria || (i.drive_file_id && i.drive_tipo !== 'pasta');

// Imagem que aparece suave quando carrega; se o Google não liberar, cai no ícone do formato.
export function CapaPost({ item, grande = false, origem, className = '', alt = '' }) {
  const [estado, setEstado] = useState(temCapaPossivel(item) ? 'carregando' : 'sem');
  const src = urlCapa(item, { grande, origem });
  useEffect(() => setEstado(temCapaPossivel(item) ? 'carregando' : 'sem'), [src]); // eslint-disable-line react-hooks/exhaustive-deps
  const Icone = item.drive_tipo === 'pasta' || item.formato === 'carrossel' ? Images : Clapperboard;
  return (
    <span className={`capa ${className} capa-${estado}`} style={{ '--pos': `${item.capa_pos ?? 50}%` }}>
      {estado !== 'sem' && estado !== 'erro' && (
        <img src={src} alt={alt} loading="lazy" decoding="async" draggable="false" onLoad={() => setEstado('ok')} onError={() => setEstado('erro')} />
      )}
      {(estado === 'sem' || estado === 'erro') && <Icone size={30} aria-hidden="true" className="capa-icone" />}
    </span>
  );
}

// Mídia dentro do post: vídeo com capa e play; imagem em tamanho grande; pasta ou documento sob demanda.
export function MidiaDrive({ item }) {
  const [ativo, setAtivo] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const id = item.drive_file_id;
  if (!id) {
    return item.capa_propria ? (
      <div className="midia midia-imagem"><CapaPost item={item} grande className="midia-capa" alt={`Capa: ${item.titulo}`} /></div>
    ) : (
      <div className="player vazio-player">Arquivo ainda não anexado.</div>
    );
  }
  const rk = item.drive_resource_key ? `resourcekey=${encodeURIComponent(item.drive_resource_key)}` : '';
  const abrir = item.link_drive;
  const linkExterno = (
    <a className="link-drive" href={abrir} target="_blank" rel="noopener noreferrer">
      <ExternalLink size={15} aria-hidden="true" /> Abrir no Google Drive
    </a>
  );

  // Post estático e carrossel com um arquivo: a própria imagem, já em boa resolução.
  if (item.drive_tipo === 'arquivo' && IMAGEM.includes(item.formato)) {
    return (
      <div className="midia">
        {falhou ? (
          <div className="player vazio-player aviso-drive">
            <p><b>O Google não liberou esta imagem.</b></p>
            <p>No Drive: Compartilhar → “Qualquer pessoa com o link” → Leitor. Depois é só reabrir o post.</p>
          </div>
        ) : (
          <ImagemGrande item={item} aoFalhar={() => setFalhou(true)} />
        )}
        {linkExterno}
      </div>
    );
  }

  const fonte =
    item.drive_tipo === 'pasta'
      ? `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(id)}${rk ? `&${rk}` : ''}#grid`
      : item.drive_tipo === 'documento'
        ? `https://docs.google.com/document/d/${encodeURIComponent(id)}/preview`
        : item.drive_tipo === 'apresentacao'
          ? `https://docs.google.com/presentation/d/${encodeURIComponent(id)}/preview`
          : item.drive_tipo === 'planilha'
            ? `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/preview`
            : `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview${rk ? `?${rk}` : ''}`;
  const video = item.drive_tipo === 'arquivo';
  const classe = video ? 'player' : 'player player-largo';

  if (!ativo) {
    const Icone = item.drive_tipo === 'pasta' ? FolderOpen : video ? Play : Film;
    return (
      <div className="midia">
        <button type="button" className={`${classe} player-capa`} onClick={() => setAtivo(true)}>
          {temCapaPossivel(item) && <CapaPost item={item} grande className="player-fundo" />}
          <span className="player-play"><Icone size={30} aria-hidden="true" /></span>
          <span className="player-texto">{item.drive_tipo === 'pasta' ? 'Ver as imagens da pasta' : video ? 'Assistir' : 'Abrir documento'}</span>
          <small>Ao abrir, o Google recebe seu endereço IP (conteúdo de terceiro).</small>
        </button>
        {linkExterno}
      </div>
    );
  }
  return (
    <div className="midia">
      <iframe
        className={`${classe} player-ativo`}
        title={`Mídia: ${item.titulo}`}
        src={fonte}
        allow="autoplay; fullscreen"
        allowFullScreen
        referrerPolicy="no-referrer"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
      />
      {linkExterno}
    </div>
  );
}

function ImagemGrande({ item, aoFalhar }) {
  const [ok, setOk] = useState(false);
  return (
    <div className={`midia-imagem ${ok ? 'pronta' : ''}`}>
      <img src={urlCapa(item, { grande: true, origem: 'drive' })} alt={item.titulo} onLoad={() => setOk(true)} onError={aoFalhar} />
    </div>
  );
}

// ------------------------------------------------------------------ editor de capa (equipe)
// Como no Instagram: escolher um quadro do vídeo ou enviar uma imagem, e ajustar o recorte da grade.
// O vídeo escolhido aqui NÃO é enviado: ele só fica no navegador para tirar o quadro.
export function EditorCapa({ item, aoFechar, aoSalvar }) {
  const [aba, setAba] = useState(item.formato === 'estatico' || item.formato === 'carrossel' ? 'imagem' : 'video');
  const [fonte, setFonte] = useState(null); // { url, tipo: 'imagem'|'video', largura, altura }
  const [quadro, setQuadro] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const [pos, setPos] = useState(item.capa_pos ?? 50);
  const [previa, setPrevia] = useState(null); // dataURL do quadro/imagem pronto
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [atualFalhou, setAtualFalhou] = useState(false);
  const video = useRef(null);
  const imagem = useRef(null);

  useEffect(() => () => fonte?.url && URL.revokeObjectURL(fonte.url), [fonte]);

  async function escolher(e, tipo) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    setErro('');
    if (tipo === 'imagem' && !/^image\/(png|jpe?g|webp|gif|avif|heic|heif)$/i.test(arquivo.type)) return setErro('Escolha uma imagem (JPG, PNG ou WebP).');
    if (tipo === 'video' && !arquivo.type.startsWith('video/')) return setErro('Escolha um arquivo de vídeo.');
    setPrevia(null);
    const url = URL.createObjectURL(arquivo);
    if (tipo === 'imagem') {
      // A imagem é decodificada aqui mesmo, antes de virar prévia (sem depender de um <img> na tela).
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
      } catch {
        URL.revokeObjectURL(url);
        return setErro('Não consegui abrir esta imagem. Tente JPG ou PNG.');
      }
      imagem.current = img;
      setFonte({ url, tipo });
      const c = desenhar(img);
      if (c) setPrevia(c.toDataURL('image/jpeg', 0.8));
      return;
    }
    setFonte({ url, tipo });
  }

  function desenhar(el) {
    const w = el.videoWidth || el.naturalWidth;
    const h = el.videoHeight || el.naturalHeight;
    if (!w || !h) return null;
    const escala = Math.min(1, 1920 / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * escala);
    c.height = Math.round(h * escala);
    c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
    return c;
  }

  function capturar() {
    const el = fonte?.tipo === 'video' ? video.current : imagem.current;
    return el ? desenhar(el) : null;
  }

  // No vídeo, a prévia acompanha o quadro escolhido; na imagem, é a própria imagem.
  function atualizarPrevia() {
    const c = capturar();
    if (c) setPrevia(c.toDataURL('image/jpeg', 0.8));
  }

  async function salvar() {
    setErro('');
    const c = capturar();
    if (!c) return setErro(fonte ? 'Espere o arquivo carregar e tente de novo.' : 'Escolha um quadro do vídeo ou uma imagem.');
    setEnviando(true);
    try {
      let blob = null;
      for (const q of [0.88, 0.8, 0.7, 0.6]) {
        blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', q));
        if (!blob || blob.type !== 'image/webp') blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
        if (blob && blob.size <= 1.9 * 1024 * 1024) break;
      }
      if (!blob || blob.size > 2 * 1024 * 1024) throw new Error('A capa ficou grande demais. Tente outra imagem.');
      await api(`conteudos/${item.id}/capa?pos=${pos}`, { metodo: 'POST', arquivo: blob });
      aoSalvar();
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
    }
  }

  async function salvarSoEnquadramento() {
    setEnviando(true);
    try {
      await api(`conteudos/${item.id}`, { metodo: 'POST', corpo: { capa_pos: pos } });
      aoSalvar();
    } catch (f) {
      setErro(f.message);
    } finally {
      setEnviando(false);
    }
  }

  async function voltarAoDrive() {
    setEnviando(true);
    try {
      await api(`conteudos/${item.id}/capa/remover`, { metodo: 'POST' });
      aoSalvar();
    } catch (f) {
      setErro(f.message);
      setEnviando(false);
    }
  }

  const imagemAtual = previa || (temCapaPossivel(item) && !atualFalhou ? urlCapa(item, { grande: true }) : null);
  const imgPrevia = imagemAtual ? <img src={imagemAtual} alt="" data-nova={previa ? '' : undefined} onError={() => !previa && setAtualFalhou(true)} /> : null;

  return (
    <Modal titulo="Capa do *post*." texto="Escolha um quadro do vídeo ou envie uma imagem. Depois ajuste como ela aparece na grade do perfil." aoFechar={aoFechar} largo>
      <div className="editor-capa">
        <div className="editor-capa-controles">
          <div className="pilulas" role="tablist" aria-label="Origem da capa">
            <button type="button" role="tab" className="pilula" aria-pressed={aba === 'video'} aria-selected={aba === 'video'} onClick={() => { setAba('video'); setFonte(null); setPrevia(null); }}>
              <Film size={15} aria-hidden="true" /> Quadro do vídeo
            </button>
            <button type="button" role="tab" className="pilula" aria-pressed={aba === 'imagem'} aria-selected={aba === 'imagem'} onClick={() => { setAba('imagem'); setFonte(null); setPrevia(null); }}>
              <ImagePlus size={15} aria-hidden="true" /> Enviar imagem
            </button>
          </div>

          {aba === 'video' ? (
            <>
              <label className="zona-arquivo">
                <input type="file" accept="video/*" onChange={(e) => escolher(e, 'video')} />
                <Upload size={20} aria-hidden="true" />
                <span><b>Escolha o vídeo no seu computador</b><small>Ele não é enviado: só o quadro escolhido vira capa.</small></span>
              </label>
              {fonte?.tipo === 'video' && (
                <div className="seletor-quadro">
                  <video
                    ref={video}
                    src={fonte.url}
                    muted
                    playsInline
                    preload="auto"
                    onLoadedMetadata={(e) => {
                      setDuracao(e.currentTarget.duration || 0);
                      e.currentTarget.currentTime = Math.min(0.5, (e.currentTarget.duration || 1) / 4);
                    }}
                    onSeeked={atualizarPrevia}
                  />
                  <label className="campo">
                    <span className="rotulo-range">Quadro: {formatarTempo(quadro)}</span>
                    <input
                      type="range"
                      min="0"
                      max={duracao || 0}
                      step="0.04"
                      value={quadro}
                      onChange={(e) => {
                        const t = Number(e.target.value);
                        setQuadro(t);
                        if (video.current) video.current.currentTime = t;
                      }}
                    />
                  </label>
                </div>
              )}
            </>
          ) : (
            <label className="zona-arquivo">
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => escolher(e, 'imagem')} />
              <ImagePlus size={20} aria-hidden="true" />
              <span><b>Escolha uma imagem</b><small>JPG, PNG ou WebP. Vertical (9:16) fica melhor.</small></span>
            </label>
          )}

          <label className="campo">
            <span className="rotulo-range">Enquadramento na grade</span>
            <input type="range" min="0" max="100" value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-describedby="dica-enquadramento" />
            <span className="campo-msg" id="dica-enquadramento">Arraste para escolher a parte da capa que aparece no perfil.</span>
          </label>
          <Aviso>{erro}</Aviso>
        </div>

        <div className="editor-capa-previas" aria-label="Prévias">
          <figure>
            <span className="previa previa-reels">{imgPrevia || <Clapperboard size={28} aria-hidden="true" />}</span>
            <figcaption>Reels</figcaption>
          </figure>
          <figure>
            <span className="previa previa-grade" style={{ '--pos': `${pos}%` }}>{imgPrevia || <Clapperboard size={22} aria-hidden="true" />}</span>
            <figcaption>Grade do perfil</figcaption>
          </figure>
        </div>
      </div>
      <div className="modal-acoes">
        {item.capa_propria && (
          <Botao type="button" variante="contorno" icone={item.drive_file_id ? RotateCcw : Trash2} onClick={voltarAoDrive} disabled={enviando}>
            {item.drive_file_id ? 'Usar a capa do Drive' : 'Remover capa'}
          </Botao>
        )}
        <span className="espaco" />
        <Botao type="button" variante="contorno" onClick={aoFechar}>Cancelar</Botao>
        {fonte ? (
          <Botao type="button" carregando={enviando} disabled={!previa} onClick={salvar}>Salvar capa</Botao>
        ) : (
          <Botao type="button" carregando={enviando} onClick={salvarSoEnquadramento} disabled={pos === (item.capa_pos ?? 50)}>Salvar enquadramento</Botao>
        )}
      </div>
    </Modal>
  );
}

function formatarTempo(s) {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;
}
