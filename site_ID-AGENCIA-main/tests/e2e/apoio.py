"""Funções de apoio do teste de ponta a ponta."""
import re
import sys
from pathlib import Path

from playwright.sync_api import expect

BASE = "http://127.0.0.1:8788"
SAIDA = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/capturas")
SAIDA.mkdir(parents=True, exist_ok=True)
falhas = []
paginas = []  # para capturar a tela quando uma etapa falha
erros_console = []
def _png(cor=(47, 93, 98)):
    import struct, zlib
    largura = altura = 32
    linhas = b"".join(b"\x00" + bytes(cor) * largura for _ in range(altura))
    def bloco(tipo, dados):
        return struct.pack(">I", len(dados)) + tipo + dados + struct.pack(">I", zlib.crc32(tipo + dados) & 0xFFFFFFFF)
    return b"\x89PNG\r\n\x1a\n" + bloco(b"IHDR", struct.pack(">IIBBBBB", largura, altura, 8, 2, 0, 0, 0)) + bloco(b"IDAT", zlib.compress(linhas)) + bloco(b"IEND", b"")


PNG = _png()


def ok(cond, msg):
    print(("ok   " if cond else "FALHA") + " - " + msg)
    if not cond:
        falhas.append(msg)


def foto(page, nome):
    page.wait_for_timeout(450)
    page.screenshot(path=str(SAIDA / f"{nome}.png"), full_page=False)


def nova_pagina(nav, celular=False):
    if celular:
        ctx = nav.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    else:
        ctx = nav.new_context(viewport={"width": 1366, "height": 860})
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=BASE)
    page = ctx.new_page()
    paginas.append(page)
    page.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and "Executing inline event handler" not in m.text and "Content Security Policy" not in m.text and "Refused to connect" not in m.text and erros_console.append(m.text))
    page.on("pageerror", lambda e: erros_console.append(str(e)))
    return ctx, page


def entrar(page, email, senha):
    page.goto(f"{BASE}/painel/entrar")
    page.get_by_label("E-mail").fill(email)
    page.get_by_label("Senha", exact=True).fill(senha)
    page.get_by_role("button", name="Entrar").click()


def confirmar_codigo(page, codigo="123456"):
    dialogo = page.locator("dialog.modal[open]")
    expect(dialogo).to_be_visible()
    dialogo.get_by_label("Código do app").fill(codigo)
    dialogo.get_by_role("button", name=re.compile("Confirmar|Ativar e continuar")).click()


def admin_logada(nav, celular=False):
    ctx, page = nova_pagina(nav, celular)
    entrar(page, "duda@id.test", "Senha-da-Duda-2026")
    expect(page).to_have_url(f"{BASE}/painel/admin")
    page.get_by_role("button", name="Confirmar agora").click()
    confirmar_codigo(page)
    expect(page.locator(".indicadores")).to_be_visible()
    return ctx, page


def cliente_logado(nav, email="paula@aurora.test", senha="Senha-Aurora-2026", celular=False):
    ctx, page = nova_pagina(nav, celular)
    entrar(page, email, senha)
    expect(page).to_have_url(f"{BASE}/painel/cliente")
    return ctx, page


