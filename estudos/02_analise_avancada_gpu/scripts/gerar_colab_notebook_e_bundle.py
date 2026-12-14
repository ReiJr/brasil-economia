# -*- coding: utf-8 -*-
"""
Gera o notebook Google Colab Pro (`colab_gpu_macro_brasil.ipynb`) reutilizando
LITERALMENTE as funções validadas em `testar_nucleo_gpu_local.py`, e cria o
pacote `colab_bundle.zip` com os CSVs oficiais de `dados/processed/`.
"""

from __future__ import annotations

import inspect
import json
import sys
import zipfile
from pathlib import Path

STUDY_DIR = Path(__file__).resolve().parents[1]
ROOT_DIR = STUDY_DIR.parents[1]
DATA_DIR = ROOT_DIR / "dados" / "processed"
SCRIPTS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPTS_DIR))

import testar_nucleo_gpu_local as core  # noqa: E402


def md_cell(text: str) -> dict:
    return {
        "cell_type": "markdown",
        "metadata": {},
        "source": [line + "\n" for line in text.strip("\n").splitlines()],
    }


def code_cell(code: str) -> dict:
    return {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [line + "\n" for line in code.strip("\n").splitlines()],
    }


def build_notebook() -> dict:
    src_bvar = (
        inspect.getsource(core.build_minnesota_dummies)
        + "\n\n"
        + inspect.getsource(core.sample_bvar_minnesota_torch)
    )
    src_abm = (
        inspect.getsource(core.extract_abm_baseline_2025)
        + "\n\n"
        + inspect.getsource(core.gini_torch)
        + "\n\n"
        + inspect.getsource(core.get_policy_package)
        + "\n\n"
        + inspect.getsource(core.run_abm_hank_torch)
    )

    cells = [
        md_cell(
            """# Brasil Economia — Estudo 02 (Modelagem Macroeconômica Profunda em GPU)

**Projeto:** Brasil Economia (`estudos/02_analise_avancada_gpu/`)  
**Responsável:** Agente 2 (Econometrista e Modelador) · **Protocolo:** `PROTOCOLO_METODOLOGICO.md`  
**Compatibilidade:** Google Colab Pro (**NVIDIA A100**, **L4**, **T4**) e fallback automático em CPU.

---

### Como executar em 3 passos (Colab Pro)
1. No menu superior do Colab, vá em **Ambiente de execução → Alterar tipo de ambiente de execução** e selecione **GPU A100** (preferencial) ou **L4 / T4**.
2. Execute todas as células (**Ambiente de execução → Executar tudo**). Na Célula 2, faça upload do arquivo **`colab_bundle.zip`** (fornecido em `estudos/02_analise_avancada_gpu/colab_bundle.zip`).
3. Ao final, o Colab baixará automaticamente **`resultados_colab_gpu.zip`**. Salve/extraia esse arquivo em `estudos/02_analise_avancada_gpu/resultados_colab/` no seu computador para auditoria crítica pelo **Agente 3**.

---

### O que este notebook executa na GPU (PyTorch CUDA)
1. **Módulo GPU 1 — BVAR Bayesiano com Prior de Minnesota (`float64`, 10.000 draws em lote na GPU):**
   - Sistema de 9 variáveis (`IC-Br US$`, `FEDFUNDS`, `PIB`, `FBKF`, `Indústria`, `IPCA`, `Juro Real`, `Câmbio Real`, `Resultado Primário`) comparando mudança estrutural entre **Regime 1 (`2003–2014`)** e **Regime 2 (`2015–2025`)**;
   - Sistema estendido de 10 variáveis (`2009–2025`) incorporando **Investimento Público `GND 4`** e **Crédito Total (% PIB)**;
   - Benchmark real **GPU vs. CPU** cronometrado no próprio ambiente.
2. **Módulo GPU 2 — Modelo ABM/HANK Massivo (até 500.000 Famílias + 20.000 Firmas em 3 Setores):**
   - Calibrado diretamente aos dados oficiais de **2025Q4** (`DBGG = 78,64%`, `FBKF = 16,68%`, `Indústria/VA = 13,81%`, `Juro Real = 9,66%`, `Spread = 21,0 p.p.`, `GND 4 = 0,55%`, `Formais = 48,93%`, `Conta Própria = 25,35%`, `Desocupação = 5,07%`);
   - Simula **4 Pacotes de Política** (Austeridade Pura, Impulso Desenvolvimentista, Agenda de Produtividade & Crédito, Estratégia Híbrida "Pacto de Saída") com métricas **macroeconômicas + distributivas** (Gini, renda real dos 40% mais pobres, formalidade vs. conta própria e taxa de falência industrial);
   - Executa **Grade de Sensibilidade Estrutural (`4 pacotes × 3 níveis de prêmio de risco fiscal φ_d × 3 níveis de retorno de infraestrutura λ_infra = 36 simulações massivas`)** na GPU."""
        ),
        code_cell(
            """# =============================================================================
# CÉLULA 1 — DETECÇÃO AUTOMÁTICA DE GPU (A100 / L4 / T4 / CPU) E ESCALA ÓTIMA
# =============================================================================
from __future__ import annotations

import json
import math
import os
import time
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Tuple

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import torch

plt.rcParams["figure.dpi"] = 140
plt.rcParams["axes.grid"] = True
plt.rcParams["grid.alpha"] = 0.25

IN_COLAB = "google.colab" in str(get_ipython()) if "get_ipython" in globals() else False
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

if DEVICE.type == "cuda":
    gpu_name = torch.cuda.get_device_name(0)
    vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
    if vram_gb >= 35.0:
        TIER = "A100_HIGH_VRAM"
        N_HOUSEHOLDS = 500_000
        N_FIRMS = 20_000
        BVAR_DRAWS = 10_000
        GRID_HOUSEHOLDS = 250_000
        GRID_FIRMS = 10_000
    elif vram_gb >= 12.0:
        TIER = "L4_T4_GPU"
        N_HOUSEHOLDS = 200_000
        N_FIRMS = 10_000
        BVAR_DRAWS = 10_000
        GRID_HOUSEHOLDS = 120_000
        GRID_FIRMS = 6_000
    else:
        TIER = "SMALL_GPU"
        N_HOUSEHOLDS = 80_000
        N_FIRMS = 4_000
        BVAR_DRAWS = 5_000
        GRID_HOUSEHOLDS = 50_000
        GRID_FIRMS = 2_500
else:
    gpu_name = "CPU-only"
    vram_gb = 0.0
    TIER = "CPU_FALLBACK"
    N_HOUSEHOLDS = 20_000
    N_FIRMS = 1_500
    BVAR_DRAWS = 1_000
    GRID_HOUSEHOLDS = 10_000
    GRID_FIRMS = 1_000

print(f"Ambiente Colab : {IN_COLAB}")
print(f"PyTorch        : {torch.__version__} | Device: {DEVICE} ({gpu_name}, {vram_gb:.1f} GB VRAM)")
print(f"Perfil Escala  : {TIER}")
print(f"  -> BVAR Draws      : {BVAR_DRAWS:,}")
print(f"  -> ABM Famílias    : {N_HOUSEHOLDS:,} | Firmas: {N_FIRMS:,}")
print(f"  -> Grade Sensib.   : {GRID_HOUSEHOLDS:,} famílias × 36 combinações")

OUT_DIR = Path("resultados_colab_gpu")
OUT_DIR.mkdir(parents=True, exist_ok=True)
"""
        ),
        code_cell(
            """# =============================================================================
# CÉLULA 2 — CARGA DOS DADOS VALIDADOS (UPLOAD colab_bundle.zip, DRIVE OU LOCAL)
# =============================================================================
DATA_PATH = Path("dados_fase2")
DATA_PATH.mkdir(exist_ok=True)

required_csvs = [
    "painel_trimestral_expandido.csv",
    "painel_anual_expandido.csv",
    "painel_internacional_wdi_pwt.csv",
    "painel_trabalho_estrutural_ibge.csv",
]

# 1) Verifica se já existem localmente (workspace Brasil Economia ou pasta já extraída)
if all((Path("dados/processed") / f).exists() for f in required_csvs):
    DATA_PATH = Path("dados/processed")
    print("Usando dados diretamente de dados/processed/.")
elif all((DATA_PATH / f).exists() for f in required_csvs):
    print("Usando dados já extraídos em dados_fase2/.")
elif Path("colab_bundle.zip").exists():
    with zipfile.ZipFile("colab_bundle.zip", "r") as zf:
        zf.extractall(DATA_PATH)
    print("colab_bundle.zip encontrado e extraído em dados_fase2/.")
elif IN_COLAB:
    from google.colab import files
    print("Selecione e faça upload do arquivo 'colab_bundle.zip'...")
    uploaded = files.upload()
    zip_name = next((k for k in uploaded.keys() if k.endswith(".zip")), None)
    if zip_name is None:
        raise FileNotFoundError("Por favor, envie o arquivo colab_bundle.zip.")
    with zipfile.ZipFile(zip_name, "r") as zf:
        zf.extractall(DATA_PATH)
    print(f"Arquivo '{zip_name}' extraído com sucesso em {DATA_PATH}/")
else:
    raise FileNotFoundError("Coloque colab_bundle.zip nesta pasta ou rode no diretório raiz do projeto.")

df_q = pd.read_csv(DATA_PATH / "painel_trimestral_expandido.csv")
df_q = df_q[df_q["ano"] <= 2025].sort_values(["ano", "tri"]).reset_index(drop=True)
print(f"Painel trimestral fechado carregado: {df_q['trimestre'].iloc[0]} a {df_q['trimestre'].iloc[-1]} ({len(df_q)} trimestres × {df_q.shape[1]} colunas)")
"""
        ),
        md_cell(
            r"""---
## Módulo GPU 1 — BVAR Bayesiano com Prior de Minnesota (`float64`) e Mudança de Regime (`2003–2014` vs. `2015–2025`)

Por que este modelo se beneficia de GPU e inferência Bayesiana?
- Em um VAR de **9 a 10 variáveis com 2 defasagens** ($19$ a $21$ parâmetros por equação = até $210$ parâmetros livres) sobre regimes de ~45 trimestres, o MQO clássico sofre sobreajuste severo.
- O **Prior de Minnesota** (Bańbura, Giannone & Reichlin, 2010) aplica encolhimento estruturado via observações dummy ($\lambda_1 = 0{,}20$, $\lambda_2 = 1{,}0$), estabilizando a estimação em alta dimensão.
- Na GPU, amostramos **`10.000` matrizes posteriores** $(B^{(s)}, \Sigma^{(s)}) \sim \mathcal{MNIW}$ e computamos o tensor 4D de IRFs acumuladas `[10.000, 13, K, K]` **em paralelo em `float64`**, medindo o ganho de velocidade GPU vs. CPU."""
        ),
        code_cell(
            src_bvar
            + """

# Preparação das séries estacionárias (primeiras diferenças / 100*Δln)
df_q["dlog_icbr_usd"] = 100.0 * np.log(df_q["icbr_geral_usd_media_tri"]).diff()
df_q["d_fed_funds"] = df_q["fed_funds_media_tri_pct"].diff()
df_q["dlog_pib"] = 100.0 * np.log(df_q["pib_vol_dessaz_idx"]).diff()
df_q["dlog_fbkf"] = 100.0 * np.log(df_q["fbkf_vol_dessaz_idx"]).diff()
df_q["dlog_ind_transf"] = 100.0 * np.log(df_q["ind_transf_vol_dessaz_idx"]).diff()
df_q["d_ipca_12m"] = df_q["ipca_12m_fim_tri_pct"].diff()
df_q["d_juro_real"] = df_q["juro_real_expost_12m_fim_tri_pct"].diff()
df_q["dlog_cambio_real"] = 100.0 * np.log(df_q["cambio_efetivo_real_media_tri"]).diff()
df_q["d_primario_conv"] = df_q["resultado_primario_conv_12m_fim_tri_pct_pib"].diff()
df_q["d_gnd4"] = df_q["rtn_investimento_gnd4_4tri_pct_pib"].diff()
df_q["d_cred_total"] = df_q["credito_total_fim_tri_pct_pib"].diff()

vars_9 = [
    "dlog_icbr_usd", "d_fed_funds", "dlog_pib", "dlog_fbkf", "dlog_ind_transf",
    "d_ipca_12m", "d_juro_real", "dlog_cambio_real", "d_primario_conv",
]
vars_10 = [
    "dlog_icbr_usd", "d_fed_funds", "dlog_pib", "dlog_fbkf", "dlog_ind_transf",
    "d_ipca_12m", "d_juro_real", "dlog_cambio_real", "d_gnd4", "d_cred_total",
]

df_b9 = df_q.dropna(subset=vars_9).reset_index(drop=True)
df_r1 = df_b9[df_b9["ano"] <= 2014].reset_index(drop=True)
df_r2 = df_b9[df_b9["ano"] >= 2015].reset_index(drop=True)
df_b10 = df_q.dropna(subset=vars_10).reset_index(drop=True)

# Warmup GPU e execução dos 4 BVARs na GPU
bvar_all = sample_bvar_minnesota_torch(df_b9[vars_9].values, vars_9, p=2, lam1=0.20, horizon=12, n_draws=BVAR_DRAWS, device=DEVICE, seed=202502)
bvar_r1  = sample_bvar_minnesota_torch(df_r1[vars_9].values, vars_9, p=2, lam1=0.20, horizon=12, n_draws=BVAR_DRAWS, device=DEVICE, seed=202503)
bvar_r2  = sample_bvar_minnesota_torch(df_r2[vars_9].values, vars_9, p=2, lam1=0.20, horizon=12, n_draws=BVAR_DRAWS, device=DEVICE, seed=202504)
bvar_10  = sample_bvar_minnesota_torch(df_b10[vars_10].values, vars_10, p=2, lam1=0.20, horizon=12, n_draws=BVAR_DRAWS, device=DEVICE, seed=202505)

# Benchmark direto GPU vs. CPU para o BVAR de 9 variáveis (1.000 draws na CPU para comparação justa)
bench_cpu_1k = sample_bvar_minnesota_torch(df_b9[vars_9].values, vars_9, p=2, lam1=0.20, horizon=12, n_draws=1000, device=torch.device("cpu"), seed=202502)
bvar_speedup = (bench_cpu_1k["elapsed_ms"] * (BVAR_DRAWS / 1000.0)) / max(bvar_all["elapsed_ms"], 1e-3)

print(f"BVAR 9v Completo (2003-2025): {bvar_all['n_draws_estaveis']}/{BVAR_DRAWS} estáveis | {bvar_all['elapsed_ms']:.1f} ms em {DEVICE}")
print(f"BVAR 9v Regime 1 (2003-2014): {bvar_r1['n_draws_estaveis']}/{BVAR_DRAWS} estáveis | {bvar_r1['elapsed_ms']:.1f} ms")
print(f"BVAR 9v Regime 2 (2015-2025): {bvar_r2['n_draws_estaveis']}/{BVAR_DRAWS} estáveis | {bvar_r2['elapsed_ms']:.1f} ms")
print(f"BVAR 10v GND4+Créd (2009-25): {bvar_10['n_draws_estaveis']}/{BVAR_DRAWS} estáveis | {bvar_10['elapsed_ms']:.1f} ms")
print(f"Benchmark BVAR (equiv. {BVAR_DRAWS:,} draws): CPU ≈ {bench_cpu_1k['elapsed_ms']*(BVAR_DRAWS/1000.0):.1f} ms vs. {DEVICE} = {bvar_all['elapsed_ms']:.1f} ms (Speedup: {bvar_speedup:.2f}x)")

# Gráfico 1: Comparação de Regimes (2003-2014 vs. 2015-2025) — IRFs com bandas de credibilidade 68%
fig, axes = plt.subplots(2, 2, figsize=(12, 8))
h_arr = np.arange(13)
pairs = [
    ("d_juro_real", "dlog_fbkf", "Choque +1 DP Juro Real → FBKF (%)"),
    ("dlog_cambio_real", "dlog_fbkf", "Choque +1 DP Câmbio Real → FBKF (%)"),
    ("dlog_cambio_real", "dlog_ind_transf", "Choque +1 DP Câmbio Real → Indústria (%)"),
    ("d_primario_conv", "dlog_pib", "Choque +1 DP Primário (+superávit) → PIB (%)"),
]
for ax, (shk, rsp, title) in zip(axes.flat, pairs):
    j = vars_9.index(shk)
    i = vars_9.index(rsp)
    ax.axhline(0, color="gray", lw=1, ls="--")
    ax.plot(h_arr, bvar_r1["psi_q50"][:, i, j], color="#1d4ed8", lw=2.2, label="Regime 1: 2003–2014 (mediana)")
    ax.fill_between(h_arr, bvar_r1["psi_q16"][:, i, j], bvar_r1["psi_q84"][:, i, j], color="#3b82f6", alpha=0.22)
    ax.plot(h_arr, bvar_r2["psi_q50"][:, i, j], color="#dc2626", lw=2.2, ls="--", label="Regime 2: 2015–2025 (mediana)")
    ax.fill_between(h_arr, bvar_r2["psi_q16"][:, i, j], bvar_r2["psi_q84"][:, i, j], color="#ef4444", alpha=0.18)
    ax.set_title(title, fontsize=10.5, fontweight="bold")
    ax.set_xlabel("Trimestres após choque (h)")
    ax.legend(fontsize=8.5)
fig.suptitle("Módulo GPU 1 — BVAR Bayesiano Minnesota (9 var.): Mudança de Regime 2003–2014 vs. 2015–2025 (IC 68%)", fontsize=12, fontweight="bold")
fig.tight_layout()
fig.savefig(OUT_DIR / "fig1_bvar_regimes_irf.png", bbox_inches="tight")
plt.show()

# Gráfico 2: BVAR 10 variáveis (2009-2025) — Choques de GND 4 e Crédito Total sobre PIB e FBKF
fig, axes = plt.subplots(1, 3, figsize=(14, 4.2))
pairs_10 = [
    ("d_gnd4", "dlog_fbkf", "Choque +1 DP Inv. Púb. GND 4 → FBKF (%)"),
    ("d_gnd4", "dlog_pib", "Choque +1 DP Inv. Púb. GND 4 → PIB (%)"),
    ("d_cred_total", "dlog_fbkf", "Choque +1 DP Crédito Total → FBKF (%)"),
]
for ax, (shk, rsp, title) in zip(axes, pairs_10):
    j = vars_10.index(shk)
    i = vars_10.index(rsp)
    ax.axhline(0, color="gray", lw=1, ls="--")
    ax.plot(h_arr, bvar_10["psi_q50"][:, i, j], color="#059669", lw=2.3, label="Mediana posterior")
    ax.fill_between(h_arr, bvar_10["psi_q05"][:, i, j], bvar_10["psi_q95"][:, i, j], color="#10b981", alpha=0.16, label="IC 90%")
    ax.fill_between(h_arr, bvar_10["psi_q16"][:, i, j], bvar_10["psi_q84"][:, i, j], color="#059669", alpha=0.30, label="IC 68%")
    ax.set_title(title, fontsize=10, fontweight="bold")
    ax.set_xlabel("Trimestres (h)")
    ax.legend(fontsize=8)
fig.suptitle("Módulo GPU 1 — BVAR Bayesiano (10 var., 2009–2025): Investimento Público GND 4 e Crédito Total", fontsize=11.5, fontweight="bold")
fig.tight_layout()
fig.savefig(OUT_DIR / "fig2_bvar10_gnd4_credito.png", bbox_inches="tight")
plt.show()
"""
        ),
        md_cell(
            """---
## Módulo GPU 2 — Modelo ABM/HANK Massivo Heterogêneo (até 500.000 Famílias + 20.000 Firmas)

Modelos representativos (como os da Camada 3 do Piloto 01) ignoram que **famílias pobres têm propensão marginal a consumir (MPC) muito mais alta (~0,92)** que o topo da distribuição (~0,38), que **trabalhadores formais, sem carteira e por conta própria** reagem de modo distinto ao ciclo, e que **firmas industriais mais alavancadas quebram** quando Selic + spread bancário disparam.

Na GPU, simulamos simultaneamente centenas de milhares de famílias e dezenas de milhares de firmas heterogêneas (3 setores: Indústria de Transformação, Agro/Commodities e Serviços), calibradas exatamente aos dados de **2025Q4** do Brasil, contrastando **4 Pacotes de Política** em métricas macroeconômicas e distributivas."""
        ),
        code_cell(
            src_abm
            + """

# Calibração empírica 2025Q4 e simulação dos 4 Pacotes + Baseline em escala máxima da GPU
base_2025 = extract_abm_baseline_2025(df_q)
print("Calibração Empírica 2025Q4 (IBGE + BCB + RTN):")
print(json.dumps({k: round(v, 4) for k, v in base_2025.items()}, indent=2))

pkg_order = [
    "baseline",
    "pacote1_austeridade",
    "pacote2_desenvolvimentista",
    "pacote3_produtividade_credito",
    "pacote4_hibrido_pacto",
]

t_gpu0 = time.perf_counter()
abm_results = {}
for pk in pkg_order:
    abm_results[pk] = run_abm_hank_torch(
        base_2025, pk,
        n_households=N_HOUSEHOLDS, n_firms=N_FIRMS, T=20,
        phi_d=0.10, lambda_infra=0.10, device=DEVICE, seed=202502,
    )
t_abm_gpu_s = round(time.perf_counter() - t_gpu0, 3)

# Benchmark pontual na CPU com 20.000 famílias (para extrapolar speedup GPU vs. CPU)
t_cpu0 = time.perf_counter()
_ = run_abm_hank_torch(base_2025, "baseline", n_households=20_000, n_firms=1_000, T=20, device=torch.device("cpu"), seed=202502)
t_cpu_20k_s = time.perf_counter() - t_cpu0
t_cpu_equiv_s = t_cpu_20k_s * (N_HOUSEHOLDS / 20_000.0) * len(pkg_order)
abm_speedup = t_cpu_equiv_s / max(t_abm_gpu_s, 1e-4)

print(f"\\nABM/HANK ({N_HOUSEHOLDS:,} famílias × {N_FIRMS:,} firmas × 5 cenários × 20 tri): {t_abm_gpu_s:.2f} s em {DEVICE}")
print(f"Estimativa CPU equivalente: ~{t_cpu_equiv_s:.1f} s (Speedup GPU: ~{abm_speedup:.1f}x)")

# Tabela comparativa final em T+20 (Ano 5)
y_b20 = abm_results["baseline"]["final_T20"]["Y_idx"]
d_b20 = abm_results["baseline"]["final_T20"]["dbgg"]
rows_abm = []
for pk in pkg_order:
    f = abm_results[pk]["final_T20"]
    rows_abm.append({
        "Pacote": abm_results[pk]["label"],
        "ΔPIB_T20_%": round(100.0 * (f["Y_idx"] / y_b20 - 1.0), 2),
        "FBKF_%PIB": f["fbkf_pib"],
        "Ind_%VA": f["ind_va"],
        "IPCA_%": f["ipca"],
        "JuroReal_%": f["juro_real"],
        "DBGG_%PIB": f["dbgg"],
        "ΔDBGG_pp": round(f["dbgg"] - d_b20, 2),
        "Gini": f["gini"],
        "Renda_40pobres": f["renda_40pobres_idx"],
        "Formal_%": f["formalidade_pct"],
        "ContaProp_%": f["conta_propria_pct"],
        "Desocup_%": f["desocupacao_pct"],
        "FalenciaInd_%": f["falencia_ind_pct"],
    })
df_abm_summary = pd.DataFrame(rows_abm)
display(df_abm_summary) if "display" in globals() else print(df_abm_summary.to_string(index=False))
df_abm_summary.to_csv(OUT_DIR / "abm_hank_resumo_pacotes.csv", index=False)

# Gráfico 3: Trajetórias Macro e Distributivas (6 painéis)
fig, axes = plt.subplots(2, 3, figsize=(15, 8.5))
colors_pk = {
    "baseline": ("#64748b", "--"),
    "pacote1_austeridade": ("#d97706", "-."),
    "pacote2_desenvolvimentista": ("#dc2626", "-"),
    "pacote3_produtividade_credito": ("#2563eb", "-"),
    "pacote4_hibrido_pacto": ("#059669", "-"),
}
metrics = [
    ("Y_idx", "PIB Real (Índice 2025=100)"),
    ("dbgg", "DBGG (% do PIB)"),
    ("ind_va", "Indústria de Transformação (% VA)"),
    ("renda_40pobres_idx", "Renda Real 40% Mais Pobres (2025=100)"),
    ("formalidade_pct", "Taxa de Formalidade (% ocupados)"),
    ("falencia_ind_pct", "Insolvência Industrial Trimestral (%)"),
]
t_arr = np.arange(21)
for ax, (m_key, m_title) in zip(axes.flat, metrics):
    for pk in pkg_order:
        col, ls = colors_pk[pk]
        vals = [r[m_key] for r in abm_results[pk]["trajetoria"]]
        ax.plot(t_arr, vals, color=col, ls=ls, lw=2.1, label=abm_results[pk]["label"].split(":")[0])
    ax.set_title(m_title, fontsize=10, fontweight="bold")
    ax.set_xlabel("Trimestres (T+t)")
    ax.legend(fontsize=7.8)
fig.suptitle(f"Módulo GPU 2 — ABM/HANK Brasil ({N_HOUSEHOLDS:,} Famílias + {N_FIRMS:,} Firmas): Macro & Distribuição", fontsize=12.5, fontweight="bold")
fig.tight_layout()
fig.savefig(OUT_DIR / "fig3_abm_hank_pacotes.png", bbox_inches="tight")
plt.show()
"""
        ),
        md_cell(
            r"""---
## Grade de Sensibilidade Estrutural na GPU (`36 Simulações Massivas`: Prêmio de Risco Fiscal $\phi_d$ × Retorno da Infraestrutura $\lambda_{\text{infra}}$)

Em estrita aderência ao `PROTOCOLO_METODOLOGICO.md`, testamos **onde os resultados dos 4 pacotes mudam** quando variamos os dois parâmetros estruturais mais disputados entre ortodoxos e heterodoxos:
- **Sensibilidade do prêmio de risco fiscal à DBGG:** $\phi_d \in \{0{,}02 \text{ (baixo/heterodoxo)},\; 0{,}10 \text{ (intermediário)},\; 0{,}20 \text{ (alto/ortodoxo)}\}$;
- **Elasticidade-produtividade do capital público `GND 4`:** $\lambda_{\text{infra}} \in \{0{,}04 \text{ (baixo)},\; 0{,}10 \text{ (intermediário)},\; 0{,}18 \text{ (alto)}\}$."""
        ),
        code_cell(
            """# =============================================================================
# CÉLULA 5 — GRADE DE SENSIBILIDADE NA GPU (4 PACOTES × 3 phi_d × 3 lambda_infra)
# =============================================================================
phi_grid = [0.02, 0.10, 0.20]
lam_grid = [0.04, 0.10, 0.18]
policy_pkgs = [
    "pacote1_austeridade",
    "pacote2_desenvolvimentista",
    "pacote3_produtividade_credito",
    "pacote4_hibrido_pacto",
]

t_grid0 = time.perf_counter()
grid_rows = []
for phi_d in phi_grid:
    for lam_i in lam_grid:
        b_ref = run_abm_hank_torch(
            base_2025, "baseline",
            n_households=GRID_HOUSEHOLDS, n_firms=GRID_FIRMS, T=20,
            phi_d=phi_d, lambda_infra=lam_i, device=DEVICE, seed=202502,
        )["final_T20"]
        for pk in policy_pkgs:
            f = run_abm_hank_torch(
                base_2025, pk,
                n_households=GRID_HOUSEHOLDS, n_firms=GRID_FIRMS, T=20,
                phi_d=phi_d, lambda_infra=lam_i, device=DEVICE, seed=202502,
            )["final_T20"]
            grid_rows.append({
                "pacote": pk,
                "phi_d": phi_d,
                "lambda_infra": lam_i,
                "dPIB_vs_base_pct": round(100.0 * (f["Y_idx"] / b_ref["Y_idx"] - 1.0), 2),
                "dDBGG_vs_base_pp": round(f["dbgg"] - b_ref["dbgg"], 2),
                "dRenda40_vs_base_pct": round(100.0 * (f["renda_40pobres_idx"] / b_ref["renda_40pobres_idx"] - 1.0), 2),
                "dGini_pp": round(100.0 * (f["gini"] - b_ref["gini"]), 3),
                "juro_real_T20": f["juro_real"],
                "falencia_ind_T20": f["falencia_ind_pct"],
            })

t_grid_s = round(time.perf_counter() - t_grid0, 2)
df_grid = pd.DataFrame(grid_rows)
df_grid.to_csv(OUT_DIR / "abm_hank_grade_sensibilidade.csv", index=False)
print(f"Grade de sensibilidade concluída ({len(grid_rows)} simulações de políticas + 9 baselines × {GRID_HOUSEHOLDS:,} famílias): {t_grid_s:.2f} s em {DEVICE}")

# Gráfico 4: Heatmaps de ΔDBGG e ΔPIB para Pacote 2 (Desenvolvimentista) vs. Pacote 4 (Híbrido)
fig, axes = plt.subplots(2, 2, figsize=(11.5, 8.2))
specs_hm = [
    ("pacote2_desenvolvimentista", "dPIB_vs_base_pct", "Pacote 2 (Desenv.): Δ PIB T+20 (%)", "YlGn"),
    ("pacote2_desenvolvimentista", "dDBGG_vs_base_pp", "Pacote 2 (Desenv.): Δ DBGG T+20 (p.p.)", "RdYlGn_r"),
    ("pacote4_hibrido_pacto", "dPIB_vs_base_pct", "Pacote 4 (Híbrido): Δ PIB T+20 (%)", "YlGn"),
    ("pacote4_hibrido_pacto", "dDBGG_vs_base_pp", "Pacote 4 (Híbrido): Δ DBGG T+20 (p.p.)", "RdYlGn_r"),
]
for ax, (pk, col_v, title, cmap) in zip(axes.flat, specs_hm):
    piv = df_grid[df_grid["pacote"] == pk].pivot(index="phi_d", columns="lambda_infra", values=col_v)
    im = ax.imshow(piv.values, cmap=cmap, aspect="auto")
    ax.set_xticks(range(len(lam_grid))); ax.set_xticklabels([f"{x:.2f}" for x in lam_grid])
    ax.set_yticks(range(len(phi_grid))); ax.set_yticklabels([f"{x:.2f}" for x in phi_grid])
    ax.set_xlabel("Retorno da Infraestrutura (λ_infra)")
    ax.set_ylabel("Prêmio de Risco Fiscal (φ_d)")
    ax.set_title(title, fontsize=10.5, fontweight="bold")
    for r_i in range(len(phi_grid)):
        for c_i in range(len(lam_grid)):
            ax.text(c_i, r_i, f"{piv.values[r_i, c_i]:+.2f}", ha="center", va="center", color="#0f172a", fontweight="bold")
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
fig.suptitle("Sensibilidade Estrutural (φ_d × λ_infra): Pacote Desenvolvimentista vs. Pacto Híbrido", fontsize=12, fontweight="bold")
fig.tight_layout()
fig.savefig(OUT_DIR / "fig4_sensibilidade_phi_lambda.png", bbox_inches="tight")
plt.show()
"""
        ),
        md_cell(
            """---
## Exportação Automática para Auditoria do Agente 3

A célula abaixo consolida todos os resultados numéricos (`resultados_colab_gpu.json`), tabelas CSV e gráficos PNG em **`resultados_colab_gpu.zip`** e inicia o download automático no Google Colab.  
Extraia o conteúdo em **`estudos/02_analise_avancada_gpu/resultados_colab/`** no workspace local para a etapa de revisão crítica pelo Agente 3."""
        ),
        code_cell(
            """# =============================================================================
# CÉLULA 6 — CONSOLIDAÇÃO JSON + EMPACOTAMENTO ZIP + DOWNLOAD AUTOMÁTICO
# =============================================================================
def pack_bvar_summary(res: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "device": res["device"],
        "K": res["K"],
        "T_eff": res["T_eff"],
        "p": res["p"],
        "lam1": res["lam1"],
        "n_draws_total": res["n_draws_total"],
        "n_draws_estaveis": res["n_draws_estaveis"],
        "pct_estaveis": res["pct_estaveis"],
        "elapsed_ms": res["elapsed_ms"],
        "var_names": res["var_names"],
        "shock_1dp_mediana": res["shock_1dp_mediana"],
        "psi_q05": np.round(res["psi_q05"], 4).tolist(),
        "psi_q16": np.round(res["psi_q16"], 4).tolist(),
        "psi_q50": np.round(res["psi_q50"], 4).tolist(),
        "psi_q84": np.round(res["psi_q84"], 4).tolist(),
        "psi_q95": np.round(res["psi_q95"], 4).tolist(),
    }

export_payload = {
    "metadados_execucao": {
        "estudo": "02_analise_avancada_gpu",
        "device": str(DEVICE),
        "gpu_name": gpu_name,
        "vram_gb": round(vram_gb, 2),
        "tier": TIER,
        "torch_version": torch.__version__,
        "bvar_draws": BVAR_DRAWS,
        "abm_households": N_HOUSEHOLDS,
        "abm_firms": N_FIRMS,
        "grid_households": GRID_HOUSEHOLDS,
    },
    "benchmarks": {
        "bvar_9v_gpu_ms": bvar_all["elapsed_ms"],
        "bvar_9v_cpu_1k_ms": bench_cpu_1k["elapsed_ms"],
        "bvar_speedup_estimado_x": round(bvar_speedup, 2),
        "abm_5_cenarios_gpu_s": t_abm_gpu_s,
        "abm_speedup_estimado_x": round(abm_speedup, 2),
        "grade_36_sensibilidade_gpu_s": t_grid_s,
    },
    "modulo1_bvar": {
        "completo_2003_2025": pack_bvar_summary(bvar_all),
        "regime1_2003_2014": pack_bvar_summary(bvar_r1),
        "regime2_2015_2025": pack_bvar_summary(bvar_r2),
        "estendido_10v_gnd4_cred_2009_2025": pack_bvar_summary(bvar_10),
    },
    "modulo2_abm_hank": {
        "baseline_2025Q4": base_2025,
        "resumo_pacotes_T20": rows_abm,
        "trajetorias": {pk: abm_results[pk]["trajetoria"] for pk in pkg_order},
        "grade_sensibilidade_36": grid_rows,
    },
}

json_path = OUT_DIR / "resultados_colab_gpu.json"
with open(json_path, "w", encoding="utf-8") as f:
    json.dump(export_payload, f, ensure_ascii=False, indent=2)

zip_path = Path("resultados_colab_gpu.zip")
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    for item in sorted(OUT_DIR.iterdir()):
        zf.write(item, arcname=item.name)

print(f"Pacote pronto: {zip_path.resolve()} ({zip_path.stat().st_size / 1024:.1f} KB)")
if IN_COLAB:
    from google.colab import files
    files.download(str(zip_path))
"""
        ),
    ]

    return {
        "nbformat": 4,
        "nbformat_minor": 5,
        "metadata": {
            "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
            "language_info": {"name": "python", "version": "3.11"},
            "accelerator": "GPU",
            "colab": {"provenance": [], "gpuType": "A100"},
        },
        "cells": cells,
    }


def build_bundle_zip() -> Path:
    bundle_path = STUDY_DIR / "colab_bundle.zip"
    csv_files = [
        "painel_trimestral_expandido.csv",
        "painel_anual_expandido.csv",
        "painel_internacional_wdi_pwt.csv",
        "painel_trabalho_estrutural_ibge.csv",
        "painel_mensal_bcb.csv",
    ]
    with zipfile.ZipFile(bundle_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in csv_files:
            src = DATA_DIR / fn
            if not src.exists():
                raise FileNotFoundError(f"Arquivo ausente em dados/processed/: {src}")
            zf.write(src, arcname=fn)
    return bundle_path


def main() -> None:
    nb = build_notebook()
    nb_path = STUDY_DIR / "colab_gpu_macro_brasil.ipynb"
    with open(nb_path, "w", encoding="utf-8") as f:
        json.dump(nb, f, ensure_ascii=False, indent=1)

    bundle_path = build_bundle_zip()
    print(f"Notebook gerado: {nb_path} ({nb_path.stat().st_size / 1024:.1f} KB, {len(nb['cells'])} células)")
    print(f"Bundle gerado  : {bundle_path} ({bundle_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
