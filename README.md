# Mélenchon27

Jeu d'arcade parodique, façon bornes des années 80 : un *bullet heaven* où Jean-Luc, le Tribun, « dégage » des vagues d'adversaires.

> Jeu parodique non officiel. Sans lien avec La France insoumise ni avec les personnalités caricaturées.

## Jouer

Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```bash
python -m http.server 8427
```

- **Mobile** : glisser le doigt n'importe où (joystick flottant).
- **Ordinateur** : ZQSD / WASD / flèches. `P` ou `Échap` pour la pause, `1` `2` `3` pour choisir une amélioration.

Trois modes : Meeting éclair (3 min), Campagne complète (10 min), Mandat infini.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Le jeu : menus, HUD, écrans |
| `game.js` | Moteur : boucle, joystick, armes, ennemis, boss, sauvegarde |
| `sprites.js` | Tous les sprites en grilles de pixels (aucune image) |
| `identite.html` | Planche d'identité : logo, palette, typo, bestiaire |

Zéro dépendance, zéro build. Les sprites de `sprites.js` sont pensés pour être repris tels quels dans la future version iOS (SpriteKit).

## Ajouter un adversaire

1. Ajouter une grille dans `SPRITES` (`sprites.js`), 20 px de large.
2. Ajouter sa fiche dans `ENEMIES` (`game.js`) : PV, vitesse, dégâts, phrase de sortie.
3. Le placer dans `spawnMob` (essaim) ou dans la liste `bosses` d'un mode.

## Équilibrage

`tools/bot.js` fait jouer un bot en accéléré dans le navigateur (il s'écarte des ennemis proches et ramasse les voix). Sur la page du jeu, dans la console :

```js
const s = document.createElement('script'); s.src = 'tools/bot.js'; document.body.append(s);
botReport('eclair', 4, 0.6)   // mode, nombre de parties, habileté (0 à 1)
```

Repères au 4 décembre 2026 (habileté 0.6, joueur moyen qui reste au contact) : environ une victoire sur deux en Meeting éclair (3:20 à 4:00), une sur deux en Campagne complète, et un Mandat infini qui se termine entre 6 et 17 minutes.
