# RDM STM by M. Lemsyeh — Calculateur de Résistance des Matériaux

**Propriétaire :** Med Lemsyeh · **Site web :** [https://www.joussour.ma](https://www.joussour.ma)

Application pédagogique **hors-ligne** inspirée de la structure du logiciel **RDM 6** (Yves Debard), recentrée sur le programme de **2ᵉ Bac STM — Maroc** :

1. **Traction / compression**
2. **Cisaillement**
3. **Torsion simple**
4. **Flexion plane simple**

Interface moderne (thème clair/sombre), calculs instantanés, schémas et diagrammes SVG, démarche détaillée et coefficient de sécurité.

---

## Trois versions, trois dossiers

| Dossier | Contenu | Pour qui |
|---|---|---|
| **`1-Version-Portable/`** | `RDM-STM.exe` | Utilisation immédiate, clé USB, aucune installation |
| **`2-Version-Web/`** | `index.html`, `Lancer.bat`, `css/`, `js/` | Navigateur, sans exécutable |
| **`3-Version-Installable/`** | `RDM-STM-Setup.exe` | Installation avec raccourci Bureau et menu Démarrer |

Chaque dossier contient un fichier **`Lisez-moi.txt`** avec ses instructions propres. Le dossier `build/` ne contient que les sources de compilation.

---

## Installation sur Windows

Le programme **`3-Version-Installable/RDM-STM-Setup.exe`** installe l'application pour l'utilisateur courant, **sans droits administrateur** :

1. Double-cliquer sur `RDM-STM-Setup.exe`.
2. Choisir le dossier d'installation (par défaut `%LOCALAPPDATA%\Programs\RDM STM`).
3. Cocher ou décocher les raccourcis, puis cliquer sur **Installer**.

L'installateur crée :

- le raccourci **RDM STM by M. Lemsyeh** sur le **Bureau** ;
- les raccourcis dans le **menu Démarrer** (application et désinstallateur) ;
- une entrée **RDM STM by M. Lemsyeh** dans **Paramètres > Applications**, avec désinstallateur.

**Désinstallation** : *Paramètres > Applications > RDM STM by M. Lemsyeh*, ou *menu Démarrer > RDM STM by M. Lemsyeh > Désinstaller*. Les projets et préférences enregistrés sont conservés par défaut ; une case à cocher permet de les supprimer.

**Installation silencieuse** (déploiement / administrateurs) :

```
RDM-STM-Setup.exe /S
```

Options disponibles : `/DIR="D:\Apps\RDM STM"`, `/NODESKTOP`, `/NOSTARTMENU`, `/LAUNCH`.

> L'installateur n'est pas signé numériquement. Si Windows SmartScreen l'affiche après un téléchargement, cliquer sur **Informations complémentaires** puis **Exécuter quand même**.

---

## Lancement sans installation

Aucune installation, aucun serveur, aucune connexion Internet.

- **Version portable** : double-cliquer sur **`1-Version-Portable/RDM-STM.exe`** — application autonome (un seul fichier, ~1,1 Mo, rendu WebView2).
- **Version web** : double-cliquer sur **`2-Version-Web/Lancer.bat`**, ou ouvrir `2-Version-Web/index.html` dans un navigateur récent (Chrome, Edge, Firefox).

> **Prérequis de l'exécutable** : Windows 10/11 avec le runtime **Microsoft Edge WebView2** (déjà présent sur la plupart des PC, installé avec Edge). Si WebView2 manque, le programme propose d'ouvrir la version navigateur.
>
> L'exécutable extrait ses ressources dans `%LOCALAPPDATA%\RDMSTM\`. Il peut être copié seul sur une clé USB.

> Tous les scripts sont classiques (pas de modules ES), l'application fonctionne donc aussi en `file://`.

---

## Modules et formules

### 1. Traction / compression
- Contrainte normale : `σ = N / S`
- Déformation : `ε = σ / E = ΔL / L`
- Allongement / raccourcissement : `ΔL = N·L / (E·S)`
- Condition de résistance : `σ ≤ σ̄ = Re / s`
- Énergie de déformation élastique : `W = ½·N·ΔL`

### 2. Cisaillement
- Section sollicitée : `τmoy = T / S`, `τmax = k·τmoy`
  - rectangle : `k = 1,5` · cercle plein : `k = 4/3` · tube : `k = 2`
- Assemblage riveté : `τ = F / (n·m·Srivet)` avec `Srivet = π·d²/4`
- Matage (indicatif) : `σbr = F / (n·d·e)`
- Contrainte admissible : `τ̄ = Re / (s·√3)` (von Mises) ou `Re / (2s)` (Tresca)

### 3. Torsion simple
- Contrainte tangentielle : `τmax = Mt·R / I0`
- Angle unitaire : `θ = Mt / (G·I0)`
- Rotation totale : `φ = θ·L`
- À partir de la puissance : `Mt = P / ω`, `ω = 2πN/60`
- Sections circulaires pleines et tubes uniquement

### 4. Flexion plane simple
- Réactions par la statique (`ΣF = 0`, `ΣM = 0`)
- Diagrammes `T(x)` et `M(x)` par sections
- Contrainte normale : `σmax = |M|max / W`
- Condition : `σmax ≤ Re / s`
- Flèche (bonus) par double intégration de `y″ = M / (E·I)`
- Poutre sur 2 appuis simples ou encastrée, charges concentrées et réparties

---

## Fonctions bonus

- **Bibliothèque de matériaux** : S235, S355, aluminium 6060-T6, cuivre, bois, personnalisé.
- **Bibliothèque de sections** : rectangle, carré, cercle plein, tube, profilés IPE (14 tailles).
- **Jauge de taux de travail** et verdict de résistance.
- **Démarche pas à pas** avec formules et valeurs intermédiaires.
- **Diagrammes** T(x), M(x), flèche, contraintes.
- **Charges dynamiques** : ajout/suppression de charges concentrées ou réparties.
- **Sauvegarde locale** dans le navigateur, **export/import JSON**.
- **Impression** adaptée (mise en page dédiée).
- **Thème clair / sombre**.
- **Bouton Quitter** dans la barre d'outils (ferme l'application ; raccourci `Ctrl+Q` dans la version exécutable).
- **Onglet Infos** avec les coordonnées du propriétaire et le lien vers [joussour.ma](https://www.joussour.ma).

---

## Unités

| Grandeur | Unité |
|---|---|
| Effort normal / tranchant, réactions | kN |
| Moment fléchissant | kN·m |
| Couple de torsion | N·m |
| Longueur de poutre | m |
| Dimensions de section | mm |
| Contrainte, module d'Young / Coulomb | MPa (N/mm²) |
| Angles de torsion | rad et ° |

---

## Organisation des fichiers

```
rdm-stm/
├─ README.md                    ce document
├─ 1-Version-Portable/
│  ├─ RDM-STM.exe               application autonome (WebView2)
│  └─ Lisez-moi.txt
├─ 2-Version-Web/
│  ├─ index.html                structure de la page, onglets, aide
│  ├─ Lancer.bat                lancement Windows
│  ├─ Lisez-moi.txt
│  ├─ css/
│  │  └─ styles.css             thème, mise en page, styles d'impression
│  └─ js/
│     ├─ data.js                matériaux, profilés IPE, sections
│     ├─ calc.js                moteur de calcul des 4 modules
│     ├─ draw.js                schémas et diagrammes SVG
│     ├─ views.js               formulaires et composants d'interface
│     ├─ results.js             cartes de résultats et visualisations
│     └─ app.js                 état, événements, persistance, thème
├─ 3-Version-Installable/
│  ├─ RDM-STM-Setup.exe         installateur (raccourci Bureau, menu Démarrer)
│  └─ Lisez-moi.txt
└─ build/                       sources de compilation (non distribuées)
   ├─ App.cs                    hôte WebView2 de la version portable
   ├─ Setup.cs                  assistant d'installation
   ├─ Uninstall.cs              désinstallateur
   ├─ InstallerCommon.cs        logique commune d'installation
   ├─ build-tout.ps1            recompilation des trois exécutables
   └─ webview2/                 DLL du runtime WebView2
```

---

## Remarques pédagogiques

- Hypothèses classiques : petites déformations, matériau homogène et isotrope, section constante, poutre droite.
- Les valeurs des profilés IPE sont des valeurs tabulées usuelles arrondies.
- Les résultats sont **indicatifs** et destinés à l'apprentissage. Pour un dimensionnement réel, se référer aux règles en vigueur (Eurocodes, CM66, etc.).
- Le coefficient de sécurité `s` est modifiable dans chaque module.
