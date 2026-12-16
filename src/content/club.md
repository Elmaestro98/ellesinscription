<!--
  FICHE DU CLUB ELLES : c'est ici que le chatbot trouve ses réponses.

  COMMENT ÇA MARCHE
  - Chaque bloc commence par "## " suivi de la question (c'est aussi le texte du bouton).
  - "mots-clés:" : les mots qui déclenchent cette réponse, séparés par des virgules.
    Mets des mots simples, sans te soucier des accents ni des majuscules.
  - "suite:" (facultatif) : les questions proposées en boutons après la réponse.
    Recopie exactement le titre d'un autre bloc.
  - Ensuite, laisse une ligne vide et écris la réponse.
    * **mot** = en gras
    * une ligne qui commence par "- " = une puce
    * {inscription} = bouton "Je m'inscris"
    * {whatsapp} = bouton "Écrire sur WhatsApp"
    * {reseaux} = boutons Facebook / Instagram / TikTok (adresses dans src/content/reseaux.js)
  - Les lignes qui contiennent "À COMPLÉTER" sont cachées au public.
    Si une réponse ne contient QUE des lignes à compléter, le bot dit que l'info
    arrive bientôt et propose WhatsApp. Il n'invente jamais.

  Deux blocs spéciaux : "## [accueil]" (premier message) et "## [incompris]"
  (quand le bot ne comprend pas).

  Après une modification : relance "npm run dev" (ou redéploie le site).
-->

## [accueil]
suite: C'est quoi Elles ?, Qui peut rejoindre ?, Quelles sont les activités ?, Comment s'inscrire ?

Bonjour, je suis **Dokhé**, l'assistante d'Elles, le club féminin.
Posez-moi toutes vos questions sur le club, ou choisissez-en une ci-dessous.

## [incompris]
suite: C'est quoi Elles ?, Quelles sont les activités ?, Comment s'inscrire ?, Contacter l'équipe

Je n'ai pas bien compris votre question.
Essayez avec d'autres mots, choisissez une question ci-dessous, ou écrivez directement à l'équipe :
{whatsapp}

## C'est quoi Elles ?
mots-clés: c'est quoi, cest quoi, elles, club, presentation, presente, but, objectif, mission, pourquoi, histoire, qui etes vous, a propos, association
suite: Qui peut rejoindre ?, Quelles sont les activités ?, Qu'est-ce que ça m'apporte ?

**Elles** est un club féminin, ouvert à toutes les femmes, partout au Sénégal.
Notre devise : **« Ensemble, plus fortes. »**
[À COMPLÉTER : la mission du club en 1 ou 2 phrases]
[À COMPLÉTER : date et ville de création, qui l'a fondé]

## Qui peut rejoindre ?
mots-clés: qui peut, rejoindre, adherer, devenir membre, condition, conditions, age, ans, homme, hommes, ville, region, dakar, thies, saint louis, ziguinchor, etudiante, ouvert, ouverte, critere
suite: Comment s'inscrire ?

Le club est ouvert à **toutes les femmes, partout au Sénégal**, quelle que soit votre ville ou votre situation : étudiante, entrepreneure, salariée, femme au foyer…
[À COMPLÉTER : âge minimum (le formulaire commence à 35 ans), autres conditions éventuelles]

## Quelles sont les activités ?
mots-clés: activite, activites, faire, programme, atelier, ateliers, formation, formations, sport, bien etre, culture, sortie, sorties, reseau, networking, solidarite, theme, themes
suite: Comment s'inscrire ?

Le club s'organise autour de plusieurs thèmes :
- Bien-être et développement personnel
- Réseau et opportunités
- Formations
- Sport, culture et loisirs
- Solidarité et entraide
[À COMPLÉTER : exemples concrets d'activités (ateliers, sorties, conférences…)]

## Comment s'inscrire ?
mots-clés: inscrire, inscription, inscris, s'inscrire, rejoindre, adhesion, adherer, formulaire, comment faire, etapes, membre
suite: Que deviennent mes données ?

C'est simple et rapide, **environ 2 minutes** :
- Remplissez le formulaire en 4 étapes : vous, votre situation, vos envies, confirmation
- Vérifiez vos réponses et envoyez
- L'équipe Elles vous contacte ensuite sur WhatsApp pour vous accueillir.
{inscription}

## Qu'est-ce que ça m'apporte ?
mots-clés: apporte, avantage, avantages, interet, pourquoi rejoindre, benefice, gagner, aide, aider, opportunite, opportunites
suite: Quelles sont les activités ?, Comment s'inscrire ?

En rejoignant Elles, vous rejoignez un réseau de femmes qui avancent **ensemble** : du soutien, des rencontres, des opportunités et des moments pour vous.
[À COMPLÉTER : avantages concrets pour les membres (réductions, accompagnement, mentorat…)]

## Que deviennent mes données ?
mots-clés: donnees, donnee, informations personnelles, numero, confidentialite, prive, securite, photo, photos, image, video, rgpd, cdp
suite: Comment s'inscrire ?, Contacter l'équipe

Vos informations servent uniquement à **gérer votre adhésion et vous contacter**. Elles restent au bureau du club.
- Votre accord pour conserver vos données est demandé à l'inscription
- Le droit à l'image (photos et vidéos) est **facultatif** : vous choisissez

## Contacter l'équipe
mots-clés: contact, contacter, joindre, telephone, appeler, numero, whatsapp, parler, quelqu'un, humain, responsable, equipe, bureau, question
suite: Comment s'inscrire ?, Où vous suivre ?

Vous pouvez joindre l'équipe Elles :
- **77 244 51 44**
- **77 416 97 85**
Ou directement sur WhatsApp :
{whatsapp}

## Où vous suivre ?
mots-clés: facebook, instagram, insta, tiktok, tik tok, fb, reseau, reseaux, reseaux sociaux, suivre, abonner, abonnement, compte, page facebook, page instagram, publication, publications
suite: Comment s'inscrire ?, Contacter l'équipe

Suivez Elles sur les réseaux sociaux pour ne rien manquer de la vie du club :
{reseaux}

## Bonjour
mots-clés: bonjour, salut, hello, coucou, bonsoir, salam, salamalekum, assalamou alaikoum, nanga def, na nga def, hi, yo
suite: C'est quoi Elles ?, Quelles sont les activités ?, Comment s'inscrire ?

Bonjour, que souhaitez-vous savoir sur Elles ?

## Merci
mots-clés: merci, jerejef, jerejeff, thanks, super, top, genial, parfait, cool, ok merci, d'accord, au revoir, bye, a bientot
suite: Comment s'inscrire ?

Avec plaisir. Si vous êtes prête, l'inscription prend 2 minutes. **Ensemble, plus fortes !**
{inscription}
