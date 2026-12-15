"""Gera os títulos IPC da OMPI a partir do arquivo mestre oficial, sem acesso à rede."""
import argparse
from hashlib import file_digest
import json
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

NS = {"ipc": "http://www.wipo.int/classifications/ipc/masterfiles"}
SOURCE = "https://www.wipo.int/classifications/ipc/en/ITsupport/index.html"
OUT = Path(__file__).resolve().parents[1] / "src/lib/dados/ipc-ompi.json"


def gerar(pacote):
    with ZipFile(pacote) as zip_file:
        membros = [name for name in zip_file.namelist() if name.startswith("EN_ipc_scheme_") and name.endswith(".xml")]
        if len(membros) != 1:
            raise ValueError("O arquivo mestre deve conter um esquema IPC em inglês.")
        with zip_file.open(membros[0]) as xml:
            raiz = ElementTree.parse(xml).getroot()

    titulos = {}
    for item in raiz.iterfind(".//ipc:ipcEntry", NS):
        simbolo = item.get("symbol", "")
        if len(simbolo) != 14 or item.get("entryType") == "D":
            continue
        partes = [" ".join("".join(texto.itertext()).split())
                  for texto in item.findall("ipc:textBody/ipc:title/ipc:titlePart/ipc:text", NS)]
        if titulo := "; ".join(filter(None, partes)):
            titulos[simbolo] = titulo
    if len(titulos) < 50000:
        raise ValueError("O esquema IPC está incompleto.")
    with pacote.open("rb") as file:
        sha256 = file_digest(file, "sha256").hexdigest()
    edicao = raiz.attrib["edition"]
    dados = {"edicao": f"{edicao[:4]}.{edicao[4:6]}", "idioma": "en", "credito": "© Organização Mundial da Propriedade Intelectual (OMPI)",
             "fonte": SOURCE, "sha256_origem": sha256, "titulos": titulos}
    OUT.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(titulos)} títulos IPC importados da edição {dados['edicao']}.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pacote", type=Path)
    gerar(parser.parse_args().pacote)
