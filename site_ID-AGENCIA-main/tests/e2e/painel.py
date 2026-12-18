"""Teste de ponta a ponta do painel, num navegador real (Chromium).

Roda com: bash scripts/e2e.sh [pasta-das-capturas]
O script sobe Postgres temporário + Supabase local (RLS real) + funções no wrangler.
Contas de teste: ver tests/e2e/semear.mjs. Código do autenticador de teste: 123456.
"""
import re
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from apoio import *  # noqa: F401,F403
from apoio import falhas, erros_console
import apoio


# ------------------------------------------------------------------ Fase 1 + MFA sob demanda
def fase1(nav):
    ctx, page = nova_pagina(nav)
    page.goto(f"{BASE}/painel/")
    expect(page).to_have_url(f"{BASE}/painel/entrar")
    ok(True, "sem sessão, /painel/ leva para /painel/entrar")
    foto(page, "01-entrar")

    entrar(page, "duda@id.test", "Senha-da-Duda-2026")
    expect(page).to_have_url(f"{BASE}/painel/admin")
    ok(True, "admin entra só com senha (MFA não é exigido no login)")
    expect(page.get_by_text("Confirme com o código para ver os clientes")).to_be_visible()
    ok(True, "dashboard em aal1 mostra o pedido de confirmação")
    foto(page, "02-admin-aal1")

    cookies = {c["name"]: c for c in ctx.cookies()}
    c = cookies.get("__Host-id_sessao")
    ok(c is not None and c["httpOnly"] and c["secure"] and c["sameSite"] == "Strict", "cookie de sessão HttpOnly + Secure + SameSite=Strict")
    ok("id_sessao" not in page.evaluate("document.cookie"), "o JavaScript não enxerga o cookie")
    ok(page.evaluate("Object.keys(localStorage).length + Object.keys(sessionStorage).length") == 0, "nada no localStorage/sessionStorage")
    r = page.evaluate("""async () => { const r = await fetch('/api/logout', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'}); return [r.status, (await r.json()).erro]; }""")
    ok(r == [403, "csrf"], "POST sem token CSRF é recusado")

    # Operação administrativa direto pela URL: abre o modal do código (step-up) e depois carrega.
    page.goto(f"{BASE}/painel/admin/clientes")
    expect(page.locator("dialog.modal[open]")).to_be_visible()
    ok(True, "abrir Clientes em aal1 pede o código (MFA sob demanda)")
    foto(page, "03-mfa-sob-demanda")
    confirmar_codigo(page, "000000")
    expect(page.locator("dialog.modal[open]").get_by_role("alert")).to_contain_text("Código incorreto")
    ok(True, "código errado é recusado")
    confirmar_codigo(page)
    expect(page.get_by_text("Clínica Aurora")).to_be_visible()
    ok(True, "código certo libera e a lista carrega sem recarregar a página")
    s = page.evaluate("fetch('/api/sessao').then(r => r.json())")
    ok(s.get("aal") == "aal2", "sessão elevada para aal2")
    ok("eyJ" not in str(s), "/api/sessao não devolve tokens")
    ctx.close()

    # Isa: ainda sem autenticador → modal de cadastro com QR
    ctx, page = nova_pagina(nav)
    entrar(page, "isa@id.test", "Senha-da-Isa-2026")
    expect(page).to_have_url(f"{BASE}/painel/admin")
    page.get_by_role("button", name="Confirmar agora").click()
    expect(page.locator("dialog.modal[open] img.qr")).to_be_visible()
    ok(page.evaluate("document.querySelector('dialog img.qr').naturalWidth") > 0, "sem autenticador: modal mostra o QR para cadastrar")
    foto(page, "04-mfa-cadastro")
    confirmar_codigo(page)
    expect(page.locator(".indicadores")).to_be_visible()
    ok(True, "cadastro do autenticador libera o dashboard")
    ctx.close()

    # Cliente não acessa área admin
    ctx, page = cliente_logado(nav)
    page.goto(f"{BASE}/painel/admin/clientes")
    expect(page).to_have_url(f"{BASE}/painel/cliente")
    ok(True, "cliente que abre /painel/admin/clientes volta para a área dele")
    r = page.evaluate("fetch('/api/clientes').then(r => r.status)")
    ok(r == 403, "cliente chamando /api/clientes direto recebe 403")
    ctx.close()


# ------------------------------------------------------------------ Fase 2
def fase2(nav):
    ctx, page = admin_logada(nav)
    foto(page, "10-admin-dashboard")
    page.get_by_role("link", name="Clientes", exact=True).click()
    expect(page.get_by_text("Clínica Aurora")).to_be_visible()
    foto(page, "11-clientes-lista")

    page.get_by_label("Buscar cliente").fill("bruma")
    expect(page.locator(".item-cliente")).to_have_count(1)
    ok(True, "busca filtra a lista")
    page.get_by_label("Buscar cliente").fill("")

    page.get_by_role("button", name="Novo cliente").first.click()
    d = page.locator("dialog.modal[open]")
    d.get_by_role("button", name="Cadastrar").click()
    expect(d.get_by_role("alert").first).to_contain_text("nome da empresa")
    ok(True, "cadastro sem nome mostra erro do servidor no campo")
    d.get_by_label("Nome da empresa *").fill("Estúdio <b>Teste</b>")
    d.get_by_label("E-mail do contato").fill("contato@estudio.test")
    d.get_by_label("Cor principal", exact=True).fill("#7A3E9D")
    foto(page, "12-novo-cliente")
    d.get_by_role("button", name="Cadastrar").click()
    expect(page).to_have_url(re.compile(r"/painel/admin/clientes/[0-9a-f-]{36}$"))
    ok(page.locator("h1").inner_text() == "Estúdio <b>Teste</b>", "nome com HTML aparece como texto (sem injeção)")
    foto(page, "13-cliente-detalhe")

    # Logo
    page.locator("input[type=file]").set_input_files(files=[{"name": "logo.png", "mimeType": "image/png", "buffer": PNG}])
    expect(page.locator(".logo-envio img")).to_be_visible()
    page.wait_for_function("document.querySelector('.logo-envio img')?.complete")
    ok(page.evaluate("document.querySelector('.logo-envio img').naturalWidth") > 0, "logo enviada aparece (servida pela /api)")
    page.locator("input[type=file]").set_input_files(files=[{"name": "falsa.png", "mimeType": "image/png", "buffer": b"<svg onload=alert(1)>"}])
    expect(page.get_by_text("Use PNG, JPG ou WebP.")).to_be_visible()
    ok(True, "arquivo que não é imagem é recusado mesmo com extensão .png")

    # Acesso
    page.get_by_role("tab", name="Acesso").click()
    page.get_by_role("button", name="Criar acesso").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_role("button", name="Criar acesso").click()
    expect(page.locator("dialog.modal[open] .senha-revelada code")).to_be_visible()
    senha = page.locator("dialog.modal[open] .senha-revelada code").inner_text()
    ok(re.fullmatch(r"[A-Za-z2-9]{4}(-[A-Za-z2-9]{4}){3}", senha) is not None, "senha temporária gerada e mostrada uma vez")
    foto(page, "14-senha-temporaria")
    page.get_by_role("button", name="Pronto").click()
    expect(page.get_by_text("Aguardando troca da senha temporária")).to_be_visible()
    url_cliente = page.url

    # Histórico
    page.get_by_role("tab", name="Histórico").click()
    expect(page.locator(".linha-tempo li").first).to_contain_text("Duda")
    ok(True, "histórico mostra quem fez cada ação")
    foto(page, "15-historico")
    ctx.close()

    # Novo cliente: primeiro acesso com a senha temporária
    ctx2, p2 = nova_pagina(nav)
    entrar(p2, "contato@estudio.test", senha)
    expect(p2).to_have_url(f"{BASE}/painel/senha")
    ok(True, "senha temporária leva à troca obrigatória")
    p2.get_by_label("Senha atual").fill(senha)
    p2.get_by_label("Senha nova", exact=True).fill("minha senha nova do estudio")
    p2.get_by_label("Repita a senha nova").fill("minha senha nova do estudio")
    p2.get_by_role("button", name="Salvar senha nova").click()
    expect(p2).to_have_url(f"{BASE}/painel/entrar?senha=trocada")
    entrar(p2, "contato@estudio.test", "minha senha nova do estudio")
    expect(p2).to_have_url(f"{BASE}/painel/cliente")
    expect(p2.locator(".cabeca-cliente img")).to_be_visible()
    ok(True, "cliente novo entra e vê a própria logo")
    foto(p2, "16-cliente-inicio")

    # Suspender corta o acesso na hora
    ctx, page = admin_logada(nav)
    page.goto(re.sub(r"/(historico|acesso)$", "", url_cliente))
    page.get_by_role("button", name="Suspender").click()
    page.locator("dialog.modal[open]").get_by_role("button", name="Suspender").click()
    expect(page.get_by_text("Suspenso").first).to_be_visible()
    p2.reload()
    expect(p2).to_have_url(f"{BASE}/painel/entrar")
    ok(True, "cliente suspenso perde a sessão aberta")
    page.get_by_role("button", name="Reativar").click()
    page.locator("dialog.modal[open]").get_by_role("button", name="Reativar").click()
    expect(page.get_by_role("button", name="Suspender")).to_be_visible()
    ctx.close()
    ctx2.close()

    # Celular
    ctx, page = admin_logada(nav, celular=True)
    page.goto(f"{BASE}/painel/admin/clientes")
    expect(page.get_by_text("Clínica Aurora")).to_be_visible()
    foto(page, "17-clientes-celular")
    ok(page.evaluate("document.documentElement.scrollWidth") <= 390, "lista de clientes sem rolagem horizontal no celular")
    ctx.close()


def sessao(nav):
    """Itens do antigo fluxo_painel.py que continuam valendo."""
    # Troca obrigatória: não dá para pular; senha fraca é recusada
    ctx, page = admin_logada(nav)
    page.goto(f"{BASE}/painel/admin/clientes")
    page.get_by_text("Café Bruma").click()
    page.get_by_role("tab", name="Acesso").click()
    page.get_by_role("button", name="Gerar nova senha").click()
    page.locator("dialog.modal[open]").get_by_role("button", name="Gerar").click()
    temp = page.locator("dialog.modal[open] .senha-revelada code").inner_text()
    ctx.close()
    ctx, page = nova_pagina(nav)
    entrar(page, "bruno@bruma.test", temp)
    expect(page).to_have_url(f"{BASE}/painel/senha")
    page.goto(f"{BASE}/painel/cliente")
    expect(page).to_have_url(f"{BASE}/painel/senha")
    ok(True, "não dá para pular a troca de senha indo direto ao painel")
    page.get_by_label("Senha atual").fill(temp)
    page.get_by_label("Senha nova", exact=True).fill("curta")
    page.get_by_label("Repita a senha nova").fill("curta")
    page.get_by_role("button", name="Salvar senha nova").click()
    expect(page.get_by_role("alert").first).to_contain_text("10 caracteres")
    ok(True, "senha fraca é recusada pelo servidor")
    ctx.close()

    # Recarregar mantém a sessão; sair apaga o cookie
    ctx, page = cliente_logado(nav)
    page.goto(f"{BASE}/painel/cliente/conta")
    page.reload()
    expect(page).to_have_url(f"{BASE}/painel/cliente/conta")
    ok(True, "recarregar a página mantém a sessão")
    page.get_by_role("button", name="Sair", exact=True).click()
    expect(page).to_have_url(f"{BASE}/painel/entrar")
    ok(all(c["name"] != "__Host-id_sessao" for c in ctx.cookies()), "sair apaga o cookie de sessão")
    page.goto(f"{BASE}/painel/cliente")
    expect(page).to_have_url(f"{BASE}/painel/entrar")
    ok(True, "depois de sair, o painel volta para o login")
    page.goto(f"{BASE}/")
    ok(page.title() == "ID · Agência Identidade", "site público abre com o título original")
    ctx.close()

    # Por último: as falhas de login ativam a espera progressiva para este IP.
    ctx, page = nova_pagina(nav)
    for _ in range(3):
        page.goto(f"{BASE}/painel/entrar")
        page.get_by_label("E-mail").fill("ninguem@teste.test")
        page.get_by_label("Senha", exact=True).fill("senha-errada-xx")
        page.get_by_role("button", name="Entrar").click()
        page.wait_for_timeout(400)
    texto = page.locator(".acesso-caixa").inner_text()
    ok("E-mail ou senha incorretos." in texto, "senha errada mostra mensagem genérica")
    ok("anti-robô" in texto, "após 3 erros, a tela pede a verificação anti-robô")
    ctx.close()



FASES = [fase1, fase2]
try:
    import fases_extras  # fases 3–6, mesmo diretório
    FASES += fases_extras.FASES
except ImportError:
    pass
FASES.append(sessao)

with sync_playwright() as p:
    nav = p.chromium.launch()
    for fase in FASES:
        print(f"\n== {fase.__name__}")
        try:
            fase(nav)
        except Exception as e:  # noqa: BLE001
            ok(False, f"{fase.__name__} interrompida: {e}")
            try:
                apoio.paginas[-1].screenshot(path=str(SAIDA / f"erro-{fase.__name__}.png"))
            except Exception:  # noqa: BLE001
                pass
    # Site público continua no ar
    ctx, page = nova_pagina(nav)
    page.goto(f"{BASE}/")
    ok(page.title() != "" and page.locator("header").count() > 0, "site institucional continua abrindo")
    ctx.close()
    nav.close()

ok(not erros_console, f"sem erros de JavaScript no console ({len(erros_console)})")
for e in erros_console[:10]:
    print("   console:", e[:200])
print(f"\n{len(falhas)} falha(s)")
sys.exit(1 if falhas else 0)
