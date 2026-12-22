# Logos studios

Dépose ici les logos des studios. Tant qu’un fichier est absent, la pastille texte (`MS`, `FOX`…) s’affiche.

## Variantes

Chaque logo existe en deux versions :

- `{nom}_original.svg` : logo d’origine (couleurs officielles)
- `{nom}_white.svg` : logo monochrome blanc — **c’est la version affichée sur le site** (`STUDIO_LOGO_SUFFIX` dans `src/lib/media.ts`)

## Nommage

`{nom}` = champ `studio` dans `mcu.json`, sauf exceptions (voir `STUDIO_LOGO_FILE` dans `src/lib/media.ts`) :

| Nom de fichier | Studio (`mcu.json`) |
|----------------|---------------------|
| `disney` | `marvel` (Marvel Studios) |
| `fox` | `fox` |
| `sony` | `sony` (icône seule, sans texte) |
| `sony_animation` | `sony-animation` |
| `netflix` | `netflix` |
| `abc` | `abc` |
| `freeform` | `freeform` |
| `hulu` | `hulu` |
| `new_line` | `new-line` (icône seule, sans texte) |
| `universal` | `universal` |
| `lionsgate` | `lionsgate` |

L’extension réelle de chaque logo est déclarée dans `STUDIO_LOGO_EXT` (`src/lib/media.ts`).

## Conseils

- Format carré ou paysage compact
- Fond transparent
- Version `_white` lisible sur fond sombre (la pastille est sombre, teintée de la couleur du studio)
- Éviter les fichiers lourds (pastille ~24–32 px à l’écran)
