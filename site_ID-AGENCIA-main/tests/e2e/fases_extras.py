"""Fases 3 a 6 do teste de ponta a ponta (importado por painel.py)."""
import re
from pathlib import Path

from playwright.sync_api import expect

import apoio as P

RAIZ = Path(__file__).resolve().parents[2]
BRANDBOOK_ID = (RAIZ / "src/painel/modelos/brandbook-referencia.html").read_text(encoding="utf-8")
HTML_MALICIOSO = """<!DOCTYPE html><html><head><style>body{font-family:sans-serif}</style></head><body>
<h1 id="topo">Documento de teste</h1>
<script>parent.document.title='INVADIDO';</script>
<img src="x" onerror="parent.document.title='INVADIDO2'">
<a href="javascript:parent.document.title='INVADIDO3'">link ruim</a>
<iframe src="https://example.com"></iframe>
<button data-hex="#566746" onclick="copyHex(this)">Verde ID</button>
<a href="https://example.com/externo">Site externo</a>
</body></html>"""


def fase3(nav):
    ctx, page = P.admin_logada(nav)
    page.get_by_role("link", name="Cronogramas").click()
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    expect(page.get_by_text("Nada neste mês.")).to_be_visible()
    page.get_by_role("button", name="Nova atividade").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("Título *").fill("Gravação de reels")
    d.get_by_label("Horário").fill("14:30")
    d.get_by_label("Categoria").select_option("gravacao")
    d.get_by_label("Descrição").fill("Trazer jaleco.\nLocal: consultório 2.")
    d.get_by_role("button", name="Criar").click()
    expect(page.locator(".card-atividade")).to_have_count(1)
    P.ok(True, "admin cria atividade no cronograma")

    page.get_by_role("button", name="Nova atividade").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("Título *").fill("Reunião de pauta")
    d.get_by_label("Categoria").select_option("reuniao")
    d.get_by_role("button", name="Criar").click()
    expect(page.locator(".card-atividade")).to_have_count(2)

    # Arrastar entre colunas (mouse) e mover pelo seletor (teclado/celular)
    card = page.locator(".card-atividade", has_text="Gravação de reels")
    card.drag_to(page.locator('.coluna[aria-label^="Em andamento:"]'))
    expect(page.locator('.coluna[aria-label^="Em andamento:"]').locator(".card-atividade")).to_have_count(1)
    P.ok(True, "arrastar o card muda a coluna")
    page.locator(".card-atividade", has_text="Reunião de pauta").locator("select").select_option("concluida")
    expect(page.locator('.coluna[aria-label^="Concluída:"]').locator(".card-atividade")).to_have_count(1)
    P.ok(True, "mover pelo seletor (acessível) muda a coluna")
    page.reload()
    expect(page.locator('.coluna[aria-label^="Em andamento:"]').locator(".card-atividade")).to_have_count(1)
    P.ok(True, "movimentações persistem depois de recarregar")
    P.foto(page, "20-cronograma-quadro")
    page.get_by_role("button", name="Calendário").click()
    expect(page.locator(".cal-item")).to_have_count(2)
    P.ok(True, "calendário mostra as atividades do mês")
    P.foto(page, "21-cronograma-calendario")

    # Estratégias
    page.goto(f"{P.BASE}/painel/admin/estrategias")
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    page.get_by_role("button", name=re.compile("^Brandbook")).click()
    page.get_by_label("HTML gerado pela IA").fill(BRANDBOOK_ID)
    page.get_by_role("button", name="Salvar rascunho").click()
    expect(page.get_by_text("Rascunho salvo")).to_be_visible()
    P.ok(True, "rascunho do Brandbook (216 KB) salvo")
    page.get_by_role("button", name="Pré-visualizar").click()
    quadro = page.frame_locator("dialog.modal[open] iframe.visualizador")
    expect(quadro.locator("[data-id-copiar]").first).to_be_visible(timeout=10000)
    P.ok(True, "pré-visualização renderiza o Brandbook no visualizador isolado")
    P.foto(page, "22-estrategia-previa")
    quadro.locator("[data-id-copiar]").first.click()
    page.wait_for_timeout(500)
    copiado = page.evaluate("navigator.clipboard.readText()")
    P.ok(re.fullmatch(r"#[0-9A-Fa-f]{6}", copiado.strip()) is not None, f"botão de cor copia o HEX ({copiado.strip()})")
    quadro.locator("[data-id-copiar-de='css-tokens']").click()
    page.wait_for_timeout(500)
    P.ok("--" in page.evaluate("navigator.clipboard.readText()"), "botão 'Copiar' do bloco de tokens copia o código")
    page.locator("dialog.modal[open]").get_by_role("button", name="Fechar").click()

    # HTML malicioso: nada executa, nada escapa do iframe
    titulo = page.title()
    page.get_by_label("HTML gerado pela IA").fill(HTML_MALICIOSO)
    page.get_by_role("button", name="Pré-visualizar").click()
    quadro = page.frame_locator("dialog.modal[open] iframe.visualizador")
    expect(quadro.locator("h1")).to_have_text("Documento de teste")
    page.wait_for_timeout(800)
    P.ok(page.title() == titulo, "scripts e onerror do HTML colado não executam")
    P.ok(quadro.locator("body iframe").count() == 0 and quadro.locator("body script").count() == 0, "iframe e script removidos do documento")
    acessos = page.frame(url=re.compile("/visualizador/")).evaluate(
        "() => { const r = {}; try { r.cookie = document.cookie; } catch (e) { r.cookie = 'bloqueado'; } "
        "try { localStorage.length; r.ls = 'acessivel'; } catch (e) { r.ls = 'bloqueado'; } "
        "try { r.pai = parent.document.title; } catch (e) { r.pai = 'bloqueado'; } return r; }"
    )
    P.ok(acessos["pai"] == "bloqueado" and acessos["ls"] == "bloqueado" and acessos["cookie"] in ("", "bloqueado"),
         f"visualizador não acessa painel, cookies nem localStorage ({acessos})")
    status_api = page.frame(url=re.compile("/visualizador/")).evaluate(
        "() => fetch('/api/clientes').then(r => r.status).catch(() => 'bloqueado')"
    )
    P.ok(status_api in ("bloqueado", 401), f"visualizador não chama a /api com a sessão ({status_api})")
    quadro.get_by_text("Site externo").click()
    expect(page.get_by_text("Abrir link externo?")).to_be_visible()
    P.ok(True, "link externo pede confirmação no painel")
    page.locator("dialog.modal[open]").last.get_by_role("button", name="Cancelar").click()
    page.locator("dialog.modal[open]").get_by_role("button", name="Fechar").click()

    # Publicar o Brandbook real
    page.get_by_label("HTML gerado pela IA").fill(BRANDBOOK_ID)
    page.get_by_role("button", name="Publicar para o cliente").click()
    page.locator("dialog.modal[open]").get_by_role("button", name="Publicar").click()
    expect(page.get_by_text("Publicado. O cliente já pode ver.")).to_be_visible()
    P.ok(True, "admin publica o Brandbook")

    page.get_by_role("button", name="Estratégias").first.click()
    page.get_by_role("button", name="Copiar").first.click()
    page.wait_for_timeout(300)
    P.ok("REGRAS TÉCNICAS" in page.evaluate("navigator.clipboard.readText()"), "prompt do Brandbook copiado com um clique")
    P.foto(page, "23-estrategias-admin")
    ctx.close()

    # Cliente vê o publicado (e só ele)
    ctx, page = P.cliente_logado(nav)
    page.get_by_role("link", name="Estratégias").click()
    expect(page.locator(".card-estrategia")).to_have_count(1)
    P.ok(True, "cliente vê só a estratégia publicada")
    page.locator(".card-estrategia").click()
    quadro = page.frame_locator("iframe.visualizador")
    expect(quadro.locator("[data-id-copiar]").first).to_be_visible(timeout=10000)
    P.foto(page, "24-cliente-brandbook")
    quadro.locator("[data-id-copiar]").first.click()
    page.wait_for_timeout(400)
    P.ok(re.fullmatch(r"#[0-9A-Fa-f]{6}", page.evaluate("navigator.clipboard.readText()").strip()) is not None, "cliente copia cor do Brandbook")
    page.get_by_role("link", name="Cronograma").click()
    expect(page.locator(".card-atividade")).to_have_count(2)
    P.ok(page.locator(".card-atividade select").count() == 0, "cliente vê o cronograma sem controles de edição")
    page.locator(".card-abrir").first.click()
    expect(page.locator("dialog.modal[open]")).to_be_visible()
    P.foto(page, "25-cliente-cronograma")
    ctx.close()

    # Outro cliente não vê nada da Aurora
    ctx, page = P.cliente_logado(nav, "bruno@bruma.test", "Senha-Bruma-2026")
    page.get_by_role("link", name="Estratégias").click()
    expect(page.get_by_text("Em preparação.")).to_be_visible()
    page.get_by_role("link", name="Cronograma").click()
    expect(page.get_by_text("Nada neste mês.")).to_be_visible()
    P.ok(True, "outro cliente não vê estratégias nem cronograma da Aurora")
    ctx.close()


FASES = [fase3]


def fase4a6(nav):
    ctx, page = P.admin_logada(nav)
    page.goto(f"{P.BASE}/painel/admin/conteudos")
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    page.get_by_role("button", name="Novo post").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("Título *").fill("Reels de boas-vindas")
    d.get_by_label("Link do vídeo no Google Drive").fill("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view")
    d.get_by_label("Legenda").fill("Bem-vindos à Aurora!")
    d.get_by_role("button", name="Criar").click()
    expect(page.locator(".post")).to_have_count(1)
    P.foto(page, "30-conteudo-admin")
    page.goto(f"{P.BASE}/painel/admin/metricas")
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    for mes, seg in (("2026-11", "1200"), ("2026-12", "1500")):
        page.get_by_role("button", name="Lançar mês").click()
        d = page.locator("dialog.modal[open]")
        d.get_by_label("Mês *").fill(mes)
        d.get_by_label("Seguidores").fill(seg)
        d.get_by_role("button", name="Salvar").click()
        expect(page.locator("dialog.modal[open]")).to_have_count(0)
    expect(page.locator("svg.grafico circle")).to_have_count(2)
    P.ok("+25%" in page.locator(".tabela").first.inner_text(), "comparação de períodos calcula a variação")
    P.foto(page, "31-metricas")
    ctx.close()

    ctx, page = P.cliente_logado(nav)
    expect(page.locator(".sino-desktop .sino-contagem")).to_be_visible()
    P.ok(True, "cliente recebe notificação (sino)")
    page.get_by_role("link", name="Conteúdo mensal").click()
    page.locator(".post").first.click()
    d = page.locator("dialog.modal[open]")
    P.ok(d.locator("iframe").count() == 0, "vídeo do Drive só carrega após clique")
    d.get_by_role("button", name="Solicitar ajustes").click()
    d.get_by_label("O que precisa mudar? *").fill("Trocar a música de fundo")
    d.get_by_role("button", name="Enviar pedido de ajuste").click()
    expect(d.get_by_text("Ajustes solicitados").first).to_be_visible()
    P.ok(True, "cliente pede ajuste com comentário")
    P.foto(page, "32-cliente-ajuste")
    page.goto(f"{P.BASE}/painel/cliente/privacidade")
    page.get_by_label("Descreva o pedido *").fill("Quero uma cópia dos meus dados.")
    page.get_by_role("button", name="Enviar solicitação").click()
    expect(page.get_by_text("Solicitação enviada")).to_be_visible()
    P.ok(True, "titular envia solicitação LGPD")
    ctx.close()

    ctx, page = P.admin_logada(nav)
    page.goto(f"{P.BASE}/painel/admin/aprovacoes/videos?status=ajustes")
    expect(page.get_by_text("Reels de boas-vindas")).to_be_visible()
    P.ok(True, "equipe vê o pedido de ajuste na visão de aprovações")
    page.goto(f"{P.BASE}/painel/admin/privacidade")
    expect(page.get_by_text("Quero uma cópia dos meus dados.")).to_be_visible()
    P.ok(True, "equipe vê a solicitação LGPD")
    ctx.close()


FASES.append(fase4a6)


def site_e_painel(nav):
    for celular in (False, True):
        ctx, page = P.nova_pagina(nav, celular)
        page.goto(f"{P.BASE}/")
        expect(page.locator(".topo-cliente" if not celular else "#abrir-menu")).to_be_visible()
        P.foto(page, f"40-site-deslogado-{'cel' if celular else 'pc'}")
        ctx.close()
        ctx, page = P.cliente_logado(nav, celular=celular)
        if celular:
            page.get_by_role("button", name="Abrir menu").click()
        page.get_by_role("link", name="Voltar para o site").click()
        if celular:
            page.get_by_role("button", name="Menu").click()
            alvo = page.locator(".menu-cliente")
        else:
            alvo = page.locator(".topo-cliente")
        expect(alvo.locator(".avatar")).to_be_visible()
        P.ok(True, f"site mostra a marca de quem está logado ({'celular' if celular else 'pc'})")
        P.foto(page, f"41-site-logado-{'cel' if celular else 'pc'}")
        alvo.click()
        expect(page).to_have_url(f"{P.BASE}/painel/cliente")
        P.ok(True, "botão do topo volta ao painel")
        ctx.close()


FASES.append(site_e_painel)


def autocadastro(nav):
    ctx, page = P.nova_pagina(nav, celular=True)
    page.goto(f"{P.BASE}/painel/entrar")
    page.get_by_role("link", name="Criar conta").click()
    page.get_by_label("Seu nome").fill("Helena Prado")
    page.get_by_label("Empresa").fill("Ateliê Prado")
    page.get_by_label("E-mail").fill("helena@atelie.test")
    page.get_by_label("Senha", exact=True).fill("Atelie-Novo-2027!")
    page.get_by_label("Repita a senha").fill("Atelie-Novo-2027!")
    P.foto(page, "50-cadastro-celular")
    page.get_by_role("button", name="Criar conta").click()
    expect(page).to_have_url(f"{P.BASE}/painel/aguardando")
    P.ok(True, "cliente cria a própria conta e fica aguardando aprovação")
    P.foto(page, "51-aguardando")

    ctx2, adm = P.admin_logada(nav)
    adm.goto(f"{P.BASE}/painel/admin/clientes")
    expect(adm.get_by_text("Ateliê Prado")).to_be_visible()
    P.foto(adm, "52-pedidos-admin")
    adm.locator(".lista-pedidos li", has_text="Ateliê Prado").get_by_role("button", name="Aprovar").click()
    adm.locator("dialog.modal[open]").get_by_role("button", name="Aprovar acesso").click()
    expect(adm).to_have_url(P.re.compile(r"/painel/admin/clientes/[0-9a-f-]{36}$"))
    P.ok(True, "admin aprova e cai na ficha do novo cliente")
    ctx2.close()

    page.get_by_role("button", name="Verificar agora").click()
    expect(page).to_have_url(f"{P.BASE}/painel/cliente")
    P.ok(True, "depois da aprovação, o cliente entra no painel")
    ctx.close()


FASES.append(autocadastro)
