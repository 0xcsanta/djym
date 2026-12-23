# Corps en 3D

Ces scripts fabriquent `public/body3d/1/body-m.bin` et `body-f.bin`, les deux mannequins de la page Progrès.

1. Récupérer dans [MakeHuman](https://github.com/makehumancommunity/makehuman) (`makehuman/data`, licence CC0) le maillage `base.obj`, le squelette `default.mhskel`, `default_weights.mhw` et les fichiers `.target` cités dans `core.py`, puis les mettre à plat dans un seul dossier.
2. Installer Python avec `numpy` et `scipy`.
3. Lancer `MAKEHUMAN_DATA=/chemin/du/dossier python build.py`.

| Fichier | Rôle |
|---|---|
| `core.py` | lecture des fichiers MakeHuman, morphologie, squelette |
| `shape.py` | pose debout, bras le long du corps |
| `sub.py` | lissage du maillage |
| `coord.py` | repères sur le corps |
| `muscles.py` | contour de chaque muscle |
| `build.py` | visage lisse, relief, vêtements, écriture des fichiers |

Si le format des fichiers change, changer aussi le numéro du dossier (`public/body3d/2`) et `src/lib/body-mesh.ts` : les téléphones gardent l'ancien en mémoire.
