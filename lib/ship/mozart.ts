import {
  BarbellIcon,
  BathtubIcon,
  ChefHatIcon,
  FlowerLotusIcon,
  MaskHappyIcon,
  ScissorsIcon,
  SwimmingPoolIcon,
  TShirtIcon,
  ThermometerHotIcon,
  WheelchairIcon,
  WifiHighIcon,
} from '@phosphor-icons/react';
import type { Ship } from './types';

// Content transcribed from docs/riverside-mozart-culinary.json and
// docs/riverside-mozart-spa-fitness.json. The first section of each source file
// is the document header (its image becomes `heroImage`, its title is replaced by
// our own `label`), so only the remaining sections appear here. Source titles
// shaped "KICKER / TITLE" are split into `kicker` + `title`.
//
// The gallery, the ship copy, and the first seven amenities come from the
// design, not the JSONs. The four amenities after those — sauna, fitness,
// spa treatments, hair salon — were derived from what the spa JSON describes in
// prose, so that "View all amenities" has something to reveal; they are not from
// an official Riverside amenity list, and are the first thing to replace when
// one exists.
//
// None of this travels on the wire — see docs/contracts/ship-details.md.

/** How many amenities the card shows before "View all amenities". */
export const AMENITIES_PREVIEW_COUNT = 7;

const MOZART_EXTERIOR =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/WBC_3_08.08.2022_Danube-Knee_Hungary.webp';
const MOZART_AT_SEA =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-060.webp';
const MOZART_SPA_HERO =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-027.webp';
const MOZART_POOL =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-030.webp';
const MOZART_DECK_BAR =
  'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/Riverside_Mozart_Deck_Bar-0144.webp';
const MOZART_WATERSIDE =
  'https://riverside-cruises.com/assets/local/Culinary/Mozart/_1280xAUTO_crop_center_90_none/74651/ADCrystalMozartOct2016-waterside.webp';

export const RIVERSIDE_MOZART: Ship = {
  id: 'riverside_mozart',
  name: 'Riverside Mozart',
  gallery: [MOZART_EXTERIOR, MOZART_SPA_HERO, MOZART_POOL, MOZART_DECK_BAR],
  description:
    'A getaway on the Riverside Mozart means packing your suitcase just once, experiencing scenic wonders, culture, and history, and just being happy. In one of our world-class restaurants. At the spa with a sauna and massage. On an excursion. Or simply sipping an Earl Grey or a Taittinger Rosé on the Vista Deck as the beautiful Wachau Valley landscape passes by. It’s all about letting go.',
  descriptionRest:
    'Four restaurants, each with a character of its own, change their specialties as the ship glides from one region to the next, always with a selection of fine wines alongside. Below deck, the counter-current pool, the sauna and steam bath areas, and a Technogym-equipped fitness center keep your days as active — or as unhurried — as you want them to be.',
  amenities: [
    { id: 'free_wifi', label: 'Free Wifi', icon: WifiHighIcon },
    { id: 'accessible', label: 'Accessible', icon: WheelchairIcon },
    { id: 'pool', label: 'Pool', icon: SwimmingPoolIcon },
    { id: 'theater', label: 'Theater', icon: MaskHappyIcon },
    { id: 'modern_bathroom', label: 'Modern bathroom', icon: BathtubIcon },
    { id: 'laundry_services', label: 'Laundry services', icon: TShirtIcon },
    { id: 'international_cuisine', label: 'International cuisine', icon: ChefHatIcon },
    { id: 'sauna_steam_bath', label: 'Sauna & steam bath', icon: ThermometerHotIcon },
    { id: 'fitness_center', label: 'Fitness center', icon: BarbellIcon },
    { id: 'spa_treatments', label: 'Spa treatments', icon: FlowerLotusIcon },
    { id: 'hair_salon', label: 'Hair salon', icon: ScissorsIcon },
  ],
  experiences: [
    {
      id: 'culinary',
      label: 'Culinary experiences',
      cardImage: MOZART_WATERSIDE,
      heroImage: MOZART_AT_SEA,
      sections: [
        {
          id: 'first_class_cuisine',
          title: 'First-class cuisine on the Mozart',
          text: "Luxury means having a choice. On the Riverside Mozart, the choice is yours. Four different restaurants offer genuine culinary perfection and variety. With the ship's gentle passage, the onboard specialties change, reflecting the flavors of each region – always accompanied by a selection of fine wines.",
          images: [],
        },
        {
          id: 'waterside_restaurant',
          kicker: 'And always a joy to return to',
          title: 'Waterside Restaurant',
          text: 'The main restaurant on board, the Waterside is elegantly and tastefully designed in natural tones. In the morning and at lunchtime, we serve an expansive buffet, while in the evening, the space transforms into a softly lit fine dining experience. Here, surrounded by views of the water, guests sit in the magical blue hour and do one thing above all: savor the moment.',
          images: [MOZART_WATERSIDE],
        },
        {
          id: 'at_the_atelier',
          kicker: 'The aroma of fine coffee',
          title: 'At the Atelier',
          text: "In our Atelier, flavors, regional ingredients, and culinary artistry come together in creations you'll be dreaming about long after you return home. In the morning, the air is filled with the aroma of fine coffee and irresistible pastries – the perfect breakfast for late risers. At lunchtime, our culinary experts serve up light, seasonal dishes. And in the evening, the Atelier becomes a showcase of food and flavor craftsmanship, understated elegance, and the pure quality of the finest regional ingredients. Simply exquisite. Additional charges may apply depending on your selected culinary package.",
          images: [
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_1024xAUTO_crop_center-center_none/74425/Riverside_Mozart_Atelier1.webp',
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_412xAUTO_crop_center-center_none/74423/ADCrystalMozart_Atelier2.webp',
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_412xAUTO_crop_center-center_none/74424/Riverside_Mozart_Atelier3.webp',
          ],
        },
        {
          id: 'blue_bar_and_grill',
          kicker: 'Enjoy lunch',
          title: 'Blue Bar & Grill',
          text: 'Stroll to the stern of the ship for lunch at the Blue Bar Grill, overlooking the water. Enjoy a more casual, yet equally delicious lunch of burgers, wraps, sandwiches, pasta and crunchy salads.',
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/ADCrystalMozartOct2016-126.webp',
          ],
        },
        {
          id: 'vintage_room',
          kicker: 'Savor special evenings',
          title: 'In our Vintage Room',
          text: "So exclusive and distinctive, the Riverside Mozart's Vintage Room deserves a chapter of its own: the Vintage Room aboard the Riverside Mozart. On select evenings, our chefs present an exquisite 6- to 7-course menu, perfectly paired with exceptional wines carefully selected by our Head Sommelier. Up to 12 guests gather at the long table to enjoy the finest cuisine in an elegant and intimate setting. For a lighter option, the Champagne Vintage Room offers a refined 4-course lunch menu – perfect for indulging during the day. Curated flavors, premium wines, and an exclusive atmosphere make the Vintage Room a truly special place for unforgettable culinary moments. Additional charges apply.",
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_1024xAUTO_crop_center-center_none/ADCrystalMozartOct2016-021-1.webp',
            'https://riverside-cruises.com/assets/local/Mozart/_412xAUTO_crop_center-center_none/ADCrystalMozartOct2016-114.webp',
            'https://riverside-cruises.com/assets/local/Mozart/_412xAUTO_crop_center-center_none/ADCrystalMozartOct2016-113-1.webp',
          ],
        },
        {
          id: 'cove_bar',
          kicker: 'Drinks with a botanical soul',
          title: 'Cove Bar',
          text: 'The Cove Bar invites you into a unique world of flavors, where herbs, spices, and floral notes come together in refined cocktails. Our bartenders – true masters of their craft – transform drinks into extraordinary moments of indulgence. Let yourself be surprised by the harmonious blend of natural ingredients and creative mixology – layered, balanced, and full of depth. From subtle floral tones to bold exotic spices, each cocktail is a celebration for the senses.',
          images: [
            'https://riverside-cruises.com/assets/local/Culinary/Mozart/_1280xAUTO_crop_center_90_none/78192/riverside-mozart-cove-bar.webp',
          ],
        },
        {
          id: 'vista_grill_and_bar',
          kicker: 'Delights with a view',
          title: 'Vista Grill & Vista Bar',
          text: "The name Vista says it all. Here, enjoy an expansive menu and beautiful views. Sit in the shade of a canvas, gazing out as you pass by the ever-changing landscape. Feast on freshly grilled fish or steaks. And the special barbecue events deliver yet another crowning moment on your Riverside Mozart cruise. Whether relaxing at sunset or under the stars, the pop-up bar on the Vista Deck is a brilliant place to enjoy life's pleasures. Will you choose a French 75 or a Blood Orange Cosmo? The Vista Bar is the perfect place to toast the good life.",
          images: [MOZART_DECK_BAR],
        },
      ],
    },
    {
      id: 'spa_fitness',
      label: 'Onboard fitness & wellness',
      cardImage: MOZART_POOL,
      heroImage: MOZART_SPA_HERO,
      sections: [
        {
          id: 'aboard_the_mozart',
          title: 'Spa & Fitness aboard the Mozart',
          text: 'Despite Riverside\'s incredible culinary offerings, you can keep "scale creep" at bay with our active shore excursion options and onboard opportunities for sports and fitness. Plus, what would exercise be without relaxation afterward?',
          images: [],
        },
        {
          id: 'indoor_pool_and_jacuzzi',
          title: 'Indoor Pool & Jacuzzi',
          text: "Whether it's a refreshing dip in the pool or lap swimming, the Riverside Mozart's indoor counter-current swimming pool is ideal. Meanwhile, the Jacuzzi offers a quiet (and bubbly) way to soak and relax.",
          images: [MOZART_POOL],
        },
        {
          id: 'sauna_and_fitness',
          title: 'Sauna & Fitness',
          text: 'Would you like to relax after your workout or excursion and work up a good sweat? No problem. On board the Riverside Mozart, there are sauna and steam bath areas for men and women. For muscle training and stretching exercises, head to the Fitness Center. Modern equipment from Technogym, free weights, and mats enable a daily fitness regimen.',
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_1280xAUTO_crop_center_90_none/38124/ADCrystalMozartOct2016-024.webp',
          ],
        },
        {
          id: 'body_treatments',
          title: 'Body treatments, facials & hair salon',
          text: 'Step into our massage and treatment rooms, where qualified technicians offer sports massage, foot reflexology massage, massage with aromatic oil, and more. A variety of facial treatments are also available, featuring luxury Natura Bissé products from Barcelona. And if you need a cut or style before dinner, our hairdresser is a true expert.',
          images: [
            'https://riverside-cruises.com/assets/local/Mozart/_768xAUTO_crop_center-center_none/38176/ADCrystalMozartOct2016-163.webp',
            'https://riverside-cruises.com/assets/local/Mozart/_768xAUTO_crop_center-center_none/38140/iStock-170958613.webp',
          ],
        },
      ],
    },
  ],
};
