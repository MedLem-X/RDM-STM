# Modifications — SimulAPI 2.0.0

## Résumé

La version 2.0 reprend l'interface pédagogique de SimulAPI et apporte les
évolutions demandées : expressions ladder mixtes, affichage centré,
minuteries autonomes, nouveaux exemples et traduction de GRAFCET.

## Nouveautés

### 1. Expressions ladder mixtes

L'analyseur accepte désormais :

```
I1.I2 + I3.I4
(I1 + Q1).!I2
(I1 + I2).(I3 + I4)
M1.T1
!(I1 + I2).I3
```

- ET : `.`, `*`, `&`
- OU : `+`, `|`
- NON : `!`, `/`, `~`
- Parenthèses, ET implicite (`I1 I2`), constantes `0` et `1`
- Priorité : NON, puis ET, puis OU
- Validation en direct et message d'erreur positionné

Le rendu SVG dessine les branches série et les branches parallèles
(empilées et reliées par deux bus verticaux), avec coloration verte
des conducteurs sous tension.

### 2. Affichage centré

- Fenêtre WinForms : `StartPosition = CenterScreen`.
- Taille calculée à partir de la zone de travail (92 %, plafonnée à
  1440 × 900), minimum 900 × 600 : plus de débordement en 1366 × 768.
- Interface web : largeur `min(1500px, 100vw - 28px)`, marges
  automatiques, grilles responsives à 1250, 1080, 820 et 560 px.

### 3. Séquences indépendantes de la souris

- Horloge de simulation : `setInterval(tick, 20)` avec `performance.now()`.
- Les minuteries progressent à chaque tick, sans événement souris.
- Le bouton **Impulsion** applique un appui bref (420 ms) puis relâche
  automatiquement l'entrée.
- L'exemple « Feu clignotant » démarre par une impulsion sur I1 et
  s'arrête par I2.

### 4. Nouveaux exemples

| Exemple | Type | Description |
|---|---|---|
| Ladder combinatoire | Combinatoire | `I1.I2 + I3.I4` et `(I1+I2).(I3+I4)` |
| Feux tricolores | GRAFCET | rouge → vert → orange avec T1/T2 |
| Portail automatique | GRAFCET | ouverture/fermeture, fins de course, obstacle |

### 5. Nouveaux exercices

- Exercice 6 : ladder combinatoire `(a.b + c.d)`.
- Exercice 7 : séquence GRAFCET des feux tricolores.
- Exercice 8 : portail automatique (ouverture puis fermeture).

### 6. Symbole des bobines

Le symbole est maintenant `( Q1 )` : les parenthèses s'ouvrent vers
l'extérieur, avec les fils qui rejoignent leur milieu.

## Fichiers

### Version web (`2-Version-Web/`)

| Fichier | Rôle |
|---|---|
| `index.html` | structure, onglets, aide, infos |
| `css/styles.css` | thème sombre, mise en page centrée, responsive |
| `js/data.js` | exemples, exercices, contacts, constantes |
| `js/ladder.js` | tokeniseur, analyseur, évaluateur, rendu SVG |
| `js/engine.js` | simulateur, minuteries, historique, exercices |
| `js/app.js` | interface, éditeur, palette, horloge, persistance |

### Compilation (`build/`)

| Fichier | Rôle |
|---|---|
| `App.cs` | hôte WebView2, fenêtre centrée, auto-test, capture |
| `Setup.cs` | interface d'installation |
| `InstallerCommon.cs` | copie, raccourcis, registre, désinstallation |
| `Uninstall.cs` | interface de désinstallation |
| `app.manifest` | DPI PerMonitorV2, compatibilité Windows |
| `app.ico` | icône 7 résolutions générée par `make-icon.ps1` |
| `build-tout.ps1` | compilation des trois exécutables |
| `webview2/` | SDK WebView2 (références et DLL natives) |

## Vérifications effectuées

- Analyse et évaluation de toutes les expressions des 8 exemples.
- Simulation des 8 programmes : lampe, auto-maintien, escalier,
  clignotant, sécurité, combinatoire, feux GRAFCET, portail GRAFCET.
- Clignotant : 10 basculements de Q1 sans mouvement de souris.
- Feux GRAFCET : phases rouge (Q3), vert (Q1), orange (Q2) observées.
- Portail : ouverture (Q1), position ouverte (Q4), fermeture (Q2).
- Validation de l'exercice combinatoire sur 4 combinaisons.
- Auto-test de l'exécutable : 4 onglets, 8 entrées, 4 sorties,
  2 minuteries, 8 exemples, 8 exercices, analyse mixte correcte,
  mise en page centrée, aucun débordement horizontal.
- Installation silencieuse et désinstallation testées.

## Compatibilité

- Windows 10/11, .NET Framework 4.x, runtime Edge WebView2.
- Navigateurs récents pour la version web, y compris en `file://`.
- Aucune connexion Internet, aucune ressource externe.
