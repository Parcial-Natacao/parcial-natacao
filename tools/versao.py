#!/usr/bin/env python3
"""Versão automática do Meros360.

Roda no GitHub depois de cada merge no main (.github/workflows/versao.yml).
A versão mora em quatro lugares, e os quatro têm de bater:
  index.html  const VER='vX.Y.Z'  e as tags <script src="...?v=vX.Y.Z">
  sw.js       const VERSAO = 'vX.Y.Z'
Por que automático: cada PR aumentava a versão nessas mesmas linhas, e dois
PRs abertos ao mesmo tempo SEMPRE entravam em conflito. Agora PR não mexe na
versão; quem aumenta é este script, uma vez, já no main.

Uso:  versao.py --antes vX.Y.Z --tipo correcao|menor|maior
  --antes  versão do main antes do merge (vazio = desconhecida)
  --tipo   o que aumentar. Padrão: correcao.
Regra: se alguém já aumentou a versão à mão no PR (a atual é maior que a
de antes), ela é mantida — o script só garante que os quatro lugares batem.
Imprime a versão final. Não toca em nada além dessas linhas.
"""
import argparse, re, sys, pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
RE_VER = re.compile(r"const VER='v(\d+)\.(\d+)\.(\d+)'")

def ler(p):
    return (RAIZ / p).read_bytes().decode('utf-8')

def gravar(p, s):
    (RAIZ / p).write_bytes(s.encode('utf-8'))

def tupla(v):
    m = re.fullmatch(r"v?(\d+)\.(\d+)\.(\d+)", (v or '').strip())
    return tuple(int(x) for x in m.groups()) if m else None

def proxima(atual, tipo):
    a, b, c = atual
    if tipo == 'maior':
        return (a + 1, 0, 0)
    if tipo == 'menor':
        return (a, b + 1, 0)
    return (a, b, c + 1)

def aplicar(texto_index, texto_sw, antes, tipo):
    m = RE_VER.search(texto_index)
    if not m:
        raise SystemExit("const VER='vX.Y.Z' não encontrada no index.html")
    atual = tuple(int(x) for x in m.groups())
    ant = tupla(antes)
    nova = atual if (ant and atual > ant) else proxima(atual, tipo)
    nv = 'v%d.%d.%d' % nova
    idx = RE_VER.sub("const VER='%s'" % nv, texto_index, count=1)
    idx = re.sub(r'(<script src="\./[\w\-]+\.js)\?v=v[\d.]+(")', r'\1?v=%s\2' % nv, idx)
    sw = re.sub(r"const VERSAO = 'v[\d.]+'", "const VERSAO = '%s'" % nv, texto_sw, count=1)
    return idx, sw, nv

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--antes', default='')
    ap.add_argument('--tipo', default='correcao', choices=['correcao', 'menor', 'maior'])
    a = ap.parse_args()
    idx, sw, nv = aplicar(ler('index.html'), ler('sw.js'), a.antes, a.tipo)
    gravar('index.html', idx)
    gravar('sw.js', sw)
    print(nv)

if __name__ == '__main__':
    main()
