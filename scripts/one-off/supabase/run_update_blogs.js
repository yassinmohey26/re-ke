const fs = require('fs');
const path = require('path');
require('dotenv').config({path: path.join(__dirname, '..', '..', '..', '.env.local')});
const {createClient} = require('@supabase/supabase-js');
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const updates = [
  {
    row_id: "bc3112c6-a2e1-4475-997b-39e2a77e228e",
    locale: "fr",
    name: "Meilleures excursions à Hurghada 2025 – Les incontournables, conseils d'initiés et expériences inoubliables en Mer Rouge",
    title: "Les meilleures excursions à Hurghada 2025 – Les incontournables, conseils d'initiés et expériences inoubliables en Mer Rouge",
    excerpt: "Votre guide complet pour les meilleures excursions à Hurghada 2025 : visites des pyramides, snorkeling, safari dans le désert, et tout ce qu'il faut pour un voyage parfait sur la Mer Rouge.",
    content: "<h2>Les meilleures excursions à Hurghada 2025</h2><p>Hurghada est l'une des destinations touristiques les plus populaires en Égypte et au Moyen-Orient, offrant un mélange unique d'histoire, de nature et d'aventure. Voici votre guide complet des meilleures excursions disponibles en 2025.</p><h3>1. Excursion aux Pyramides de Gizeh</h3><p>Excursion d'une journée aux Pyramides de Gizeh près du Caire, incluant la visite des trois grandes pyramides, du Sphinx et du Musée égyptien. Idéale pour les amateurs d'histoire et de culture.</p><h3>2. Excursion Snorkeling – Mer Rouge</h3><p>Explorez les récifs coralliens colorés, les poissons tropicaux et les dauphins dans un monde sous-marin inoubliable. L'excursion comprend l'équipement de snorkeling complet et un guide professionnel.</p><h3>3. Safari dans le désert en quad</h3><p>Une aventure palpitante à travers les dunes de sable doré du désert d'Hurghada, incluant la conduite de quad, la visite d'un village bédouin, le thé traditionnel et le coucher de soleil spectaculaire.
</p><h3>4. Excursion à l'île Giftun avec snorkeling</h3><p>Excursion d'une journée à l'île Giftun en Mer Rouge, l'une des destinations de snorkeling les plus célèbres au monde. Récifs coralliens diversifiés, poissons colorés et eaux turquoise cristallines.
</p><h3>Conseils importants</h3><ul><li>Meilleure période pour visiter : d'octobre à avril</li><li>Porter des vêtements confortables et des chaussures fermées</li><li>Apporter crème solaire, lunettes de soleil et caméra étanche</li></ul><p>Réservez votre excursion maintenant et profitez de la meilleure expérience à Hurghada !</p>"
  },
  {
    row_id: "47f7dda0-2b6f-475c-be26-a01bd5debd08",
    locale: "fr",
    name: "Pyramides de Gizeh depuis Hurghada : Une excursion inoubliable au Caire au lever du soleil",
    title: "Pyramides de Gizeh depuis Hurghada : Une excursion inoubliable au Caire au lever du soleil",
    excerpt: "Excursion d'une journée depuis Hurghada aux Pyramides de Gizeh au lever du soleil – admirez les merveilles du monde ancien dans une lumière dorée magique.",
    content: "<h2>Pyramides de Gizeh depuis Hurghada – Excursion au lever du soleil</h2><p>Partez d'Hurghada tôt le matin pour visiter les Pyramides de Gizeh au lever du soleil. Une expérience inoubliable incluant la dernière merveille du monde antique.
</p><h3>Programme</h3><ul><li>05:00 – Départ d'Hurghada en bus climatisé</li><li>10:00 – Arrivée aux Pyramides de Gizeh et lever du soleil</li><li>11:00 – Visite de la Pyramide de Khéops et du Sphinx</li><li>13:00 – Déjeuner dans un restaurant local</li><li>15:00 – Visite du Musée égyptien (Trésors de Toutankhamon)</li><li>18:00 – Retour à Hurghada</li></ul><h3>Ce qui est inclus</h3><ul><li>Transport privé en véhicule climatisé aller-retour</li><li>Guide francophone</li><li>Frais d'entrée pour les Pyramides et le Musée</li><li>Déjeuner dans un restaurant local</li><li>Boissons pendant le trajet</li></ul><h3>Infos pratiques</h3><p>L'excursion dure environ 14 heures. Il est recommandé d'apporter un en-cas et de l'eau supplémentaire.
</p><h3>Questions fréquentes</h3><ul><li><strong>Peut-on entrer dans la Grande Pyramide ?</strong> Oui, l'entrée dans la Pyramide de Khéops est possible avec un supplément (30 € par personne).
</li><li><strong>L'excursion convient-elle aux enfants ?</strong> Oui, l'excursion convient aux familles avec enfants, mais le trajet est long (journée complète).
</li></ul>"
  },
  {
    row_id: "8967bf58-d218-4388-a386-2c56fc36f861",
    locale: "fr",
    name: "Excursion à Louxor depuis Hurghada : Découvrez les secrets des pharaons dans la Vallée des Rois",
    title: "Excursion à Louxor depuis Hurghada : Découvrez les secrets des pharaons dans la Vallée des Rois",
    excerpt: "Excursion d'une journée depuis Hurghada à Louxor – découvrez la Vallée des Rois, le Temple de Karnak, et le Temple d'Hatchepsout avec un guide expert.",
    content: "<h2>Excursion à Louxor depuis Hurghada – Secrets des pharaons</h2><p>Excursion d'une journée passionnante d'Hurghada à Louxor, l'ancienne capitale de l'Égypte et le domaine des pharaons. Découvrez la Vallée des Rois, le Temple de Karnak et le Temple d'Hatchepsout.
</p><h3>Programme</h3><ul><li>06:00 – Départ d'Hurghada en véhicule climatisé</li><li>11:00 – Arrivée à Louxor et début de la visite</li><li>11:30 – Visite du Temple de Karnak</li><li>13:00 – Déjeuner dans un restaurant local
</li><li>14:00 – Traversée du Nil vers la rive ouest
</li><li>15:00 – Vallée des Rois – Tombeaux des pharaons
</li><li>16:30 – Temple de la reine Hatchepsout
</li><li>18:00 – Retour à Hurghada
</li></ul><h3>Ce qui est inclus</h3><ul><li>Transport privé en véhicule climatisé
</li><li>Guide francophone (égyptologue)
</li><li>Frais d'entrée pour tous les sites
</li><li>Déjeuner dans un restaurant local
</li><li>Boissons et eau pendant le trajet
</li></ul><h3>Questions fréquentes</h3><ul><li><strong>Combien de temps dure le trajet Hurghada-Louxor ?</strong> Environ 4-5 heures aller en voiture climatisée.
</li><li><strong>Peut-on visiter la tombe de Toutânkhamon ?</strong> Oui, on peut visiter la tombe de Toutânkhamon dans la Vallée des Rois (frais d'entrée séparés).
</li><li><strong>Le déjeuner est-il inclus ?</strong> Oui, le déjeuner dans un restaurant local est inclus dans le prix.
</li></ul>"
  },
  {
    "row_id": "a06032c3-164a-4be2-a2d7-625cc2e7baa5",
    "locale": "fr",
    "name": "Meilleures excursions snorkeling à Hurghada 2025 : Découvrez le monde sous-marin incroyable de la Mer Rouge",
    "title": "Meilleures excursions snorkeling à Hurghada 2025 : Découvrez le monde sous-marin incroyable de la Mer Rouge",
    "excerpt": "Découvrez les meilleurs spots de snorkeling à Hurghada 2025 : récifs coralliens colorés, poissons tropicaux, dauphins, tortues, et plus encore.",
    "content": "<h2>Meilleures excursions snorkeling à Hurghada 2025</h2><p>La Mer Rouge est l'une des meilleures destinations de snorkeling au monde, et Hurghada en offre les portes principales. Découvrez les meilleurs spots de snorkeling depuis Hurghada.
</p><h3>Orange Bay</h3><p>L'un des sites de snorkeling les plus célèbres au monde, avec des récifs coralliens colorés, des poissons tropicaux diversifiés et le poisson-napoléon étonnant.
</p><h3>Île Paradis</h3><p>Une île magnifique au cœur de la Mer Rouge, offrant des eaux turquoise calmes parfaites pour les débutants et le snorkeling.
</p><h3>Île Giftun</h3><p>La réserve naturelle la plus célèbre d'Égypte, abritant des dauphins, des tortues marines et des récifs coralliens sains.
</p><h3>Maison des dauphins</h3><p>Une expérience unique avec les dauphins dans leur environnement naturel. Forte probabilité de voir les dauphins et de nager avec eux.
</p><h3>Infos pratiques</h3><ul><li>Les excursions conviennent aux débutants avec guide professionnel</li><li>Équipement de snorkeling complet inclus
</li><li>Enfants dès 6 ans avec surveillance parentale
</li></ul>"
  },
  {
    "row_id": "9e076f56-ac05-46a5-8355-2b1aafc9c8a1",
    "locale": "fr",
    "name": "Safari en quad à Hurghada 2025 – L'aventure désertique ultime en Égypte",
    "title": "Safari en quad à Hurghada 2025 – L'aventure désertique ultime en Égypte",
    "excerpt": "Aventure safari en quad dans le désert d'Hurghada – conduite palpitante, village bédouin, thé égyptien, et coucher de soleil spectaculaire.",
    "content": "<h2>Safari en quad à Hurghada 2025 – L'aventure ultime dans le désert</h2><p>Partez à l'aventure en safari quad à travers le désert époustouflant d'Hurghada. Une expérience excitante incluant la conduite de quads sur les dunes de sable et la visite d'un village bédouin traditionnel.
</p><h3>Programme (3 heures)</h3><ul><li>09:00 – Récupération de l'équipement et instructions de sécurité à Hurghada
</li><li>09:30 – Départ en quad à travers les dunes dorées
</li><li>10:30 – Visite d'un village bédouin – Thé bédouin authentique et échange avec les bédouins
</li><li>11:00 – Profiter du coucher de soleil spectaculaire dans le désert
</li><li>12:00 – Retour à Hurghada
</li></ul><h3>Ce qui est inclus</h3><ul><li>Location de quad moderne (3 heures)
</li><li>Casque et équipement de sécurité
</li><li>Guide safari expert
</li><li>Thé bédouin traditionnel
</li><li>Transfert aller-retour depuis l'hôtel
</li></ul><h3>Infos importantes</h3><ul><li>Pas besoin de permis de conduire
</li><li>Convient aux débutants et enfants dès 6 ans (en passager)
</li><li>Vêtements confortables, chaussures fermées, lunettes de soleil, crème solaire
</li></ul>"
  }
];

require('dotenv').config({path: require('path').join(__dirname, '..', '..', '..', '.env.local')});
const {createClient} = require('@supabase/supabase-js');
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

(async()=>{
  for(const u of updates){
    const {error}=await sb.from('content_translations').upsert({
      table_name: 'blog_posts',
      row_id: u.row_id,
      locale: u.locale,
      name: u.name,
      title: u.title,
      excerpt: u.excerpt,
      content: u.content
    }, {onConflict: 'table_name,row_id,locale'});
    if(error) console.log(u.row_id.substring(0,12), 'ERROR:', error.message);
    else console.log(u.row_id.substring(0,12), 'UPDATED');
  }
})();