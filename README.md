# Portail des Demandes Administratives (n8n + Gemini)

Interface web de test connectée à un workflow **n8n** d'automatisation des demandes administratives étudiantes (tri IA via Gemini, vérifications Google Sheets et notifications/validations humaines par Gmail).

## Contenu du projet

- `index.html`, `style.css`, `app.js` : interface web (formulaire étudiant, scénarios de test rapide, affichage en direct de la décision IA, historique local).
- `workflow-avec-webhook.json` : export du workflow n8n incluant le déclencheur **Webhook Interface** (`POST /demande-admin`) et **Répondre à l'interface**.

## Mise en route

1. **Importer le workflow dans n8n** :
   - Ouvrez n8n → menu **`...` → Import from File** → sélectionnez `workflow-avec-webhook.json`.
   - Dans le nœud **`Analyse IA (Gemini)`**, renseignez votre clé API Gemini (`x-goog-api-key`).
   - Reconnectez vos identifiants **Google Sheets** et **Gmail**, puis cliquez sur **Publish**.
2. **Ouvrir l'interface** :
   - Ouvrez `index.html` dans votre navigateur.
   - Vérifiez l'URL du Webhook en haut à droite (`http://localhost:5678/webhook/demande-admin` en mode **Prod**, ou `/webhook-test/demande-admin` en mode **Test**).
   - Sélectionnez un scénario ou remplissez le formulaire, puis cliquez sur **Envoyer au workflow n8n**.
