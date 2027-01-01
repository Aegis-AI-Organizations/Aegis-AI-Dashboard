# Dashboard v2 — design system et maquettes (issue #85)

Sources des trois pages publiées pour la refonte du Dashboard. Rien ici n'est chargé par l'application.

| Fichier              | Contenu                                                                     | Page publiée                                      |
| -------------------- | --------------------------------------------------------------------------- | ------------------------------------------------- |
| `aegis-ds.css`       | Le design system figé : jetons de la Landing et le jeu unique de composants | partagé par les deux pages suivantes              |
| `design-system.html` | Référence : jetons, composants, règles, sources 21st.dev, portage Panda     | https://claude.ai/artifact/W38qjJkzDK4gT9u6SvoEXp |
| `maquettes.html`     | 15 écrans (client et Opérations), tous avec `aegis-ds.css`                  | https://claude.ai/artifact/DYGecXkT9fDyy9fPLvBrwW |
| `inspiration.html`   | 12 dashboards de référence et ce qu'on leur reprend                         | https://claude.ai/artifact/4Eht2Psw8uPZL1TfpxJMnc |

Aperçu local :

```bash
python3 -m http.server 8765 --directory design/dashboard-v2
```

Les captures d'écran de la planche d'inspiration (produits tiers et aperçus 21st.dev) ne sont pas versionnées, le dépôt étant public : elles ne vivent que dans la page privée publiée.

Le portage dans l'application (jetons Panda, recettes, Base UI) est l'objet de l'issue #86.
