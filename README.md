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

Trois modes : Meeting (1 min 30, victoire en tenant jusqu'au bout), Campagne (3 min, il faut abattre le Magnat), Présidentielle (sans fin, impossible à gagner pour l'instant).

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

`tools/bot.js` fait jouer un bot en accéléré dans le navigateur. Il bouge toujours à pleine vitesse, comme un humain ; l'habileté règle son temps de réaction (0,1 à 0,5 s) et son erreur de direction (5° à 50°). Sur la page du jeu, dans la console :

```js
const s = document.createElement('script'); s.src = 'tools/bot.js'; document.body.append(s);
botReport('eclair', 8, 0.5, 'smart')   // mode, parties, habileté (0 à 1), choix des cartes ('smart' ou 'random')
```

Repères au 4 décembre 2026, 16 parties par profil :
- Meeting éclair : 13 à 14 victoires sur 16 quel que soit le profil, parties de 3:20 à 4:00.
- Campagne complète : environ 1 victoire sur 2 ; les défaites tombent surtout vers 3:30-4:00 (arrivée de Zémoir avec un build pas encore monté).
- Les défaites viennent presque toujours d'un Verbe resté bas niveau avec des armes de contact (Aura, Fureur).

Limite connue : l'habileté du bot change peu le résultat. Le bot esquive avec une vision parfaite à 360°, ce qu'un pouce sur un écran de téléphone ne fait pas. Les chiffres donnent des tendances ; seule une partie au doigt sur iPhone tranche.

## Score

- Opposant dégagé : Troll 10, Crâne Rasé 20, Chroniqueur 50 ; boss 2 000 (+25 % pour chaque boss suivant de la partie).
- +10 points par seconde tenue.
- Ferveur : ×0,5 tous les 40 dégagés sans être touché, jusqu'à ×4 ; retombe à ×1 au premier coup reçu.
- Victoire en campagne : +5 000 et +20 par PV restant.
- Pas de plafond en Présidentielle. Les 5 meilleurs scores de chaque mode sont gardés sur l'appareil.

## Classement en ligne

Table `m27_scores` dans le projet Supabase MasterPromptProject. Le navigateur n'y touche jamais directement : il appelle deux fonctions avec la clé publishable.
- `m27_submit(pseudo, mode, score, duree, degages)` renvoie le rang. Refuse un score incohérent avec la durée et les dégagés, plus de 3 envois par pseudo et par minute, plus de 300 envois par minute au total.
- `m27_top(mode)` renvoie le top 20 (meilleur score de chaque pseudo).

Ces garde-fous gênent la triche grossière, pas un tricheur déterminé : un score peut être forgé à la main. Pour retirer une ligne : `delete from m27_scores where id = …` dans l'éditeur SQL de Supabase.
