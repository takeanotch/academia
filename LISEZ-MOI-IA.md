# Surveillance IA : installation

Gratuit : modèles Google MediaPipe sous licence Apache 2.0, calculés dans le navigateur. Pas de clé API ni de serveur IA.

## 1. Copier les fichiers

Copier `src/` et `scripts/` de cette archive à la racine du projet, en remplaçant les fichiers existants.
L'archive ne contient que les fichiers modifiés ou nouveaux.

## 2. Installer le paquet

```bash
npm i @mediapipe/tasks-vision
```

## 3. Mettre les modèles en place

```bash
node scripts/setup-mediapipe.mjs
```

Ce script copie les fichiers WebAssembly dans `public/mediapipe/wasm` et télécharge les deux modèles dans `public/mediapipe/`.

Pour que ça se fasse tout seul à chaque `npm install` (sur Vercel aussi), ajouter dans `package.json` :

```json
"scripts": {
  "postinstall": "node scripts/setup-mediapipe.mjs"
}
```

### Téléchargement manuel (si le script n'y arrive pas)

| Fichier à placer dans `public/mediapipe/` | Lien |
|---|---|
| `face_landmarker.task` (~3,7 Mo) | https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task |
| `efficientdet_lite0.tflite` (~4,4 Mo) | https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite |

Pour le dossier `wasm`, copier `node_modules/@mediapipe/tasks-vision/wasm` vers `public/mediapipe/wasm`.

Si un modèle manque dans `public/mediapipe/`, l'appli le charge directement depuis ces liens Google. Le dossier `wasm`, lui, est obligatoire.

Résultat attendu :

```
public/mediapipe/
├── face_landmarker.task
├── efficientdet_lite0.tflite
└── wasm/
    ├── vision_wasm_internal.js
    ├── vision_wasm_internal.wasm
    └── … (versions nosimd)
```

Optionnel : ajouter `public/mediapipe/` au `.gitignore` si le `postinstall` est en place.

## 4. Utiliser

- **Démo (admin)** : menu *Administration → Surveillance IA (démo)*, à l'adresse `/dashboard/surveillance-ia`.
  On y voit en temps réel les 478 points du visage, la direction de la tête, les objets détectés, la progression de chaque règle, un score de suspicion et le journal avec les captures annotées. Le bouton plein écran sert pour les présentations.
- **Dans un test** : *Sécurité* → activer **Surveillance IA**. Ça active aussi la caméra. L'option est incluse dans le préréglage « Stricte ».
- **Côté enseignant** : sur la copie, les alertes IA apparaissent en orange dans *Surveillance*. Les photos-preuves sont dans *Caméra*, avec la raison écrite sur chaque photo.

## Règles

| Alerte | Déclenchée si… |
|---|---|
| Aucun visage | personne devant la caméra pendant 5 s |
| Plusieurs personnes | 2 visages ou plus, ou 2 personnes détectées, pendant 2 s |
| Regard détourné | tête tournée ou levée/baissée, ou yeux sur le côté, pendant 4 s |
| Téléphone détecté | téléphone vu sur 2 analyses de suite (~1,5 s) |
| Livre / document | livre vu pendant ~2,5 s |

Les alertes IA sont enregistrées mais **ne comptent pas comme infractions** : elles ne déclenchent pas le dépôt automatique, pour qu'un faux positif ne sanctionne personne. L'enseignant décide avec les photos.
Il y a au plus 12 photos-preuves par tentative, et un même type d'alerte n'est re-signalé qu'après 30 s (8 s dans la démo).
