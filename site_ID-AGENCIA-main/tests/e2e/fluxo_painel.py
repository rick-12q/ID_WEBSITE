"""Teste de ponta a ponta do painel (Fase 1).

Pré-requisitos (ver README-PLATAFORMA.md, "Teste de ponta a ponta"):
  1. VITE_BASE=/ npm run build
  2. node tests/e2e/servidor-supabase-falso.mjs        (Supabase falso em :54321)
  3. npx wrangler pages dev dist --port 8788           (funções reais no workerd)
  4. python3 tests/e2e/fluxo_painel.py [pasta-das-capturas]
"""
import json
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

BASE = "http://127.0.0.1:8788"
SAIDA = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/capturas")
SAIDA.mkdir(parents=True, exist_ok=True)
falhas = []


def ok(cond, msg):
    print(("ok   " if cond else "FALHA") + " - " + msg)
    if not cond:
        falhas.append(msg)


def vigiar_console(page, erros):
    # 401/403 das chamadas à /api são respostas esperadas, não erros de código.
    page.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and erros.append(m.text))
    page.on("pageerror", lambda e: erros.append(str(e)))


with sync_playwright() as p:
    nav = p.chromium.launch()

    # ---------------- Cliente: primeiro acesso ----------------
    ctx = nav.new_context(viewport={"width": 1366, "height": 860})
    page = ctx.new_page()
    erros = []
    vigiar_console(page, erros)

    page.goto(f"{BASE}/painel/")
    expect(page).to_have_url(f"{BASE}/painel/entrar")
    ok(True, "sem sessão, /painel/ leva para /painel/entrar")
    page.wait_for_timeout(700)
    page.screenshot(path=str(SAIDA / "01-entrar-desktop.png"))

    page.get_by_label("E-mail").fill("cliente@teste.local")
    page.get_by_label("Senha", exact=True).fill("senha-temporaria-1")
    page.get_by_role("button", name="Entrar").click()
    expect(page).to_have_url(f"{BASE}/painel/senha")
    ok(True, "cliente com senha temporária vai para a troca obrigatória")
    page.goto(f"{BASE}/painel/cliente")
    expect(page).to_have_url(f"{BASE}/painel/senha")
    ok(True, "não dá para pular a troca de senha indo direto ao painel")
    page.screenshot(path=str(SAIDA / "02-trocar-senha.png"))
    page.get_by_label("Senha atual").fill("senha-temporaria-1")
    page.get_by_label("Senha nova", exact=True).fill("curta")
    page.get_by_label("Repita a senha nova").fill("curta")
    page.get_by_role("button", name="Salvar senha nova").click()
    expect(page.get_by_role("alert").first).to_contain_text("10 caracteres")
    ok(True, "senha fraca é recusada pelo servidor")
    page.get_by_label("Senha nova", exact=True).fill("minha senha nova da ID")
    page.get_by_label("Repita a senha nova").fill("minha senha nova da ID")
    page.get_by_role("button", name="Salvar senha nova").click()
    expect(page).to_have_url(f"{BASE}/painel/entrar?senha=trocada")
    ok(True, "troca de senha encerra a sessão e volta ao login")
    page.get_by_label("E-mail").fill("cliente@teste.local")
    page.get_by_label("Senha", exact=True).fill("minha senha nova da ID")
    page.get_by_role("button", name="Entrar").click()
    expect(page).to_have_url(f"{BASE}/painel/cliente")
    ok(True, "cliente entra com a senha nova e chega ao próprio painel")
    page.goto(f"{BASE}/painel/admin")
    expect(page).to_have_url(f"{BASE}/painel/cliente")
    ok(True, "cliente que tenta abrir /painel/admin volta para a área dele")
    page.wait_for_timeout(500)
    page.screenshot(path=str(SAIDA / "03-cliente-inicio.png"))
    page.get_by_role("button", name="Sair", exact=True).click()
    expect(page).to_have_url(f"{BASE}/painel/entrar")

    # 3 senhas erradas: o servidor passa a exigir o Turnstile
    for _ in range(3):
        page.get_by_label("E-mail").fill("cliente@teste.local")
        page.get_by_label("Senha", exact=True).fill("senha-errada-xx")
        page.get_by_role("button", name="Entrar").click()
        page.wait_for_timeout(300)
    texto = page.locator(".acesso-caixa").inner_text()
    ok("E-mail ou senha incorretos." in texto, "senha errada mostra mensagem genérica")
    ok("anti-robô" in texto, "após 3 erros, a tela pede a verificação anti-robô")
    page.screenshot(path=str(SAIDA / "04-entrar-erros.png"))
    page.get_by_label("Senha", exact=True).fill("minha senha nova da ID")
    page.get_by_role("button", name="Entrar").click()
    page.wait_for_timeout(400)
    ok("/painel/entrar" in page.url and "robô" in page.locator(".acesso-caixa").inner_text(),
       "mesmo com a senha certa, sem Turnstile o login não passa")
    ctx.close()

    # ---------------- Admin: MFA obrigatório ----------------
    ctx = nav.new_context(viewport={"width": 1366, "height": 860})
    page = ctx.new_page()
    vigiar_console(page, erros)
    page.goto(f"{BASE}/painel/entrar")
    page.get_by_label("E-mail").fill("admin@teste.local")
    page.get_by_label("Senha", exact=True).fill("senha-admin-forte")
    page.get_by_role("button", name="Entrar").click()
    expect(page).to_have_url(f"{BASE}/painel/mfa/cadastrar")
    ok(True, "admin sem autenticador vai direto para o cadastro de MFA")
    expect(page.locator("img.qr")).to_be_visible()
    ok(page.evaluate("document.querySelector('img.qr').naturalWidth") > 0, "QR code renderiza como imagem")
    page.wait_for_timeout(700)
    page.screenshot(path=str(SAIDA / "05-cadastrar-mfa.png"))

    # Cookie de sessão: HttpOnly, Secure, SameSite=Strict, invisível ao JavaScript
    cookies = {c["name"]: c for c in ctx.cookies()}
    c = cookies.get("__Host-id_sessao")
    ok(c is not None and c["httpOnly"] and c["secure"] and c["sameSite"] == "Strict",
       "cookie __Host-id_sessao é HttpOnly + Secure + SameSite=Strict")
    ok("id_sessao" not in page.evaluate("document.cookie"), "o JavaScript da página não enxerga o cookie")
    ok(page.evaluate("Object.keys(localStorage).length") == 0, "nada gravado no localStorage")

    # Tentar pular o MFA indo direto para o painel
    page.goto(f"{BASE}/painel/admin")
    expect(page).to_have_url(f"{BASE}/painel/mfa/cadastrar")
    ok(True, "sem MFA, /painel/admin volta para o cadastro do autenticador")

    # CSRF: POST sem o token é recusado mesmo com o cookie válido
    r = page.evaluate("""async () => {
        const r = await fetch('/api/logout', {method:'POST', headers:{'content-type':'application/json'}, body:'{}'});
        return [r.status, await r.json()];
    }""")
    ok(r[0] == 403 and r[1]["erro"] == "csrf", "POST sem token CSRF é recusado (403)")

    page.get_by_label("Código do app").fill("000000")
    page.get_by_role("button", name="Ativar e entrar").click()
    expect(page.get_by_role("alert").first).to_contain_text("Código incorreto")
    ok(True, "código errado é recusado")
    page.get_by_label("Código do app").fill("123456")
    page.get_by_role("button", name="Ativar e entrar").click()
    expect(page).to_have_url(f"{BASE}/painel/admin")
    ok(True, "código certo leva ao painel admin")
    page.wait_for_timeout(600)
    page.screenshot(path=str(SAIDA / "06-admin-inicio.png"))

    sessao = page.evaluate("fetch('/api/sessao').then(r => r.json())")
    ok(sessao.get("aal") == "aal2" and sessao.get("papel") == "admin", "sessão do admin está em aal2")
    ok("access_token" not in json.dumps(sessao) and "eyJ" not in json.dumps(sessao), "/api/sessao não devolve tokens")

    page.get_by_role("link", name="Configurações").click()
    expect(page).to_have_url(f"{BASE}/painel/admin/configuracoes")
    page.wait_for_timeout(500)
    page.screenshot(path=str(SAIDA / "07-admin-configuracoes.png"))

    # Itens das próximas fases estão desativados (não são links)
    ok(page.locator(".lateral-item.desativado").count() == 7, "7 itens de fases futuras aparecem desativados")

    # Recarregar mantém a sessão (cookie), sem nada no armazenamento do navegador
    page.reload()
    expect(page).to_have_url(f"{BASE}/painel/admin/configuracoes")
    ok(True, "recarregar a página mantém a sessão")

    # Sair
    page.get_by_role("button", name="Sair", exact=True).click()
    expect(page).to_have_url(f"{BASE}/painel/entrar")
    ok(all(c["name"] != "__Host-id_sessao" for c in ctx.cookies()), "sair apaga o cookie de sessão")
    page.goto(f"{BASE}/painel/admin")
    expect(page).to_have_url(f"{BASE}/painel/entrar")
    ok(True, "depois de sair, /painel/admin volta para o login")

    # Novo login: agora precisa só verificar o código
    page.get_by_label("E-mail").fill("admin@teste.local")
    page.get_by_label("Senha", exact=True).fill("senha-admin-forte")
    page.get_by_role("button", name="Entrar").click()
    expect(page).to_have_url(f"{BASE}/painel/mfa/verificar")
    ok(True, "no login seguinte, o admin passa pela verificação do código")
    page.screenshot(path=str(SAIDA / "08-verificar-mfa.png"))
    ctx.close()

    # ---------------- Celular ----------------
    ctx = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    vigiar_console(page, erros)
    page.goto(f"{BASE}/painel/entrar")
    page.screenshot(path=str(SAIDA / "09-entrar-celular.png"))
    page.get_by_label("E-mail").fill("admin@teste.local")
    page.get_by_label("Senha", exact=True).fill("senha-admin-forte")
    page.get_by_role("button", name="Entrar").click()
    expect(page).to_have_url(f"{BASE}/painel/mfa/verificar")
    page.get_by_label("Código do app").fill("123456")
    page.get_by_role("button", name="Confirmar").click()
    expect(page).to_have_url(f"{BASE}/painel/admin")
    page.wait_for_timeout(500)
    page.screenshot(path=str(SAIDA / "10-admin-celular.png"))
    page.get_by_role("button", name="Abrir menu").click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(SAIDA / "11-menu-celular.png"))
    largura = page.evaluate("document.documentElement.scrollWidth")
    ok(largura <= 390, f"sem rolagem horizontal no celular (largura {largura})")
    ctx.close()

    # ---------------- Site público intacto ----------------
    ctx = nav.new_context(viewport={"width": 1366, "height": 860})
    page = ctx.new_page()
    erros_site = []
    vigiar_console(page, erros_site)
    page.goto(f"{BASE}/")
    page.wait_for_timeout(2500)
    page.screenshot(path=str(SAIDA / "12-site-home.png"))
    ok(page.title() == "ID · Agência Identidade", "site público abre com o título original")
    ok(not erros_site, f"site público sem erros no console {erros_site}")
    ctx.close()

    nav.close()

ok(not erros, f"painel sem erros de JavaScript/CSP no console {erros}")
print(f"\n{len(falhas)} falha(s)")
sys.exit(1 if falhas else 0)
