StatiX — VERSION AVEC INSTALLATEUR
==================================

Cette version installe StatiX sur votre ordinateur et crée un raccourci
sur le Bureau et dans le menu Démarrer. Le clic droit est désactivé.

Installation en un geste (recommandé)
-------------------------------------
Double-cliquez sur « Installer.bat ».
Une fenêtre s'ouvre brièvement, puis StatiX est installé. Appuyez sur une
touche pour fermer la fenêtre. Le raccourci « StatiX » apparaît sur le
Bureau. L'installation se fait pour votre utilisateur, sans droits
d'administrateur.

Fichiers fournis
----------------
- Installer.bat          : lance l'installation en un double-clic.
- StatiX-Setup.ps1       : le script d'installation (utilisé par le .bat).
- StatiX-Uninstall.ps1   : la désinstallation propre.
- installer.nsi          : source pour fabriquer un vrai StatiX-Setup.exe
                           avec NSIS (voir plus bas).
- Creer-Setup.bat        : fabrique StatiX-Setup.exe en un double-clic.
- StatiX-Setup.exe       : l'installateur tout pret, a distribuer.
- StatiX.exe             : le programme installé.

Désinstaller
------------
Double-cliquez sur « Desinstaller.bat », ou lancez :
  powershell -ExecutionPolicy Bypass -File StatiX-Uninstall.ps1
Vous pouvez aussi passer par Paramètres > Applications > StatiX.

Fabriquer un installateur .exe avec NSIS (facultatif)
-----------------------------------------------------
Bonne nouvelle : StatiX-Setup.exe est DEJA fourni dans ce dossier.
Vous n'avez rien a taper pour l'obtenir.

Si vous voulez le refabriquer vous-meme :

  * Facile : double-cliquez sur « Creer-Setup.bat ».
    Il trouve NSIS tout seul et fabrique StatiX-Setup.exe.

  * Sinon, depuis le menu Demarrer : NSIS > Compile NSIS Script,
    puis choisissez le fichier installer.nsi de ce dossier.

  * Dans un terminal, la commande simple « makensis installer.nsi »
    peut afficher : 'makensis' n'est pas reconnu. Ce n'est pas une
    erreur de votre part : NSIS n'est pas ajoute au chemin (PATH) de
    Windows. Utilisez alors le chemin complet (telechargez NSIS depuis
    https://nsis.sourceforge.io/Download si besoin) :

      "C:\Program Files (x86)\NSIS\Bin\makensis.exe" installer.nsi

    (sur certains PC : "C:\Program Files\NSIS\makensis.exe")

  * Pour que la commande courte fonctionne a l'avenir, ajoutez
    C:\Program Files (x86)\NSIS  a la variable PATH de Windows,
    puis fermez et rouvrez le terminal.

Le fichier StatiX-Setup.exe obtenu peut etre distribue tel quel.

Où sont installés les fichiers
------------------------------
%LOCALAPPDATA%\StatiX\  (par exemple C:\Users\Vous\AppData\Local\StatiX)

Nouveautés de la version 2.0
----------------------------
Thème clair / sombre mémorisé, export PDF des corrigés et figures, animation
pas à pas, 23 exercices classés par chapitre et niveau, historique des scores,
figures 3D, méthode des torseurs, flèches de force courtes et pointues et
saviez-vous renouvelé. Les PDF sont écrits dans le dossier « exports » à côté
du programme installé.

------------------------------------------------------------
StatiX — application pédagogique de statique (niveau 1/2STM-EST-BTS)
Version 2.0 · Édition pédagogique enrichie

Auteur : Med Lemsyeh
         Ex professeur de conception mécanique au lycée Errazi d'el Jadida (Maroc)
         Ressources pédagogiques : https://www.joussour.ma

Licence gratuite : StatiX est distribué gratuitement sous licence libre.
Vous pouvez l'utiliser, le copier et le partager librement, sans frais.
------------------------------------------------------------
