# Dépannage Poids Lourds

Un simulateur de dépannage poids lourds en 3D. Tu réponds aux appels des clients, seul ou jusqu'à quatre : camions couchés, au fossé ou en panne, voitures, engins de chantier. L'argent gagné sert à agrandir la flotte : grues rotatives, flèche fixe, secours lourd, dépanneuses 6x4 et 4x2, plateaux et porte-engins.

![Relevage d'un porteur couché sur la nationale](images/relevage.jpg)

## Installer

1. Télécharge **[Depannage-Poids-Lourds-Windows.zip](https://github.com/Kyraxas/Depannage-Poids-Lourds/raw/main/Depannage-Poids-Lourds-Windows.zip)**.
2. Fais un clic droit dessus, puis « Extraire tout ».
3. Lance `Depannage Poids Lourds.exe` et clique sur « Jouer ».

Au premier lancement, il télécharge une fois les textures et les modèles (environ 150 Mo). À chaque démarrage, le launcher cherche les nouveautés ici, sur GitHub, et met à jour le jeu et lui-même. Ensuite, il fonctionne aussi sans Internet.

Il faut Windows 10 ou 11 (64 bits) et de préférence une vraie carte graphique. Si Windows affiche « Windows a protégé votre ordinateur », c'est parce que le jeu n'est pas signé : clique sur « Informations complémentaires », puis « Exécuter quand même ».

![Les camions au dépôt](images/flotte.jpg)


## Jouer à plusieurs

Menu, puis Multijoueur. L'un ouvre sa partie et reçoit un code de cinq caractères, les autres (trois au plus) le tapent pour le rejoindre. Chacun garde ses camions et son argent, tout le monde répond aux mêmes appels et chaque entreprise touche la facture. La mise en relation passe par le serveur public de PeerJS, ensuite les ordinateurs se parlent directement.

On peut aussi partir dans le même camion. À pied, près de la porte passager, la touche « agir » fait monter à bord : quatre places dans les gros camions, trois dans les deux petits plateaux, cinq dans les voitures avec le conducteur (deux dans le pick-up et le fourgon). Sept voitures se conduisent : compacte préparée, SUV coupé V8, pick-up V8, break 6 cylindres, SUV compact, petit SUV et fourgon V8, chacune avec son habitacle, ses compteurs et son caractère. Les voitures tirent un porte-voiture à deux essieux : boule, prise, roue jockey, rampes, bascule, treuil, sangles et sa propre télécommande. N'importe quelle voiture se charge sur la remorque, les plateaux ou le porte-engins : en panne, à toi ou à un ami. Une sangle par roue la tient, la caisse reste libre sur ses suspensions. Sur place, un passager descend, prend la télécommande du camion de son ami, ou va tirer le câble et accrocher pendant que l'autre manœuvre. Le propriétaire du camion garde toujours la main : dès qu'il sort sa télécommande, l'autre se range.

## Ce qui est simulé

- **Le camion :** 31 t, 8 roues avec suspension et adhérence propres, deux essieux directeurs, moteur de 770 ch et 3700 Nm, boîte robotisée 14 rapports, ralentisseur, freins à air, ABS, antipatinage, blocage de différentiels.
- **La grue :** flèche de 5,7 à 12,3 m, rotation complète, angle jusqu'à 66°, 50 t rentrée et 5,9 à 12,5 t sortie, limiteur de charge. Sans calage, le camion bascule pour de vrai.
- **Les treuils :** deux câbles de 60 m tirant 22,5 t. À pied, tu prends le crochet et tu vas l'accrocher où tu veux.
- **Les stabilisateurs :** réglables un par un ou calage automatique, charge affichée sur chaque patin, plaques pour les sols mous.
- **Le panier :** un vrai bras complet, avec son coude, sa jambe et son pied qui se déplie. Sur les flèches fixes, le bras et la flèche ne font qu'une pièce : lever la flèche lève le camion. Sur les deux rotatives, le bras est articulé derrière la tourelle et la grue passe au-dessus : il faut la lever avant de déplier. Les roues avant se posent dans deux paniers qui s'écartent à la largeur du camion, avec une sangle par-dessus. 22,5 t rentré, 5,6 t sorti. Sans l'air branché, les roues du camion remorqué restent bloquées.
- **Le temps :** sec, pluie ou neige, de jour, le soir ou la nuit. L'adhérence change.

![Flèche fixe : bras et flèche d'une seule pièce](images/panier_fixe.jpg)

![Rotative : la grue passe au-dessus du bras](images/panier_rotatif.jpg)

![Vue de la cabine](images/cabine.jpg)

- **Le plateau :** le plancher recule de 2,6 m et bascule jusqu'au sol, un treuil de 3,6 t monte la voiture, quatre sangles la tiennent.
- **Les télécommandes :** chaque équipement a la sienne, comme en vrai. Deux manches pour la grue rotative, sept manettes pour les 8x4 à flèche fixe, six interrupteurs et un inverseur pour le 6x4, un petit boîtier à touches pour le 4x2, les plateaux et le porte-engins, et un boîtier de grue en plus pour le plateau-grue. Les mains suivent la manette ou la touche utilisée.

![Les neuf télécommandes](images/telecommandes.jpg)

- **Le porte-engins :** semi surbaissée à trois essieux, doubles rampes hydrauliques, treuil de 12 t, 30 t de charge. Elle se dételle : descends les béquilles, tire le verrou, et reprends-la avec un autre tracteur en reculant dessous.
- **Le torpédo V8 :** capot long et deux ponts moteurs, en tracteur pour le porte-engins ou en dépanneuse à grue rotative de 50 t.

![Le torpédo V8 et le porte-engins](images/torpedo.jpg)

![La dépanneuse torpédo à grue rotative](images/torpedo_grue.jpg)

- **Le torpédo plateau-grue :** un 8x4 avec un plancher de 7,5 m qui recule et bascule jusqu'au sol, un treuil de 12 t et une grue de 18 t repliée derrière la cabine. Il porte un tracteur routier ou un porteur entier, sanglé par les roues. Quatre pieds, deux télécommandes.

![Le torpédo plateau-grue avec un tracteur routier sur le dos](images/torpedo_plateau.jpg)

- **Le client en panne :** il attend au bord de la route. À pied, près de lui, la touche « agir » le fait monter avec toi ; il descend quand le véhicule est livré et la facture compte le trajet.
- **La carrière :** les clients appellent, tu choisis l'intervention, tu es payé selon l'heure, le temps, la rapidité et les dégâts. L'argent sert à acheter des camions, à les améliorer et à construire le dépôt.
- **Le dépôt :** terrain voisin à acheter, clôture, portail motorisé, grand hangar trois travées, atelier de réparation avec ponts et colonnes de levage, station de lavage à rouleaux, bureaux à étage, magasin de pièces, pont-bascule, ombrière solaire, lampadaires et plus encore. Chaque construction se pose où tu veux.
- **La fourrière et l'atelier :** les véhicules ramenés au dépôt rapportent un gardiennage par jour, et se réparent contre facture.
- **L'équipe :** un mécano répare à ta place, un chauffeur prend des interventions avec un de tes camions pendant que tu fais autre chose.
![Le dépôt agrandi](images/depot.jpg)

- **Les gros chantiers :** semi entière couchée à relever puis à dételer, citerne à vider avant de la lever, camion au fond d'un ravin à remonter avec 60 m de câble, camion embourbé, camion accidenté à prendre par l'arrière. À partir de deux joueurs en ligne arrivent aussi ceux qui demandent plusieurs dépanneuses : la semi couchée et le carambolage de nuit.
- **Comme un vrai dépanneur :** cônes et triangle dans le coffre, et les voitures ralentissent et passent à tour de rôle. Avant de rouler, on démonte l'arbre de transmission, on branche l'air et on pose la rampe de feux derrière le camion tiré.
- **L'entretien :** pneus, freins et vidange s'usent avec les kilomètres et se refont à l'atelier, avec ce qu'il y a dans les racks.
- **Le stock :** pneus, huile, freins, jerricans, liquide et réservoirs se commandent, puis un camion les livre. Le chauffeur descend les palettes au hayon et les amène à la zone de livraison. On range tout à la main dans des racks posés dans le hangar ou dans un entrepôt, et on recharge de là le coffre et les fourgons.

![L'entrepôt et ses racks](images/entrepot.jpg)

- **Le fourgon d'assistance :** pour vider une citerne couchée. On ouvre les portes arrière, on sort le réservoir pliable, on le déplie au sol et on branche les deux tuyaux : rouge de la citerne à la pompe du fourgon, bleu de la pompe au réservoir. Une fois plein, il pèse 7 t : la grue le pose sur un plateau, où deux sangles le tiennent. Un réservoir neuf se prend au rack du dépôt.

![Une citerne couchée, vidée par le fourgon d'assistance](images/citerne.jpg)

- **Le fourgon pneus :** pour les pneus de camion éclatés. On lève le camion au cric, on dévisse la roue, on la roule jusqu'au fourgon. La machine à pneus bascule dehors par la porte latérale : mandrin à quatre mors, galet qui décolle le vieux pneu, montage du neuf et gonflage. Puis on remonte la roue et on serre. Quatre pneus à bord, à reprendre au rack du dépôt.
- **Sous le camion :** à pied, on peut s'accroupir (C) ou se coucher (X) et ramper. L'arbre de transmission se démonte par-dessous.

![La pompe dans le fourgon](images/fourgon.jpg)

![La machine du fourgon pneus](images/pneus.jpg)

![Le réservoir plein levé à la grue](images/reservoir.jpg)

![Semi entière couchée](images/semi.jpg)

![Carambolage de nuit, sous la pluie](images/carambolage.jpg)

![Un camion remonté du ravin](images/ravin.jpg)

- **Les dépannages sur place :** crevaison, batterie à plat, moteur qui chauffe, panne sèche. On répare au bord de la route avec l'outillage du camion, sans remorquer.
- **La partie :** elle s'enregistre toute seule, avec quatre emplacements en plus. La peinture, les jantes (alu poli ou peintes) et le nom de l'entreprise, inscrit sur les portières et le hangar, se changent à l'atelier, au fond du hangar.

## Commandes

Toutes les touches se changent dans le menu, page Commandes. Voici celles d'origine.

| Où | Touches | Action |
| --- | --- | --- |
| Au volant | Z, S, Q, D | accélérer, freiner puis reculer, tourner |
| | M, Espace, R, B | moteur, frein de parc, ralentisseur, différentiels |
| | G, L, T, V, K | gyrophares, feux, projecteurs, détresse, trompe |
| | C, E | cabine ou extérieur, descendre |
| À pied | Z, Q, S, D, Maj | marcher, courir |
| | C, X | s'accroupir, se coucher et ramper |
| | E, Tab, P | agir, télécommande, prise de force |
| Télécommande | 1, 2, 3 | grue, stabilisateurs, panier |

Les touches de chaque commande s'affichent à l'écran (F1 pour les cacher). Avec une manette, tout se joue : conduite, marche, menus, et la télécommande où les deux sticks deviennent des leviers proportionnels. Ses boutons sont listés dans la page Commandes.

## Pour modifier le jeu

- `jeu/phys.js` : le moteur physique. `jeu/depanneuse.js` : la dépanneuse et les camions à dépanner. `jeu/monde.js` : le terrain.
- `jeu/vehicules.js` : la fiche de chaque camion. `jeu/camion.js`, `jeu/bras.js`, `jeu/flechefixe.js`, `jeu/equipement.js`, `jeu/modeles.js` : les camions, les stabilisateurs, les vérins et le panier. `jeu/homme.js`, `jeu/telecommande.js` : l'opérateur et sa télécommande. `jeu/decor.js`, `jeu/foret.js`, `jeu/matieres.js`, `jeu/ombre.js` : le paysage, les arbres, les photos et les ombres. `jeu/m/` : textures et modèles. `jeu/jeu.js` : commandes, caméras et affichage. `jeu/son.js` : les sons.
- `jeu/depot.js`, `jeu/batiments.js`, `jeu/props.js` : le dépôt et ses constructions. `jeu/carriere.js`, `jeu/gestion.js`, `jeu/parc.js` : l'argent, les interventions, la fourrière et les employés.
- `jeu/interventions.js`, `jeu/attirail.js`, `jeu/balises.js`, `jeu/citerne.js`, `jeu/assistance.js`, `jeu/pompage.js`, `jeu/reservoir.js`, `jeu/pneus.js`, `jeu/machinepneus.js`, `jeu/changepneu.js`, `jeu/stock.js`, `jeu/tarifs.js`, `jeu/ensemble.js`, `jeu/accident.js`, `jeu/sites.js` : le déroulé des missions, la préparation du remorquage, le balisage, la citerne, le fourgon, sa pompe et le réservoir pliable, les semis attelées, les camions enfoncés et les chantiers.
- `lanceur.go` et `fenetre_windows.go` : le launcher Windows et ses mises à jour.
- `python3 outils/publier.py 0.4 "Nouveauté"` : prépare une version. Il faut Go. Une fois les fichiers envoyés sur `main`, tous les joueurs reçoivent la mise à jour.

## Crédits

Modèles 3D adaptés pour le jeu, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr) : « Truck DAF CF 75.310 », « Iveco Daily Van 2014 » et « Mercedes Benz Sprinter 2006 » par Max, « Vulcan-V70 » par tspielman10, « MAN TGX 2010 V8 » par DevPoly3D, « scania Torpedo » par yarifmx, « Volkswagen VW Golf MK4 » par Jay-Artist (CC BY 3.0), « BMW X6 2014 M » par CVETKO (CC BY 3.0, usage non commercial seulement), « American pickup truck » par local.yany, « Mercedes-Benz C-Class Estate Free » par SLB, « Suv Car » par Futurealiti, « MMC Generic Small SUV Car » par MMC Works, « Shvan '92 » par Daniel Zhabotinsky, « Flatbed Trailer » par Arsen Ismailov, « Truck covered in snow » par Stefan Vermeulen, « Kalmar DRU450 » par Valery, « GAZelle Next » par Savelliy 07, « LCT 3000 '07 » par Daniel Zhabotinsky, « Generic passenger car pack » et « Generic civil service vehicles pack » par Comrade1280. Leurs logos ont été retirés : le jeu n'a aucun lien avec ces marques.

Photos de sols, de ciels et de feuillages, outillage et mobilier du dépôt : [Poly Haven](https://polyhaven.com) (CC0). Corps de l'opérateur : MakeHuman (CC0). Trompe : Pierre Sibanarco, [LaSonothèque](https://bigsoundbank.com) (CC0). Moteurs : Joseph Sardin (LaSonothèque) et Freesound (CC0), [engine-sim](https://github.com/ange-yaghi/engine-sim) (MIT). Arbres : ez-tree de Daniel Greenheck (MIT).

Jeu créé avec Claude. Les licences des composants libres (three.js, Rapier, PeerJS, go-webview2, polices) sont dans `LICENCES.txt`.
