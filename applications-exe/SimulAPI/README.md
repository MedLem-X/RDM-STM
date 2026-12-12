# SimulAPI 2.0

**SimulAPI** est un simulateur pédagogique d'automates inspiré des **Zelio Logic** (Schneider Electric). Il permet d'écrire un programme ladder, de l'exécuter en temps réel et d'observer entrées, sorties, mémoires et minuteries. L'interface est entièrement en français et fonctionne hors-ligne.

**Propriétaire :** Med Lemsyeh · **Site :** [https://www.joussour.ma](https://www.joussour.ma)

---

## Trois versions, trois dossiers

| Dossier | Contenu | Pour qui |
|---|---|---|
| **`1-Version-Portable/`** | `SimulAPI.exe` + `Lisez-moi.txt` | Utilisation immédiate, clé USB, aucune installation |
| **`2-Version-Web/`** | `index.html`, `Lancer.bat`, `css/`, `js/` | Navigateur, sans exécutable |
| **`3-Version-Installable/`** | `Installer_SimulAPI.exe` | Installation avec raccourcis Bureau et menu Démarrer |

Le dossier **`build/`** contient les sources de compilation (C#, icône, manifeste, WebView2) et ne sert qu'à reconstruire les exécutables.

À la racine se trouvent aussi les trois exécutables prêts à l'emploi (`SimulAPI.exe`, `Installer_SimulAPI.exe`, `Desinstaller_SimulAPI.exe`) pour la distribution directe.

---

## Nouveautés de la version 2.0

- **Expressions ladder mixtes** : séries et parallèles dans la même équation, par exemple `I1.I2 + I3.I4` ou `(I1 + I2).(I3 + I4)`.
- **Parenthèses** et priorité des opérateurs (`!`, puis `.`, puis `+`).
- **Traduction de GRAFCET** : deux programmes complets (feux tricolores, portail automatique).
- **Minuteries autonomes** : le temps avance grâce à une horloge interne, sans déplacer la souris. Un simple clic sur **Impulsion** démarre les séquences.
- **Affichage centré et responsive** : la fenêtre s'ouvre au centre de l'écran et tient dans la zone de travail, même en 1366 × 768.
- **Éditeur plus riche** : palette de contacts, insertion de `ET`, `OU`, parenthèses, bascule `NF`, boutons effacer, validation en direct de la syntaxe.
- **Sauvegarde automatique** du programme dans le navigateur (ou le profil WebView2).
- **3 nouveaux exemples** et **3 nouveaux exercices** (8 exemples et 8 exercices au total).

---

## Fonctionnalités

- 8 entrées (**I1** à **I8**) et 4 sorties (**Q1** à **Q4**), commandées par boutons poussoirs.
- 4 mémoires internes (**M1** à **M4**) et 2 minuteries travail **TON** (**T1**, **T2**), durée réglable par rangée (0,1 à 60 s).
- Contacts travail (**NO**) et repos (**NF**), branches série et parallèle, parenthèses.
- Bobines normales, **Set** (S) et **Reset** (R).
- Schéma ladder SVG dynamique : les lignes sous tension passent au vert.
- Écran Zelio (états binaires), minuteries avec barres de progression, mémoires, journal horodaté.
- Aide intégrée : contacts, expressions mixtes, minuteries, traduction de GRAFCET.
- 8 programmes d'exemple et 8 exercices guidés avec validation automatique.

---

## Syntaxe du programme ladder

Chaque rangée associe une **condition** (contacts) à une **bobine** :

```
condition  →  bobine
```

| Élément | Écriture | Signification |
|---|---|---|
| Contact travail | `I1`, `Q1`, `M1`, `T1` | fermé quand le signal vaut 1 |
| Contact repos | `!I1`, `/I1`, `~I1` | fermé quand le signal vaut 0 |
| ET (série) | `.`, `*`, `&` | les deux conditions doivent être vraies |
| OU (parallèle) | `+`, `\|` | au moins une condition vraie |
| Parenthèses | `( )` | changent l'ordre des opérations |
| Constantes | `0`, `1` | utile pour tester une bobine |

**Priorité :** `!` puis `.` puis `+`. En cas de doute, mettez des parenthèses.

Exemples valides :

```
I1
(I1 + Q1).!I2
I1.I2 + I3.I4
(I1 + I2).(I3 + I4)
M1.T1
!(I1 + I2).I3
```

Les bobines possibles sont `Q1`–`Q4`, `M1`–`M4`, `T1`, `T2`. Pour une bobine `T1` ou `T2`, la durée de la rangée règle la temporisation.

---

## Programmes d'exemple

| Programme | Contenu |
|---|---|
| **Lampe simple** | `I1 → Q1` |
| **Auto-maintien** | `(I1 + Q1).!I2 → Q1` |
| **Escalier temporisé** | `I1 → T1` puis `T1 → Q1` |
| **Feu clignotant** | `(I1 + M1).!I2 → M1`, puis `M1.!T2 → T1`, `T1 → T2`, `T1 → Q1` |
| **Commande sécurisée** | auto-maintien coupé par un défaut `I2` |
| **Ladder combinatoire** | `I1.I2 + I3.I4 → Q1` et `(I1+I2).(I3+I4) → Q2` |
| **Feux tricolores (GRAFCET)** | rouge → vert → orange, avec minuteries |
| **Portail automatique (GRAFCET)** | ouverture/fermeture, fins de course et obstacle |

Le bouton **Impulsion** applique un appui bref sur l'entrée choisie : c'est le moyen recommandé pour démarrer une séquence.

---

## Traduire un GRAFCET en ladder

Chaque **étape** du GRAFCET devient une **mémoire** (`M1`, `M2`, `M3`…). Une étape active alimente ses sorties. Une **transition** met l'étape suivante à 1 et l'étape courante à 0.

Exemple pour trois étapes :

```
Étape M1        : M1 → Q3          (sortie de l'étape)
Transition 1→2  : M1.T1 → M2 (S) et M1 (R)
Étape M2        : M2 → Q1
Transition 2→3  : M2.T2 → M3 (S) et M2 (R)
Étape M3        : M3 → Q2
Transition 3→1  : M3.T1 → M1 (S) et M3 (R)
```

L'initialisation utilise une rangée du type `!M1.!M2.!M3 → M1 (S)`. Les exemples **Feux tricolores** et **Portail automatique** appliquent exactement cette méthode, minuteries comprises.

---

## Exercices guidés

1. Lampe simple
2. Auto-maintien
3. Escalier temporisé
4. Feu clignotant
5. Commande sécurisée
6. **Ladder combinatoire (a.b + c.d)**
7. **Feux tricolores (GRAFCET)**
8. **Portail automatique (GRAFCET)**

Chaque exercice charge son programme, affiche l'objectif et les indices, puis valide automatiquement les manipulations dans le simulateur.

---

## Installation (Windows)

### Version portable

1. Ouvrir `1-Version-Portable/`.
2. Double-cliquer sur **`SimulAPI.exe`**.

Aucune installation, aucun droit administrateur. L'application extrait ses ressources dans `%LOCALAPPDATA%\SimulAPI\`.

### Version web

1. Ouvrir `2-Version-Web/`.
2. Double-cliquer sur **`Lancer.bat`** (ou ouvrir `index.html` dans Chrome, Edge ou Firefox).

Aucun serveur n'est nécessaire : les scripts sont classiques et fonctionnent aussi en `file://`.

### Version installable

1. Ouvrir `3-Version-Installable/`.
2. Double-cliquer sur **`Installer_SimulAPI.exe`**.
3. Choisir le dossier (par défaut `%LOCALAPPDATA%\Programs\SimulAPI`), cocher les raccourcis, puis **Installer**.

L'installateur crée un raccourci Bureau, un dossier dans le menu Démarrer et une entrée dans **Paramètres > Applications**.

Installation silencieuse :

```
Installer_SimulAPI.exe /S
```

Options : `/DIR="D:\Apps\SimulAPI"` `/NODESKTOP` `/NOSTARTMENU` `/LAUNCH`.

---

## Désinstallation

- **Paramètres > Applications > SimulAPI > Désinstaller**, ou
- menu Démarrer > **SimulAPI** > **Désinstaller SimulAPI**, ou
- double-cliquer sur **`Desinstaller_SimulAPI.exe`**.

Les données locales (`%LOCALAPPDATA%\SimulAPI`) peuvent être supprimées via la case à cocher du désinstallateur.

---

## Reconstruire l'application

Prérequis : Windows, .NET Framework 4.x (`csc.exe`), WebView2 Runtime, Node.js facultatif pour les tests.

```powershell
powershell -ExecutionPolicy Bypass -File build\make-icon.ps1      # icône app.ico
powershell -ExecutionPolicy Bypass -File build\build-tout.ps1     # 3 exécutables
```

`build-tout.ps1` compile :

1. `1-Version-Portable\SimulAPI.exe` (hôte WebView2 + ressources web embarquées) ;
2. `build\Desinstaller.exe` (désinstallateur) ;
3. `3-Version-Installable\Installer_SimulAPI.exe` (installateur, exécutables embarqués) ;
4. recopie les trois exécutables à la racine pour la distribution.

Tests automatiques de l'exécutable :

```powershell
.\1-Version-Portable\SimulAPI.exe --selftest --screenshot="$env:TEMP\simulapi.png"
```

Le résultat est écrit dans `%TEMP%\simulapi-selftest.log` (titre, onglets, entrées/sorties, nombre d'exemples, analyse d'une expression mixte, centrage, absence de débordement).

Le code C# se trouve dans `build/` : `App.cs` (hôte), `Setup.cs`, `InstallerCommon.cs`, `Uninstall.cs`. La partie web est dans `2-Version-Web/` : `data.js` (exemples/exercices), `ladder.js` (analyseur et rendu SVG), `engine.js` (simulateur), `app.js` (interface et horloge 20 ms).

---

## Notes techniques

- L'horloge de simulation est un `setInterval` de 20 ms basé sur `performance.now()` : elle est indépendante des événements souris.
- Les minuteries sont pilotées par les bobines `T1`/`T2` ; leur durée est lue dans la rangée correspondante.
- La fenêtre WinForms est centrée (`CenterScreen`) et sa taille est calculée à partir de la zone de travail de l'écran.
- Les données sont sauvegardées sous la clé `simulapi.program.v2`.

---

## Informations

- **Produit :** SimulAPI
- **Version :** 2.0.0 (édition 2026)
- **Auteur :** Med Lemsyeh
- **Site :** https://www.joussour.ma
- **Licence :** Copyright (C) 2026 Med Lemsyeh
