"""Ajustes de dez/2026: voltar ao site, capas, arquivos de roteiro, métricas por arquivo e consumo."""
import io
import shutil
import subprocess
import tempfile
from pathlib import Path

from playwright.sync_api import expect

import apoio as P

ARQ = Path(tempfile.mkdtemp(prefix="e2e-arquivos-"))
DRIVE = "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view?usp=sharing"


def _capa_jpg():
    from PIL import Image, ImageDraw

    img = Image.new("RGB", (1080, 1920))
    d = ImageDraw.Draw(img)
    for y in range(1920):
        t = y / 1919
        d.line([(0, y), (1080, y)], fill=(int(24 + 62 * t), int(51 + 52 * t), int(75 - 5 * t)))
    d.ellipse([290, 560, 790, 1060], fill=(247, 246, 242))
    d.rectangle([140, 1500, 940, 1560], fill=(247, 246, 242))
    b = io.BytesIO()
    img.save(b, "JPEG", quality=88)
    (ARQ / "capa.jpg").write_bytes(b.getvalue())


def _video():
    if not shutil.which("ffmpeg"):
        return False
    subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=360x640:rate=24:duration=3", "-c:v", "libvpx", "-b:v", "400k", str(ARQ / "video.webm")],
        check=True,
    )
    return True


def voltar_ao_site(nav):
    for celular in (False, True):
        ctx, page = P.nova_pagina(nav, celular)
        page.goto(f"{P.BASE}/painel/entrar")
        link = page.get_by_role("link", name="Voltar para o site")
        expect(link).to_be_visible()
        P.foto(page, f"50-login-voltar-{'cel' if celular else 'pc'}")
        link.click()
        expect(page).to_have_url(f"{P.BASE}/")
        P.ok(True, f"login tem “Voltar para o site” ({'celular' if celular else 'pc'})")
        ctx.close()


def capas(nav):
    _capa_jpg()
    tem_video = _video()
    ctx, page = P.admin_logada(nav)
    page.goto(f"{P.BASE}/painel/admin/conteudos")
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    for titulo, formato in (("Post de Natal", "estatico"), ("Reels do consultório", "reels")):
        page.get_by_role("button", name="Novo post").click()
        d = page.locator("dialog.modal[open]")
        d.get_by_label("Título *").fill(titulo)
        d.get_by_label("Formato").select_option(formato)
        d.get_by_label("Link no Google Drive").fill(DRIVE)
        d.get_by_role("button", name="Criar").click()
        # Aqui o Google não é alcançável: o painel salva e explica como liberar o arquivo.
        expect(d.get_by_text("Qualquer pessoa com o link")).to_be_visible()
        P.ok(True, f"salvar avisa quando o Drive não libera a prévia ({formato})")
        d.get_by_role("button", name="Entendi").click()
        expect(page.locator("dialog.modal[open]")).to_have_count(0)

    # Estático: imagem não liberada → mensagem clara (não “página não encontrada”)
    page.locator(".post", has_text="Post de Natal").click()
    d = page.locator("dialog.modal[open]")
    expect(d.get_by_text("O Google não liberou esta imagem.")).to_be_visible()
    expect(d.get_by_role("link", name="Abrir no Google Drive")).to_have_attribute("href", "https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view")
    P.ok(True, "imagem do Drive sem permissão mostra como resolver e o link certo")
    P.foto(page, "51-estatico-sem-permissao")

    # Capa enviada (imagem)
    d.get_by_role("button", name="Capa").click()
    e = page.locator("dialog.modal[open]").last
    e.get_by_role("tab", name="Enviar imagem").click()
    e.locator("input[type=file]").set_input_files(str(ARQ / "capa.jpg"))
    expect(e.locator(".previa-reels img[data-nova]")).to_be_visible()
    e.get_by_label("Enquadramento na grade").fill("35")
    P.foto(page, "52-editor-capa-imagem")
    e.get_by_role("button", name="Salvar capa").click()
    expect(page.locator("dialog.modal[open]")).to_have_count(0)
    expect(page.locator(".post", has_text="Post de Natal").locator(".capa-ok img")).to_be_visible()
    P.ok(True, "capa enviada aparece na grade")

    # Capa por quadro do vídeo (o vídeo fica no navegador; só o quadro é enviado)
    if tem_video:
        page.locator(".post", has_text="Reels do consultório").click()
        d = page.locator("dialog.modal[open]")
        d.get_by_role("button", name="Capa").click()
        e = page.locator("dialog.modal[open]").last
        e.locator("input[type=file][accept='video/*']").set_input_files(str(ARQ / "video.webm"))
        expect(e.locator(".seletor-quadro video")).to_be_visible()
        page.wait_for_timeout(600)
        e.locator(".seletor-quadro input[type=range]").fill("1.52")
        expect(e.locator(".previa-reels img[data-nova]")).to_be_visible()
        P.foto(page, "53-editor-capa-quadro")
        e.get_by_role("button", name="Salvar capa").click()
        expect(page.locator("dialog.modal[open]")).to_have_count(0)
        expect(page.locator(".post", has_text="Reels do consultório").locator(".capa-ok img")).to_be_visible()
        P.ok(True, "quadro escolhido do vídeo vira capa")
    page.wait_for_timeout(800)
    P.foto(page, "54-grade-com-capas")

    # O play do Reels mostra a capa por trás, sem carregar o Google antes do clique
    page.locator(".post", has_text="Reels do consultório").click()
    d = page.locator("dialog.modal[open]")
    expect(d.locator(".player-capa .capa-ok img")).to_be_visible()
    P.ok(d.locator("iframe").count() == 0, "vídeo continua só carregando depois do play")
    P.foto(page, "55-reels-com-capa")
    ctx.close()

    for celular in (False, True):
        ctx, page = P.cliente_logado(nav, celular=celular)
        page.goto(f"{P.BASE}/painel/cliente/conteudo")
        expect(page.locator(".post .capa-ok img").first).to_be_visible()
        page.wait_for_timeout(700)
        P.ok(True, f"cliente vê as capas ({'celular' if celular else 'pc'})")
        P.foto(page, f"56-cliente-capas-{'cel' if celular else 'pc'}")
        ctx.close()


def roteiros(nav):
    ctx, page = P.admin_logada(nav)
    page.goto(f"{P.BASE}/painel/admin/roteiros")
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    page.get_by_role("button", name="Novo roteiro").click()
    d = page.locator("dialog.modal[open]")
    d.get_by_label("Título *").fill("Roteiro de lançamento")
    d.get_by_label("Objetivo").fill("Apresentar o novo consultório.")
    d.get_by_label("Roteiro *").fill("CENA 1 — Fachada da clínica, luz da manhã.\nNARRAÇÃO: “Cuidar de você começa aqui.”\n\nCENA 2 — Recepção com a equipe sorrindo.")
    d.get_by_role("button", name="Criar").click()
    expect(page.locator("dialog.modal[open]")).to_have_count(0)
    page.locator(".item-roteiro", has_text="Roteiro de lançamento").click()
    d = page.locator("dialog.modal[open]")
    with page.expect_download() as baixa:
        d.get_by_role("button", name="Baixar PDF").click()
    pdf = ARQ / "roteiro.pdf"
    baixa.value.save_as(pdf)
    P.ok(pdf.read_bytes()[:4] == b"%PDF" and baixa.value.suggested_filename.endswith(".pdf"), "roteiro vira PDF para baixar")
    d.get_by_role("button", name="Fechar").click()

    # O PDF gerado volta como arquivo de um roteiro novo: o texto é lido no navegador
    page.get_by_role("button", name="Novo roteiro").click()
    d = page.locator("dialog.modal[open]")
    d.locator(".zona-arquivo input[type=file]").set_input_files(str(pdf))
    expect(d.get_by_label("Roteiro *")).to_have_value(__import__("re").compile("Fachada da cl"))
    P.ok("Cuidar de você começa aqui" in d.get_by_label("Roteiro *").input_value(), "texto do PDF entra no campo do roteiro (com acentos)")
    expect(d.get_by_label("Título *")).to_have_value("roteiro")
    d.get_by_label("Título *").fill("Roteiro importado do PDF")
    P.foto(page, "57-roteiro-importado")
    d.get_by_role("button", name="Criar").click()
    expect(page.locator("dialog.modal[open]")).to_have_count(0)
    ctx.close()

    ctx, page = P.cliente_logado(nav)
    page.goto(f"{P.BASE}/painel/cliente/roteiros")
    page.locator(".item-roteiro", has_text="Roteiro importado do PDF").click()
    d = page.locator("dialog.modal[open]")
    link = d.get_by_role("link", name="Arquivo enviado (PDF)")
    expect(link).to_be_visible()
    with page.expect_download() as baixa:
        link.click()
    P.ok(baixa.value.suggested_filename == "roteiro.pdf", "cliente baixa o arquivo original do roteiro")
    P.foto(page, "58-cliente-roteiro-downloads")
    ctx.close()


def metricas(nav):
    (ARQ / "metricas.txt").write_text(
        "MÊS: 2026-10\nSEGUIDORES: 1.180\nALCANCE: 12,4 mil\nIMPRESSÕES: não informado\nVISUALIZAÇÕES: 30.210\nINTERAÇÕES: 2.050\nCURTIDAS: 1.640\nCOMENTÁRIOS: 96\nCOMPARTILHAMENTOS: 210\nSALVAMENTOS: 104\n",
        encoding="utf-8",
    )
    (ARQ / "metricas.html").write_text(
        "<html><body><h1>Insights — setembro de 2026</h1><table><tr><th>Indicador</th><th>Valor</th></tr>"
        "<tr><td>Contas alcançadas</td><td>9.870</td></tr><tr><td>Seguidores</td><td>1.020</td></tr>"
        "<tr><td>Curtidas</td><td>1.115</td></tr></table><script>window.x=1</script></body></html>",
        encoding="utf-8",
    )
    ctx, page = P.admin_logada(nav)
    page.goto(f"{P.BASE}/painel/admin/metricas")
    page.get_by_label("Cliente").select_option(label="Clínica Aurora")
    for arquivo, mes, esperado in (("metricas.txt", "2026-10", "12400"), ("metricas.html", "2026-09", "9870")):
        page.get_by_role("button", name="Importar arquivo").click()
        d = page.locator("dialog.modal[open]")
        if arquivo.endswith("txt"):
            d.get_by_text("Prompt para a IA").click()
            P.foto(page, "59-importar-metricas")
        d.locator(".zona-arquivo input[type=file]").set_input_files(str(ARQ / arquivo))
        d = page.locator("dialog.modal[open]")
        expect(d.get_by_label("Mês *")).to_have_value(mes)
        expect(d.get_by_label("Alcance")).to_have_value(esperado)
        if arquivo.endswith("txt"):
            P.foto(page, "60-metricas-importadas-revisao")
        d.get_by_role("button", name="Salvar").click()
        expect(page.locator("dialog.modal[open]")).to_have_count(0)
        P.ok(True, f"métricas importadas de {arquivo.split('.')[-1].upper()} preenchem o formulário para revisão")
    expect(page.get_by_text("12.400").first).to_be_visible()
    P.foto(page, "61-metricas-depois")
    ctx.close()


def consumo(nav):
    ctx, page = P.admin_logada(nav)
    texto = page.locator(".cartao", has_text="Consumo do plano gratuito").inner_text()
    P.ok("Sem medição" not in texto and "requisições do painel hoje" in texto, "medidor de consumo mostra o uso de hoje")
    page.locator(".cartao", has_text="Consumo do plano gratuito").scroll_into_view_if_needed()
    P.foto(page, "62-consumo")
    ctx.close()


FASES = [voltar_ao_site, capas, roteiros, metricas, consumo]
