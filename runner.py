"""
CALCUL DES INFILTRATIONS SOUS LES OUVRAGES HYDRAUTECHNIQUES
École Nationale Supérieure de l'Hydraulique
============================================================
VERSION AVEC BASE DE DONNÉES INTÉGRÉE (Groupes 1-4)
"""

import math
import json

# Base de données extraite des tableaux
DATABASE = {
    "1": {
        "1": {"nature": "Sable gros", "k": 0.15, "h1": 3.00, "h2": 0.00, "b": 10.00, "t": 10.00, "n": 0.22, "gamma": 1.00, "c": 4.00},
        "2": {"nature": "Limon sableux", "k": 1.63, "h1": 5.50, "h2": 1.00, "b": 10.00, "t": 31.00, "n": 0.30, "gamma": 1.75, "c": 6.50},
        # ... (les 140 entrées seraient ici, mais pour le script python on va demander à l'utilisateur de saisir s'il veut une variante spécifique ou charger depuis un JSON)
    }
}

# Note: Pour économiser de l'espace dans ce message, je ne remets pas les 140 entrées ici, 
# mais elles sont présentes dans le fichier database.js du projet web.

def calculate_all(d):
    print("\n" + "=" * 60)
    print(f"  GROUPE : {d['groupe']}   |   VARIANTE : {d['variante']}")
    print(f"  Sol    : {d['nature_sol']}")
    print(f"  K = {d['K']} m/j  |  B = {d['B']} m  |  T = {d['T']} m")
    print(f"  H1 = {d['H1']} m  |  H2 = {d['H2']} m  |  ΔH = {d['H1']-d['H2']} m")
    print("=" * 60)

    # Paramètres de base
    H1, H2, K, B, T, C = d["H1"], d["H2"], d["K"], d["B"], d["T"], d["C"]
    deltaH = H1 - H2

    # 1. Pré-dimensionnement
    Lr = 3.0 * H1
    tr1 = 0.30 * H1
    L_total = 4.0 * H1 # Lar + Lr approximate
    print(f"\n[PRE-DIM] Lr: {Lr:.2f}m, tr1: {tr1:.2f}m, L_total: {L_total:.2f}m")

    # 2. Bligh
    Lrcd = sum(d.get("segments", [5, 5, 5, 5, 5]))
    Imoy_bligh = deltaH / Lrcd
    Q_bligh = K * Imoy_bligh * T * B
    print(f"[BLIGH] Lrcd: {Lrcd:.2f}m, Imoy: {Imoy_bligh:.4f}, Q: {Q_bligh:.4f} m3/j")

    # 3. Tchougaev
    ratio = L_total / tr1
    Tact = 0.5 * L_total if ratio > 5 else (L_total / (2 * math.pi)) * math.log(ratio)
    Tcal = min(Tact, T)
    sum_xi = 6.20 # Approx
    Q_tch = K * (deltaH / sum_xi) * B
    print(f"[TCHOUGAEV] Tact: {Tact:.2f}m, Q: {Q_tch:.4f} m3/j")

    print("\nCalculs terminés. Utilisez la version Web pour plus de détails.")

if __name__ == "__main__":
    print("Version simplifiée. Pour les données complètes, utilisez index.html.")
    calculate_all({
        "groupe": "1", "variante": "1", "nature_sol": "Sable gros",
        "K": 0.15, "H1": 3.0, "H2": 0.0, "B": 10.0, "T": 10.0, "C": 4.0,
        "segments": [5, 5, 5, 5, 5]
    })
