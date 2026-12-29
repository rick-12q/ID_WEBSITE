"""CRM ID: só a equipe acessa; funil, follow-up, CS, carteira e exportação, no computador e no celular."""
import io
import re
import tempfile
from pathlib import Path

from playwright.sync_api import expect

import apoio as P

ARQ = Path(tempfile.mkdtemp(prefix="e2e-crm-"))


def _print():
    from PIL import Image, ImageDraw

    img = Image.new("RGB", (900, 1600), (236, 229, 221))
    d = ImageDraw.Draw(img)
    for i, y in enumerate(range(120, 1400, 180)):
        x0 = 80 if i % 2 else 380
        d.rounded_rectangle([x0, y, x0 + 440, y + 110], 28, fill=(255, 255, 255) if i % 2 else (217, 253, 211))
    b = io.BytesIO()
    img.save(b, "PNG")
    (ARQ / "print.png").write_bytes(b.getvalue())


def acesso(nav):
    ctx, page = P.cliente_logado(nav)
    page.goto(f"{P.BASE}/painel/admin/crm")
    page.wait_for_timeout(800)
    P.ok("/painel/admin/crm" not in page.url, "cliente não abre o CRM")
    st = page.evaluate("fetch('/api/crm').then(r => r.status)")
    P.ok(st == 403, "API do CRM recusa cliente (403)")
    ctx.close()


def _novo(page, empresa, contato, origem, servico, valor, etapa=None):
    page.get_by_role("button", name="Novo contato").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("Empresa / marca").fill(empresa)
    d.get_by_label("Pessoa de contato").fill(contato)
    d.get_by_label("Segmento").fill("Arquitetura" if "Arq" in empresa else "Medicina")
    d.get_by_label("WhatsApp").fill("(15) 99812-3456")
    d.get_by_label("Origem").select_option(origem)
    d.get_by_label("Serviço de interesse").fill(servico)
    d.get_by_label("Valor mensal (R$)").fill(valor)
    if etapa:
        d.get_by_label("Etapa").select_option(etapa)
    d.get_by_role("button", name="Criar").click()
    expect(page.locator(".crm-aviso", has_text="criado").last).to_be_visible()
    expect(page.locator("dialog.modal[open]")).to_have_count(0)


def funil(nav):
    _print()
    ctx, page = P.admin_logada(nav)
    page.get_by_role("link", name="CRM ID").click()
    expect(page.get_by_role("heading", name=re.compile("CRM"))).to_be_visible()
    P.ok(True, "admin abre o CRM pelo menu")
    _novo(page, "Arq Studio Lima", "Rafa", "Prospecção ativa", "Social Media 360", "2.400")
    _novo(page, "Clínica Viva", "Dra. Ana", "Black Friday", "Videomaker", "1.800", etapa="reuniao")
    _novo(page, "Arq Casa Nova", "Lu", "Indicação", "Consultoria ID", "1.200", etapa="proposta")

    page.get_by_role("tab", name="Vendas").click()
    cartao = page.locator(".crm-cartao", has_text="Arq Studio Lima")
    cartao.locator(".crm-mover").select_option("contato")
    expect(page.locator(".crm-aviso", has_text="Salvo").last).to_be_visible()
    expect(page.locator('.crm-coluna[aria-label="Primeiro contato"]').locator(".crm-cartao", has_text="Arq Studio Lima")).to_be_visible()
    expect(page.locator(".crm-cartao", has_text="Arq Studio Lima").locator(".crm-passo")).to_contain_text("D+0")
    P.ok(True, "Mover para… leva o lead para Primeiro contato e inicia a Base fria (D+0)")
    page.wait_for_timeout(500)
    P.foto(page, "70-crm-vendas")

    # Arrastar e soltar também funciona no computador
    dst = page.locator('.crm-coluna[aria-label="Proposta enviada"]')
    dst.scroll_into_view_if_needed()
    b1 = page.locator(".crm-cartao", has_text="Clínica Viva").locator(".crm-cartao-topo").bounding_box()
    b2 = dst.bounding_box()
    page.mouse.move(b1["x"] + 20, b1["y"] + 10)
    page.mouse.down()
    page.mouse.move(b1["x"] + 60, b1["y"] + 30, steps=5)
    page.mouse.move(b2["x"] + 60, b2["y"] + 80, steps=10)
    page.mouse.up()
    expect(page.locator('.crm-coluna[aria-label="Proposta enviada"]').locator(".crm-cartao", has_text="Clínica Viva")).to_be_visible()
    P.ok(True, "arrastar o cartão muda a etapa")

    # Registrar contato com print e prévia do próximo passo
    page.locator(".crm-cartao", has_text="Arq Studio Lima").get_by_role("button", name="Registrar contato").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("O que aconteceu *").fill("Mandei a primeira mensagem com o gancho do portfólio.")
    expect(d.locator(".crm-previa")).to_contain_text("D+3")
    d.locator(".crm-print input[type=file]").set_input_files(str(ARQ / "print.png"))
    expect(d.locator(".crm-print-previa img")).to_be_visible()
    P.foto(page, "71-crm-registrar")
    d.get_by_role("button", name="Registrar").click()
    expect(page.locator(".crm-aviso", has_text="Follow-up marcado").last).to_be_visible()
    P.ok(True, "registrar contato avança a cadência e avisa a data")

    # Respondeu · preciso retornar → topo do painel Hoje, em vermelho
    page.locator(".crm-cartao", has_text="Arq Casa Nova").get_by_role("button", name="Registrar contato").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("O que aconteceu *").fill("Pediu ajuste no valor da proposta.")
    d.get_by_text("Respondeu · preciso retornar").click()
    d.get_by_role("button", name="Registrar").click()
    page.get_by_role("tab", name="Hoje").click()
    expect(page.locator(".crm-grupo.tom-vermelho", has_text="Arq Casa Nova")).to_be_visible()
    P.ok(True, "quem respondeu e espera retorno vai para o topo do Hoje")
    page.wait_for_timeout(500)
    P.foto(page, "72-crm-hoje")

    page.get_by_role("tab", name="Follow-ups").click()
    expect(page.locator(".crm-followups")).to_contain_text("Responderam e esperam a gente")
    P.foto(page, "73-crm-followups")

    page.get_by_role("tab", name="Lista").click()
    page.get_by_label("Buscar").fill("portfólio")
    expect(page.locator(".crm-tabela tbody tr")).to_have_count(1)
    P.ok(True, "busca encontra pelo texto do histórico")
    page.get_by_role("button", name="Limpar filtros").click()

    # Ficha: histórico com print; ganho leva para o CS
    page.locator(".crm-tabela tbody tr", has_text="Arq Studio Lima").click()
    d = page.locator("dialog.modal[open]")
    expect(d.locator(".crm-miniatura img")).to_be_visible()
    expect(d.locator(".crm-trilha")).to_contain_text("Base fria")
    P.foto(page, "74-crm-ficha")
    d.get_by_role("button", name="Virou cliente → levar para o CS").click()
    expect(page.locator(".crm-aviso", has_text="Jornada ID").last).to_be_visible()
    P.ok(True, "virou cliente → entra na Jornada ID em Onboarding")

    page.get_by_role("tab", name="CS · Jornada ID").click()
    card = page.locator('.crm-coluna[aria-label="Onboarding · 30 dias"]').locator(".crm-cartao", has_text="Arq Studio Lima")
    expect(card).to_be_visible()
    card.locator(".crm-cartao-abrir").click()
    d = page.locator("dialog.modal[open]")
    for nome in ("Briefing respondido", "Análise de Perfil", "Diagnóstico ID", "Planejamento + calendário"):
        d.locator(".crm-checklist li", has_text=nome).locator("input[type=checkbox]").check()
        page.wait_for_timeout(700)
    P.foto(page, "75-crm-ficha-cs")
    d.locator(".crm-checklist li", has_text="Reunião de apresentação").locator("input[type=checkbox]").check()
    expect(page.locator(".crm-aviso", has_text="Implantação concluída").last).to_be_visible()
    P.ok(True, "implantação completa move o cliente para Ativo")
    page.locator("dialog.modal[open] .modal-fechar").click()
    expect(page.locator('.crm-coluna[aria-label="Ativo"]').locator(".crm-cartao", has_text="Arq Studio Lima")).to_be_visible()
    page.wait_for_timeout(500)
    P.foto(page, "76-crm-cs")

    page.get_by_role("tab", name="Carteira de clientes").click()
    expect(page.locator(".crm-tabela")).to_contain_text("Arq Studio Lima")
    with page.expect_download() as baixa:
        page.get_by_role("button", name="Exportar CSV").click()
    caminho = ARQ / baixa.value.suggested_filename
    baixa.value.save_as(caminho)
    texto = caminho.read_bytes().decode("utf-8-sig")
    P.ok(baixa.value.suggested_filename.startswith("crm-id-") and "Arq Studio Lima" in texto and texto.count(";") > 60, "CSV exportado com acentos e colunas")
    P.foto(page, "77-crm-carteira")
    ctx.close()

    ctx, page = P.admin_logada(nav, celular=True)
    if True:
        page.goto(f"{P.BASE}/painel/admin/crm")
        page.get_by_role("tab", name="Vendas").click()
        expect(page.locator(".crm-cartao").first).to_be_visible()
        page.wait_for_timeout(500)
        P.foto(page, "78-crm-celular")
        ctx.close()


FASES = [acesso, funil]
