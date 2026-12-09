import type { Category, CategoryId, City, CityId, Mode, ModeId, Pace, PaceId } from '../types';

export const CATS: Record<CategoryId, Category> = {
  "nature": {
    "label": "Nature",
    "color": "#2e9e5b"
  },
  "art": {
    "label": "Art",
    "color": "#7c4dc4"
  },
  "history": {
    "label": "History",
    "color": "#b97a0f"
  },
  "food": {
    "label": "Food & drink",
    "color": "#d64541"
  },
  "architecture": {
    "label": "Architecture",
    "color": "#2f6fb2"
  },
  "views": {
    "label": "Views",
    "color": "#0e7c66"
  }
};

export const MODES: Record<ModeId, Mode> = {
  "walk": {
    "label": "Walk",
    "speed": 4.8,
    "gmode": "walking",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"13\" cy=\"4.5\" r=\"1.8\"/><path d=\"M13 7l-2.2 5L8 15.5M11 12l2.8 1.6L15 17M10.8 12L9 18l-2 3M13.8 13.6L15.5 17l1 3.5\"/></svg>"
  },
  "bike": {
    "label": "Bike",
    "speed": 15,
    "gmode": "bicycling",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5.5\" cy=\"17\" r=\"3.2\"/><circle cx=\"18.5\" cy=\"17\" r=\"3.2\"/><path d=\"M5.5 17L9 9h6l3.5 8M9 9L8 5.5H6M15 9l-1.5-4h-2\"/></svg>"
  },
  "ebike": {
    "label": "E-bike",
    "speed": 21,
    "gmode": "bicycling",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5.5\" cy=\"17\" r=\"3.2\"/><circle cx=\"18.5\" cy=\"17\" r=\"3.2\"/><path d=\"M5.5 17L9 9h6l3.5 8M9 9L8 5.5H6\"/><path d=\"M12.6 10.5l-2 3h2.4l-1.8 3\" fill=\"currentColor\" stroke=\"none\"/></svg>"
  },
  "scooter": {
    "label": "Scooter",
    "speed": 19,
    "gmode": "bicycling",
    "icon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5\" cy=\"18\" r=\"2.4\"/><circle cx=\"19\" cy=\"18\" r=\"2.4\"/><path d=\"M5 18h9l2.5-7H19l1 7M16.5 11L15 5.5h-2.2\"/></svg>"
  }
};

export const PACES: Record<PaceId, Pace> = {
  "stops": {
    "label": "Stop & explore",
    "short": "Stop-heavy",
    "ratio": "~20% moving · 80% at stops",
    "desc": "More places, proper time at each.",
    "stayScale": 1,
    "distPenalty": 20,
    "stayPenalty": 0.55,
    "scenicBonus": 0,
    "flowBonus": -6,
    "maxStops": 99
  },
  "balanced": {
    "label": "Balanced",
    "short": "Balanced",
    "ratio": "~45% moving · 55% at stops",
    "desc": "A few good stops, proper legs between them.",
    "stayScale": 1,
    "distPenalty": 14,
    "stayPenalty": 0.35,
    "scenicBonus": 10,
    "flowBonus": 0,
    "maxStops": 99
  },
  "moving": {
    "label": "Keep moving",
    "short": "Movement-first",
    "ratio": "~70% moving · 30% pauses",
    "desc": "Fewer stops, quick pauses — long scenic stretches.",
    "stayScale": 0.35,
    "distPenalty": 4.5,
    "stayPenalty": 0.08,
    "scenicBonus": 38,
    "flowBonus": 14,
    "maxStops": 4
  }
};

export const CITY_CURRENCY: Partial<Record<CityId, string>> = {
  "sf": "$",
  "paris": "€",
  "nyc": "$",
  "london": "£",
  "rome": "€",
  "barcelona": "€",
  "amsterdam": "€",
  "tokyo": "¥",
  "la": "$",
  "chicago": "$",
  "boston": "$",
  "seattle": "$",
  "dc": "$",
  "miami": "$",
  "vegas": "$",
  "neworleans": "$",
  "austin": "$",
  "sandiego": "$"
};

export const CITIES: Record<CityId, City> = {
  "sf": {
    "name": "San Francisco",
    "country": "United States",
    "starts": [
      {
        "label": "Union Square",
        "address": "Geary St & Powell St, San Francisco",
        "lat": 37.788,
        "lng": -122.4074,
        "elev": 10
      },
      {
        "label": "Ferry Building",
        "address": "1 Ferry Building, Embarcadero at Market St, San Francisco",
        "lat": 37.7955,
        "lng": -122.3937,
        "elev": 3
      },
      {
        "label": "Fisherman's Wharf",
        "address": "Jefferson St & Taylor St, San Francisco",
        "lat": 37.808,
        "lng": -122.4177,
        "elev": 3
      },
      {
        "label": "Golden Gate Bridge — Welcome Center",
        "address": "Coastal Trail, Golden Gate Bridge, San Francisco",
        "lat": 37.8078,
        "lng": -122.4747,
        "elev": 70
      },
      {
        "label": "Chinatown Gate",
        "address": "Grant Ave & Bush St, San Francisco",
        "lat": 37.7907,
        "lng": -122.4056,
        "elev": 22
      },
      {
        "label": "Mission Dolores Park",
        "address": "19th St & Dolores St, San Francisco",
        "lat": 37.7596,
        "lng": -122.4269,
        "elev": 55
      },
      {
        "label": "Palace of Fine Arts",
        "address": "3601 Lyon St, San Francisco",
        "lat": 37.8029,
        "lng": -122.4484,
        "elev": 5
      },
      {
        "label": "Japantown — Peace Plaza",
        "address": "1610 Geary Blvd, San Francisco",
        "lat": 37.7851,
        "lng": -122.4297,
        "elev": 30
      }
    ],
    "pois": [
      {
        "name": "Ferry Building Marketplace",
        "lat": 37.7955,
        "lng": -122.3937,
        "elev": 3,
        "cats": [
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "1 Ferry Building, Embarcadero at Market St, San Francisco",
        "blurb": "Farmers-market food hall in the 1898 ferry terminal — grab a coffee and watch the bay."
      },
      {
        "name": "Coit Tower & Telegraph Hill",
        "lat": 37.8024,
        "lng": -122.4058,
        "elev": 83,
        "cats": [
          "history",
          "views",
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 10,
        "visitKind": "ticketed-indoor",
        "address": "1 Telegraph Hill Blvd, San Francisco",
        "blurb": "1930s tower with Depression-era murals inside and a 360° view from the top of the hill."
      },
      {
        "name": "Washington Square Park",
        "lat": 37.8006,
        "lng": -122.4102,
        "elev": 10,
        "cats": [
          "nature"
        ],
        "mins": 15,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Filbert St & Stockton St, North Beach, San Francisco",
        "blurb": "North Beach's front lawn — tai chi in the morning, Italian cafés on every corner."
      },
      {
        "name": "Chinatown — Dragon Gate & Grant Ave",
        "lat": 37.7907,
        "lng": -122.4056,
        "elev": 22,
        "cats": [
          "history",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Grant Ave & Bush St, San Francisco",
        "blurb": "The oldest Chinatown in North America. Bakeries, herb shops and lantern-strung alleys."
      },
      {
        "name": "SFMOMA",
        "lat": 37.7857,
        "lng": -122.4011,
        "elev": 10,
        "cats": [
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 30,
        "visitKind": "ticketed-indoor",
        "costNote": "Ages 18 and under free",
        "ticketUrl": "https://www.sfmoma.org/tickets/",
        "address": "151 Third St, San Francisco",
        "blurb": "Seven floors of modern art — the living wall and the Fisher Collection are the highlights."
      },
      {
        "name": "Yerba Buena Gardens",
        "lat": 37.7849,
        "lng": -122.4024,
        "elev": 10,
        "cats": [
          "nature",
          "art"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "750 Howard St, San Francisco",
        "blurb": "Waterfall memorial, lawns and public art tucked between downtown towers."
      },
      {
        "name": "Palace of Fine Arts",
        "lat": 37.8029,
        "lng": -122.4484,
        "elev": 5,
        "cats": [
          "architecture",
          "nature",
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "3601 Lyon St, San Francisco",
        "blurb": "A Roman-style rotunda on a lagoon, built for the 1915 World's Fair. Swans included."
      },
      {
        "name": "Conservatory of Flowers",
        "lat": 37.7726,
        "lng": -122.4603,
        "elev": 72,
        "cats": [
          "nature"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 15,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://gggp.org/tickets/",
        "address": "100 John F Kennedy Dr, Golden Gate Park, San Francisco",
        "blurb": "Victorian glasshouse from 1879 full of tropical plants and a butterfly room."
      },
      {
        "name": "Japanese Tea Garden",
        "lat": 37.7701,
        "lng": -122.4702,
        "elev": 76,
        "cats": [
          "nature",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 14,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://gggp.org/tickets/",
        "address": "75 Hagiwara Tea Garden Dr, Golden Gate Park, San Francisco",
        "blurb": "The oldest public Japanese garden in the US — pagodas, koi ponds, drum bridge."
      },
      {
        "name": "de Young Museum",
        "lat": 37.7715,
        "lng": -122.4687,
        "elev": 70,
        "cats": [
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "Free for ages 17 and under; observation tower is free",
        "ticketUrl": "https://tickets.famsf.org/",
        "address": "50 Hagiwara Tea Garden Dr, Golden Gate Park, San Francisco",
        "blurb": "Fine arts in a copper-clad landmark; the free observation tower has the best park view."
      },
      {
        "name": "Alamo Square & the Painted Ladies",
        "lat": 37.7763,
        "lng": -122.4348,
        "elev": 71,
        "cats": [
          "architecture",
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 25,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Hayes St & Steiner St, San Francisco",
        "blurb": "The famous row of Victorian houses with the downtown skyline behind them."
      },
      {
        "name": "Mission Dolores Park",
        "lat": 37.7596,
        "lng": -122.4269,
        "elev": 55,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "19th St & Dolores St, San Francisco",
        "blurb": "Sunny hillside park with a full skyline view — the Mission's weekend living room."
      },
      {
        "name": "Mission Dolores (1776)",
        "lat": 37.7644,
        "lng": -122.4268,
        "elev": 16,
        "cats": [
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 7,
        "visitKind": "ticketed-indoor",
        "address": "3321 16th St, San Francisco",
        "blurb": "San Francisco's oldest building, a Spanish mission chapel with a quiet cemetery garden."
      },
      {
        "name": "Ferry Plaza Farmers Market",
        "lat": 37.795,
        "lng": -122.394,
        "elev": 3,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Embarcadero at Market St, San Francisco",
        "blurb": "If it's Saturday, this is the city's best breakfast. Stalls wrap the whole waterfront."
      },
      {
        "name": "Exploratorium",
        "lat": 37.8017,
        "lng": -122.3973,
        "elev": 3,
        "cats": [
          "art",
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 180,
        "visitQuickMin": 60,
        "entryCost": 40,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.exploratorium.edu/tickets",
        "address": "Pier 15, Embarcadero at Green St, San Francisco",
        "blurb": "Hands-on science and art on the pier — the Tactile Dome and bay windows steal the show."
      },
      {
        "name": "Lafayette Park",
        "lat": 37.7916,
        "lng": -122.4278,
        "elev": 112,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 15,
        "visitTypicalMin": 25,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Washington St & Gough St, Pacific Heights, San Francisco",
        "blurb": "Pacific Heights hilltop lawn with bay views and almost no crowds."
      },
      {
        "name": "Powell–Hyde Cable Car",
        "lat": 37.7845,
        "lng": -122.4078,
        "elev": 10,
        "cats": [
          "views",
          "history"
        ],
        "mins": 60,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 13,
        "visitKind": "scenic-ride",
        "costNote": "1-day Passport $13 — cheaper than two $8 single rides; queues at Powell can be long",
        "address": "Powell St & Market St, San Francisco",
        "blurb": "The hill-climbing cable car from downtown over Nob Hill toward the bay — hang on for the turns and the bay reveal at the top."
      },
      {
        "name": "F-Line Heritage Streetcar",
        "lat": 37.7955,
        "lng": -122.3937,
        "elev": 3,
        "cats": [
          "views",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 5,
        "visitKind": "scenic-ride",
        "costNote": "Muni day pass $5 (cable cars not included)",
        "address": "Market St & Embarcadero, San Francisco",
        "blurb": "Vintage streetcars collected from all over the world, running the Embarcadero from the Ferry Building to Fisherman's Wharf."
      }
    ]
  },
  "paris": {
    "name": "Paris",
    "country": "France",
    "starts": [
      {
        "label": "Louvre — Pyramide",
        "address": "Rue de Rivoli, 75001 Paris",
        "lat": 48.8611,
        "lng": 2.3364,
        "elev": 35
      },
      {
        "label": "Eiffel Tower — Champ de Mars",
        "address": "Champ de Mars, 5 Avenue Anatole France, 75007 Paris",
        "lat": 48.8556,
        "lng": 2.2986,
        "elev": 35
      },
      {
        "label": "Sacré-Cœur — Montmartre",
        "address": "35 Rue du Chevalier-de-la-Barre, 75018 Paris",
        "lat": 48.8867,
        "lng": 2.3431,
        "elev": 130
      },
      {
        "label": "Notre-Dame — Île de la Cité",
        "address": "6 Parvis Notre-Dame, Place Jean-Paul II, 75004 Paris",
        "lat": 48.853,
        "lng": 2.3499,
        "elev": 35
      },
      {
        "label": "Arc de Triomphe",
        "address": "Place Charles de Gaulle, 75008 Paris",
        "lat": 48.8738,
        "lng": 2.295,
        "elev": 60
      },
      {
        "label": "Saint-Germain-des-Prés",
        "address": "Place Saint-Germain-des-Prés, 75006 Paris",
        "lat": 48.854,
        "lng": 2.3325,
        "elev": 35
      },
      {
        "label": "Bastille",
        "address": "Place de la Bastille, 75004 Paris",
        "lat": 48.8533,
        "lng": 2.3692,
        "elev": 40
      },
      {
        "label": "Gare du Nord",
        "address": "18 Rue de Dunkerque, 75010 Paris",
        "lat": 48.8809,
        "lng": 2.3553,
        "elev": 52
      }
    ],
    "pois": [
      {
        "name": "Jardin des Tuileries",
        "lat": 48.8635,
        "lng": 2.3275,
        "elev": 35,
        "cats": [
          "nature",
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Place de la Concorde, 75001 Paris",
        "blurb": "Formal gardens between the Louvre and Concorde — fountains, statues, green chairs."
      },
      {
        "name": "Musée d'Orsay",
        "lat": 48.86,
        "lng": 2.3266,
        "elev": 30,
        "cats": [
          "art",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 16,
        "visitKind": "ticketed-indoor",
        "costNote": "Free for under-18s and EEA residents under 26",
        "ticketUrl": "https://www.musee-orsay.fr/en/buy-ticket",
        "address": "1 Rue de la Légion d'Honneur, 75007 Paris",
        "blurb": "Impressionists inside a Beaux-Arts railway station. The giant clock window is iconic."
      },
      {
        "name": "Notre-Dame & Île de la Cité",
        "lat": 48.853,
        "lng": 2.3499,
        "elev": 35,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "6 Parvis Notre-Dame, Place Jean-Paul II, 75004 Paris",
        "blurb": "The island where Paris began — the cathedral, the Seine quays, and medieval streets."
      },
      {
        "name": "Sainte-Chapelle",
        "lat": 48.8554,
        "lng": 2.345,
        "elev": 35,
        "cats": [
          "history",
          "architecture",
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 16,
        "visitKind": "ticketed-indoor",
        "costNote": "€22 for visitors from outside the EEA",
        "ticketUrl": "https://www.sainte-chapelle.fr/en/",
        "address": "10 Boulevard du Palais, 75001 Paris",
        "blurb": "A 13th-century chapel that is almost entirely stained glass. Go when the sun is out."
      },
      {
        "name": "Luxembourg Gardens",
        "lat": 48.8462,
        "lng": 2.3372,
        "elev": 46,
        "cats": [
          "nature"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Rue Auguste Comte, 75006 Paris",
        "blurb": "62 acres of lawns, orchards, puppet theatres and model sailboats on the pond."
      },
      {
        "name": "Panthéon",
        "lat": 48.846,
        "lng": 2.346,
        "elev": 61,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 75,
        "visitQuickMin": 40,
        "entryCost": 13,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.paris-pantheon.fr/en/",
        "address": "Place du Panthéon, 75005 Paris",
        "blurb": "France's hall of heroes under a vast dome, with Foucault's pendulum swinging inside."
      },
      {
        "name": "Le Marais & Place des Vosges",
        "lat": 48.8556,
        "lng": 2.3655,
        "elev": 35,
        "cats": [
          "food",
          "history",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Place des Vosges, 75004 Paris",
        "blurb": "Paris's oldest square, falafel on Rue des Rosiers, and boutiques in medieval lanes."
      },
      {
        "name": "Musée de l'Orangerie",
        "lat": 48.8638,
        "lng": 2.3226,
        "elev": 35,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 75,
        "visitQuickMin": 40,
        "entryCost": 12.5,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.musee-orangerie.fr/en/article/tickets-and-prices-rp207",
        "address": "Jardin des Tuileries, Place de la Concorde, 75001 Paris",
        "blurb": "Monet's Water Lilies fill two oval rooms built just for them. Small, calm, perfect."
      },
      {
        "name": "Trocadéro Gardens",
        "lat": 48.8612,
        "lng": 2.2892,
        "elev": 56,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Place du Trocadéro, 75016 Paris",
        "blurb": "The classic Eiffel Tower viewpoint across the river, fountains below."
      },
      {
        "name": "Sacré-Cœur & Montmartre",
        "lat": 48.8867,
        "lng": 2.3431,
        "elev": 130,
        "cats": [
          "views",
          "history",
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "35 Rue du Chevalier-de-la-Barre, 75018 Paris",
        "blurb": "White basilica on the hill, artists in Place du Tertre, vineyards round the corner."
      },
      {
        "name": "Canal Saint-Martin",
        "lat": 48.871,
        "lng": 2.3658,
        "elev": 42,
        "cats": [
          "nature",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Quai de Jemmapes, 75010 Paris",
        "blurb": "Tree-lined canal with iron footbridges and the cafés of the 10th around it."
      },
      {
        "name": "Palais Royal Gardens",
        "lat": 48.8637,
        "lng": 2.3364,
        "elev": 36,
        "cats": [
          "nature",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Place Colette, 75001 Paris",
        "blurb": "A serene arcaded garden hidden a minute from the Louvre crowds."
      },
      {
        "name": "Shakespeare and Company",
        "lat": 48.8526,
        "lng": 2.3472,
        "elev": 35,
        "cats": [
          "history"
        ],
        "mins": 15,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "37 Rue de la Bûcherie, 75005 Paris",
        "blurb": "The legendary Left Bank bookshop facing Notre-Dame. Tiny, creaky, wonderful."
      },
      {
        "name": "Marché aux Puces approach — Montmartre vines",
        "lat": 48.8881,
        "lng": 2.34,
        "elev": 112,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Rue des Saules & Rue Saint-Vincent, 75018 Paris",
        "blurb": "La Vigne de Montmartre, Paris's working vineyard, and the pink house of La Maison Rose."
      },
      {
        "name": "Métro 6 — Eiffel Tower Crossing",
        "lat": 48.8533,
        "lng": 2.2896,
        "elev": 35,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 25,
        "entryCost": 5.1,
        "visitKind": "scenic-ride",
        "costNote": "Two €2.55 singles; Navigo Day €12.30 if you're riding more",
        "address": "Bir-Hakeim Métro station, Boulevard de Grenelle, Paris",
        "blurb": "The elevated stretch of line 6 crosses the Seine on the Pont de Bir-Hakeim — the Eiffel Tower fills the window, then you're back across."
      }
    ]
  },
  "nyc": {
    "name": "New York",
    "country": "United States",
    "starts": [
      {
        "label": "Times Square",
        "address": "Broadway & W 42nd St, New York",
        "lat": 40.758,
        "lng": -73.9855,
        "elev": 25
      },
      {
        "label": "Grand Central Terminal",
        "address": "89 E 42nd St, New York",
        "lat": 40.7527,
        "lng": -73.9772,
        "elev": 16
      },
      {
        "label": "Central Park South — Columbus Circle",
        "address": "Columbus Circle, Central Park South, New York",
        "lat": 40.7681,
        "lng": -73.9819,
        "elev": 20
      },
      {
        "label": "Battery Park",
        "address": "Battery Park, State St, New York",
        "lat": 40.7033,
        "lng": -74.017,
        "elev": 5
      },
      {
        "label": "DUMBO — Brooklyn Bridge",
        "address": "Washington St & Water St, Brooklyn, New York",
        "lat": 40.7033,
        "lng": -73.9881,
        "elev": 8
      },
      {
        "label": "Chelsea — High Line",
        "address": "Gansevoort St & Washington St, New York",
        "lat": 40.748,
        "lng": -74.0048,
        "elev": 9
      },
      {
        "label": "Museum Mile — The Met",
        "address": "1000 Fifth Ave, New York",
        "lat": 40.7794,
        "lng": -73.9632,
        "elev": 26
      },
      {
        "label": "Williamsburg — Bedford Ave",
        "address": "Bedford Ave & N 7th St, Brooklyn, New York",
        "lat": 40.7081,
        "lng": -73.9571,
        "elev": 10
      }
    ],
    "pois": [
      {
        "name": "Bryant Park",
        "lat": 40.7536,
        "lng": -73.9832,
        "elev": 16,
        "cats": [
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 35,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Avenue of the Americas & W 42nd St, New York",
        "blurb": "A green rectangle behind the Public Library — chess, coffee, and skyline on all sides."
      },
      {
        "name": "New York Public Library — Rose Reading Room",
        "lat": 40.7527,
        "lng": -73.9813,
        "elev": 16,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "476 Fifth Ave, New York",
        "blurb": "Beaux-Arts marble, lions out front, and one of the great reading rooms anywhere."
      },
      {
        "name": "The Met — Fifth Avenue",
        "lat": 40.7794,
        "lng": -73.9632,
        "elev": 26,
        "cats": [
          "art",
          "history"
        ],
        "mins": 45,
        "visitTypicalMin": 240,
        "visitQuickMin": 90,
        "entryCost": 30,
        "visitKind": "ticketed-indoor",
        "costNote": "Pay-what-you-wish for NY State residents",
        "ticketUrl": "https://engage.metmuseum.org/admissions",
        "address": "1000 Fifth Ave, New York",
        "blurb": "5,000 years of art. With limited time: the Temple of Dendur and the American Wing court."
      },
      {
        "name": "Central Park — Bethesda Terrace",
        "lat": 40.7738,
        "lng": -73.971,
        "elev": 26,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Central Park at W 72nd St, New York",
        "blurb": "The park's ornate heart — arcade tiles, the fountain, and rowboats on the Lake."
      },
      {
        "name": "Central Park — Conservatory Garden",
        "lat": 40.7938,
        "lng": -73.9523,
        "elev": 31,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Fifth Ave & E 105th St, Central Park, New York",
        "blurb": "Six acres of formal gardens in the park's quiet northeast corner. No bikes, no noise."
      },
      {
        "name": "MoMA",
        "lat": 40.7614,
        "lng": -73.9776,
        "elev": 20,
        "cats": [
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 60,
        "entryCost": 30,
        "visitKind": "ticketed-indoor",
        "costNote": "Free for ages 16 and under",
        "ticketUrl": "https://visit.moma.org/select",
        "address": "11 W 53rd St, New York",
        "blurb": "Starry Night, Monet's triptych and a sculpture garden — floor 5 first if time is short."
      },
      {
        "name": "The High Line",
        "lat": 40.748,
        "lng": -74.0048,
        "elev": 9,
        "cats": [
          "nature",
          "architecture",
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Gansevoort St & Washington St, New York",
        "blurb": "A park built on an elevated freight rail line, running above Chelsea's streets."
      },
      {
        "name": "Chelsea Market",
        "lat": 40.7424,
        "lng": -74.0061,
        "elev": 6,
        "cats": [
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "75 Ninth Ave, New York",
        "blurb": "Food hall in the old Nabisco factory where the Oreo was invented."
      },
      {
        "name": "St. Patrick's Cathedral",
        "lat": 40.7585,
        "lng": -73.976,
        "elev": 16,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "Fifth Ave & E 50th St, New York",
        "blurb": "Gothic Revival spires wedged between Fifth Avenue's towers. Step inside for the quiet."
      },
      {
        "name": "Top of The Rock — Rockefeller Center",
        "lat": 40.7593,
        "lng": -73.9794,
        "elev": 20,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 43,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.topoftherocknyc.com/buy-tickets/",
        "address": "30 Rockefeller Plaza, New York",
        "blurb": "The view that includes the Empire State Building in it. Art Deco everywhere below."
      },
      {
        "name": "Washington Square Park & the Arch",
        "lat": 40.7308,
        "lng": -73.9973,
        "elev": 10,
        "cats": [
          "history",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 35,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Washington Square, Greenwich Village, New York",
        "blurb": "Greenwich Village's stage — buskers, chess hustlers and the marble arch."
      },
      {
        "name": "The Morgan Library & Museum",
        "lat": 40.749,
        "lng": -73.9814,
        "elev": 15,
        "cats": [
          "art",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.themorgan.org/tickets",
        "address": "225 Madison Ave, New York",
        "blurb": "A banker's palace of books — Gutenberg bibles in a room that smells of leather."
      },
      {
        "name": "Grand Central — Main Concourse",
        "lat": 40.7527,
        "lng": -73.9772,
        "elev": 16,
        "cats": [
          "architecture",
          "food"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "89 E 42nd St, New York",
        "blurb": "The celestial ceiling, the whispering gallery, and the oyster bar downstairs."
      },
      {
        "name": "Little Island",
        "lat": 40.7421,
        "lng": -74.01,
        "elev": 5,
        "cats": [
          "nature",
          "views",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Pier 55, Hudson River at W 13th St, New York",
        "blurb": "A park floating on tulip-shaped pillars over the Hudson, opened in 2021."
      },
      {
        "name": "Roosevelt Island Tramway",
        "lat": 40.7616,
        "lng": -73.9597,
        "elev": 20,
        "cats": [
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 35,
        "visitQuickMin": 20,
        "entryCost": 6,
        "visitKind": "scenic-ride",
        "costNote": "Same fare as the subway, each way",
        "address": "59th St & 2nd Ave, Manhattan, New York",
        "blurb": "A gondola ride over the East River beside the Queensboro Bridge — Manhattan behind you, Roosevelt Island below."
      }
    ]
  },
  "london": {
    "name": "London",
    "country": "United Kingdom",
    "starts": [
      {
        "label": "Westminster — Big Ben",
        "address": "Westminster, London SW1A 0AA",
        "lat": 51.5007,
        "lng": -0.1246,
        "elev": 8
      },
      {
        "label": "King's Cross Station",
        "address": "Euston Rd, London N1 9AL",
        "lat": 51.5308,
        "lng": -0.1238,
        "elev": 25
      },
      {
        "label": "London Bridge",
        "address": "London Bridge, London SE1 9RA",
        "lat": 51.5055,
        "lng": -0.0877,
        "elev": 10
      },
      {
        "label": "Waterloo — South Bank",
        "address": "South Bank, River Thames, London SE1",
        "lat": 51.5033,
        "lng": -0.112,
        "elev": 8
      },
      {
        "label": "South Kensington — Museums",
        "address": "Exhibition Rd, South Kensington, London SW7",
        "lat": 51.4941,
        "lng": -0.1762,
        "elev": 22
      },
      {
        "label": "Camden Town",
        "address": "Camden High St, London NW1 8AF",
        "lat": 51.539,
        "lng": -0.1426,
        "elev": 30
      },
      {
        "label": "Greenwich",
        "address": "Greenwich town centre, London SE10",
        "lat": 51.4779,
        "lng": -0.0015,
        "elev": 20
      }
    ],
    "pois": [
      {
        "name": "British Museum",
        "lat": 51.5194,
        "lng": -0.127,
        "elev": 28,
        "cats": [
          "art",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 60,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "Great Russell St, London WC1B 3DG",
        "blurb": "The Rosetta Stone, the Parthenon sculptures and two million years of history — free, and far too big for one visit."
      },
      {
        "name": "Tower of London",
        "lat": 51.5081,
        "lng": -0.0759,
        "elev": 10,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 90,
        "entryCost": 38,
        "visitKind": "ticketed-indoor",
        "costNote": "Children 5–15 £19; under 5s free",
        "ticketUrl": "https://www.hrp.org.uk/tower-of-london/visit/tickets-and-prices/",
        "address": "Tower Hill, London EC3N 4AB",
        "blurb": "Fortress, palace and prison in one — the Crown Jewels and a Beefeater tour are the essentials."
      },
      {
        "name": "Tate Modern",
        "lat": 51.5076,
        "lng": -0.0994,
        "elev": 8,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "Bankside, London SE1 9TG",
        "blurb": "Modern art inside a power station on the Thames — the Turbine Hall alone is worth the stop."
      },
      {
        "name": "St Paul's Cathedral",
        "lat": 51.5138,
        "lng": -0.0984,
        "elev": 20,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 120,
        "visitQuickMin": 45,
        "entryCost": 26,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.stpauls.co.uk/tickets",
        "address": "St Paul's Churchyard, London EC4M 8AD",
        "blurb": "Wren's great dome — climb to the Whispering Gallery, then up to the Golden Gallery for the view."
      },
      {
        "name": "Borough Market",
        "lat": 51.5055,
        "lng": -0.091,
        "elev": 8,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "8 Southwark St, London SE1 1TL",
        "blurb": "London's oldest food market under the railway arches — go hungry, graze slowly."
      },
      {
        "name": "Hyde Park & Kensington Gardens",
        "lat": 51.5073,
        "lng": -0.1657,
        "elev": 25,
        "cats": [
          "nature"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Serpentine Rd, Hyde Park, London",
        "blurb": "350 acres of green in the middle of the city — the Serpentine, the Diana fountain, deckchairs on the lawn."
      },
      {
        "name": "London Eye",
        "lat": 51.5033,
        "lng": -0.1195,
        "elev": 8,
        "cats": [
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 35,
        "entryCost": 29,
        "visitKind": "ticketed-indoor",
        "costNote": "From price online; a full rotation takes ~30 min",
        "ticketUrl": "https://www.londoneye.com/tickets-and-prices/",
        "address": "Riverside Building, County Hall, Westminster Bridge Rd, London SE1 7PB",
        "blurb": "A slow half-hour rotation 135 m over the Thames — the whole city in one revolution."
      },
      {
        "name": "South Bank — riverside walk",
        "lat": 51.5065,
        "lng": -0.115,
        "elev": 8,
        "cats": [
          "views",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "South Bank, River Thames, London SE1",
        "blurb": "The Thames path from Westminster towards Tower Bridge — buskers, second-hand book stalls and skyline views."
      },
      {
        "name": "Camden Market",
        "lat": 51.5416,
        "lng": -0.1466,
        "elev": 30,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Camden High St, London NW1 8AF",
        "blurb": "Canalside markets and street food in the old stables by the lock — loud, cheap and fun."
      },
      {
        "name": "Greenwich Park & Royal Observatory",
        "lat": 51.4779,
        "lng": -0.0015,
        "elev": 45,
        "cats": [
          "views",
          "nature",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "Observatory entry ~£20 if you go in",
        "address": "Blackheath Ave, Greenwich, London SE10 8XJ",
        "blurb": "Stand on the Prime Meridian line, then take the hilltop view back over the river to the City."
      },
      {
        "name": "Sky Garden",
        "lat": 51.5113,
        "lng": -0.0835,
        "elev": 15,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Free — but book a ticket slot ahead",
        "address": "20 Fenchurch St, London EC3M 8AF",
        "blurb": "A public garden in the sky on the top floors of the Walkie-Talkie — the best free view in London."
      },
      {
        "name": "Notting Hill & Portobello Road",
        "lat": 51.5167,
        "lng": -0.2055,
        "elev": 30,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Portobello Rd, Notting Hill, London W11",
        "blurb": "Pastel terraces and the Portobello antiques market — at its best on a Saturday morning."
      },
      {
        "name": "Westminster & Big Ben",
        "lat": 51.5007,
        "lng": -0.1246,
        "elev": 8,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Westminster, London SW1A 0AA",
        "blurb": "The postcard shot: Parliament, Big Ben and Westminster Bridge over the Thames."
      },
      {
        "name": "Buckingham Palace & St James's Park",
        "lat": 51.5014,
        "lng": -0.1419,
        "elev": 12,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Buckingham Palace, London SW1A 1AA",
        "blurb": "Pelicans in the park, guards at the palace gates — Changing the Guard is around 11am on scheduled days."
      },
      {
        "name": "Covent Garden",
        "lat": 51.5117,
        "lng": -0.124,
        "elev": 20,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Covent Garden Piazza, London WC2E 8RF",
        "blurb": "Street performers in the piazza, the old market halls, and Neal's Yard hidden round the corner."
      },
      {
        "name": "The National Gallery",
        "lat": 51.5089,
        "lng": -0.1283,
        "elev": 22,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "Trafalgar Square, London WC2N 5DN",
        "blurb": "Van Gogh's Sunflowers, Turner and Monet — 2,300 paintings on Trafalgar Square, all free."
      },
      {
        "name": "DLR Front Seat to Greenwich",
        "lat": 51.5138,
        "lng": -0.0895,
        "elev": 20,
        "cats": [
          "views"
        ],
        "mins": 40,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 8.9,
        "visitKind": "scenic-ride",
        "costNote": "Counts toward the £8.90 Zone 1–2 daily cap",
        "address": "Bank DLR station, City of London",
        "blurb": "Driverless trains, so the front seat is yours — gliding between the towers of Canary Wharf on the way to Greenwich and back."
      }
    ]
  },
  "rome": {
    "name": "Rome",
    "country": "Italy",
    "starts": [
      {
        "label": "Roma Termini",
        "address": "Via Giovanni Giolitti 40, 00185 Rome",
        "lat": 41.901,
        "lng": 12.5013,
        "elev": 55
      },
      {
        "label": "Colosseum",
        "address": "Piazza del Colosseo 1, 00184 Rome",
        "lat": 41.8902,
        "lng": 12.4922,
        "elev": 25
      },
      {
        "label": "Pantheon — Centro Storico",
        "address": "Piazza della Rotonda, 00186 Rome",
        "lat": 41.8986,
        "lng": 12.4769,
        "elev": 20
      },
      {
        "label": "Vatican — St Peter's Square",
        "address": "Piazza San Pietro, 00120 Vatican City",
        "lat": 41.9022,
        "lng": 12.4539,
        "elev": 20
      },
      {
        "label": "Trastevere",
        "address": "Piazza di Santa Maria in Trastevere, 00153 Rome",
        "lat": 41.8897,
        "lng": 12.4692,
        "elev": 20
      },
      {
        "label": "Spanish Steps",
        "address": "Piazza di Spagna, 00187 Rome",
        "lat": 41.9058,
        "lng": 12.4823,
        "elev": 30
      },
      {
        "label": "Villa Borghese",
        "address": "Piazzale Napoleone I, Villa Borghese, 00197 Rome",
        "lat": 41.9142,
        "lng": 12.4921,
        "elev": 55
      }
    ],
    "pois": [
      {
        "name": "Colosseum",
        "lat": 41.8902,
        "lng": 12.4922,
        "elev": 25,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 40,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 18,
        "visitKind": "ticketed-indoor",
        "costNote": "24h ticket also covers the Forum & Palatine; under-18s free",
        "ticketUrl": "https://ticketing.colosseo.it/en/",
        "address": "Piazza del Colosseo 1, 00184 Rome",
        "blurb": "The Flavian amphitheatre — 50,000 Romans watched gladiators where you are standing."
      },
      {
        "name": "Roman Forum & Palatine Hill",
        "lat": 41.8925,
        "lng": 12.4853,
        "elev": 30,
        "cats": [
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 0,
        "visitKind": "ticketed-indoor",
        "costNote": "Entry is on the Colosseum combined ticket (~€18)",
        "ticketUrl": "https://ticketing.colosseo.it/en/",
        "address": "Via della Salara Vecchia 5/6, 00186 Rome",
        "blurb": "The ruins of the empire's downtown — temples, triumphal arches and the hill where Rome was founded."
      },
      {
        "name": "Vatican Museums & Sistine Chapel",
        "lat": 41.9065,
        "lng": 12.4536,
        "elev": 30,
        "cats": [
          "art",
          "history"
        ],
        "mins": 45,
        "visitTypicalMin": 240,
        "visitQuickMin": 120,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "€20 at the desk; €25 booked online incl. fee",
        "ticketUrl": "https://tickets.museivaticani.va/home",
        "address": "Viale Vaticano, 00165 Rome",
        "blurb": "Miles of galleries ending at Michelangelo's ceiling. Book ahead — the queue is legendary."
      },
      {
        "name": "St Peter's Basilica",
        "lat": 41.9022,
        "lng": 12.4539,
        "elev": 20,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Free entry; dome climb ~€10",
        "address": "Piazza San Pietro, 00120 Vatican City",
        "blurb": "The largest church in the world — Michelangelo's Pietà and that vast dome overhead."
      },
      {
        "name": "Pantheon",
        "lat": 41.8986,
        "lng": 12.4769,
        "elev": 20,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 7,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.pantheonroma.com/en/tickets",
        "address": "Piazza della Rotonda, 00186 Rome",
        "blurb": "A 2,000-year-old concrete dome with the sky showing through the oculus — still the largest of its kind."
      },
      {
        "name": "Trevi Fountain & Spanish Steps",
        "lat": 41.9009,
        "lng": 12.4833,
        "elev": 25,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Piazza di Trevi, 00187 Rome",
        "blurb": "Toss a coin in the Trevi, then climb the Spanish Steps for the view over the rooftops."
      },
      {
        "name": "Galleria Borghese & Gardens",
        "lat": 41.9142,
        "lng": 12.4921,
        "elev": 55,
        "cats": [
          "art",
          "nature"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 90,
        "entryCost": 17,
        "visitKind": "ticketed-indoor",
        "costNote": "Timed 2-hour slots — booking required; gardens free",
        "ticketUrl": "https://galleriaborghese.cultura.gov.it/en/",
        "address": "Piazzale Scipione Borghese 5, 00197 Rome",
        "blurb": "Bernini and Caravaggio in a villa inside Rome's favourite park. Small, timed, superb."
      },
      {
        "name": "Trastevere",
        "lat": 41.8897,
        "lng": 12.4692,
        "elev": 20,
        "cats": [
          "food",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Piazza di Santa Maria in Trastevere, 00153 Rome",
        "blurb": "Ivy-covered lanes across the river — the Rome that Romans actually eat and drink in."
      },
      {
        "name": "Campo de' Fiori",
        "lat": 41.8956,
        "lng": 12.4722,
        "elev": 18,
        "cats": [
          "food",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Piazza Campo de' Fiori, 00186 Rome",
        "blurb": "A flower and food market by day, an aperitivo square by night, watched over by Giordano Bruno."
      },
      {
        "name": "Castel Sant'Angelo",
        "lat": 41.9031,
        "lng": 12.4663,
        "elev": 20,
        "cats": [
          "history",
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 16,
        "visitKind": "ticketed-indoor",
        "address": "Lungotevere Castello 50, 00193 Rome",
        "blurb": "Hadrian's tomb turned papal fortress — the rooftop terrace has one of Rome's best views."
      },
      {
        "name": "Orange Garden — Aventine Hill",
        "lat": 41.8857,
        "lng": 12.4801,
        "elev": 45,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Via di Santa Sabina, Aventine Hill, 00153 Rome",
        "blurb": "Orange trees and a postcard view of St Peter's — plus the famous Aventine keyhole two doors down."
      },
      {
        "name": "Monti",
        "lat": 41.8947,
        "lng": 12.4919,
        "elev": 45,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Via dei Serpenti, Monti, 00184 Rome",
        "blurb": "Rome's oldest neighbourhood — vintage shops, wine bars and laundry strung over cobbled lanes."
      },
      {
        "name": "Piazza Navona",
        "lat": 41.8992,
        "lng": 12.4731,
        "elev": 18,
        "cats": [
          "architecture",
          "art"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Piazza Navona, 00186 Rome",
        "blurb": "Bernini's Fountain of the Four Rivers in a baroque, stadium-shaped square."
      }
    ]
  },
  "barcelona": {
    "name": "Barcelona",
    "country": "Spain",
    "starts": [
      {
        "label": "Plaça de Catalunya",
        "address": "Plaça de Catalunya, 08002 Barcelona",
        "lat": 41.387,
        "lng": 2.17,
        "elev": 15
      },
      {
        "label": "Sagrada Família",
        "address": "Carrer de Mallorca 401, 08013 Barcelona",
        "lat": 41.4036,
        "lng": 2.1744,
        "elev": 35
      },
      {
        "label": "Gothic Quarter — Cathedral",
        "address": "Pla de la Seu, 08002 Barcelona",
        "lat": 41.384,
        "lng": 2.1761,
        "elev": 15
      },
      {
        "label": "Passeig de Gràcia",
        "address": "Passeig de Gràcia, 08007 Barcelona",
        "lat": 41.3917,
        "lng": 2.1649,
        "elev": 35
      },
      {
        "label": "Barceloneta",
        "address": "Passeig Marítim de la Barceloneta, 08003 Barcelona",
        "lat": 41.3809,
        "lng": 2.1886,
        "elev": 5
      },
      {
        "label": "Park Güell",
        "address": "Carrer d'Olot 7, 08024 Barcelona",
        "lat": 41.4145,
        "lng": 2.1527,
        "elev": 170
      },
      {
        "label": "Sants Station",
        "address": "Plaça dels Països Catalans, 08014 Barcelona",
        "lat": 41.3795,
        "lng": 2.1403,
        "elev": 30
      }
    ],
    "pois": [
      {
        "name": "Sagrada Família",
        "lat": 41.4036,
        "lng": 2.1744,
        "elev": 35,
        "cats": [
          "architecture",
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 26,
        "visitKind": "ticketed-indoor",
        "costNote": "Basic ticket incl. audio-guide app; towers €36; under-11s free",
        "ticketUrl": "https://sagradafamilia.org/en/tickets",
        "address": "Carrer de Mallorca 401, 08013 Barcelona",
        "blurb": "Gaudí's unfinished basilica — a stone forest inside, still rising after 140 years."
      },
      {
        "name": "Park Güell",
        "lat": 41.4145,
        "lng": 2.1527,
        "elev": 170,
        "cats": [
          "nature",
          "architecture",
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 18,
        "visitKind": "ticketed-indoor",
        "costNote": "Monumental Zone ticket, online only; the rest of the park is free",
        "ticketUrl": "https://parkguell.barcelona/en/buy-tickets",
        "address": "Carrer d'Olot 7, 08024 Barcelona",
        "blurb": "Mosaic dragon, the wavy bench and the whole city below — Gaudí's garden suburb that became a park."
      },
      {
        "name": "Casa Batlló",
        "lat": 41.3917,
        "lng": 2.1649,
        "elev": 35,
        "cats": [
          "architecture",
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 29,
        "visitKind": "ticketed-indoor",
        "costNote": "From price — varies by date and ticket type",
        "ticketUrl": "https://www.casabatllo.es/en/online-tickets/",
        "address": "Passeig de Gràcia 43, 08007 Barcelona",
        "blurb": "A house like an underwater dream — dragon-back roof, bone-like balconies, barely a straight line."
      },
      {
        "name": "Gothic Quarter & Cathedral",
        "lat": 41.384,
        "lng": 2.1761,
        "elev": 15,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Pla de la Seu, 08002 Barcelona",
        "blurb": "Roman walls and medieval lanes around the cathedral — get happily lost for a while."
      },
      {
        "name": "La Boqueria Market",
        "lat": 41.3817,
        "lng": 2.1717,
        "elev": 12,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "La Rambla 91, 08001 Barcelona",
        "blurb": "Barcelona's great food market just off La Rambla — juice cups, jamón and seafood counters."
      },
      {
        "name": "Mercat de Sant Antoni",
        "lat": 41.3785,
        "lng": 2.1621,
        "elev": 25,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Carrer del Comte d'Urgell 1, 08011 Barcelona",
        "blurb": "An 1882 iron market hall rebuilt in 2018 — produce, seafood and bookstalls inside, with the famous Sunday second-hand book market spreading outside."
      },
      {
        "name": "Barceloneta Beach",
        "lat": 41.3754,
        "lng": 2.1901,
        "elev": 3,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Passeig Marítim de la Barceloneta, 08003 Barcelona",
        "blurb": "The city beach — a wide promenade, with seafood restaurants in the old fishermen's quarter behind it."
      },
      {
        "name": "Montjuïc Castle",
        "lat": 41.3634,
        "lng": 2.1645,
        "elev": 173,
        "cats": [
          "views",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 12,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.barcelona.cat/castelldemontjuic",
        "address": "Carretera de Montjuïc 66, 08038 Barcelona",
        "blurb": "A fortress on the hill with 360° views over the port and city — ride the cable car up."
      },
      {
        "name": "Palau de la Música Catalana",
        "lat": 41.3876,
        "lng": 2.1753,
        "elev": 20,
        "cats": [
          "architecture",
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 20,
        "visitKind": "ticketed-indoor",
        "costNote": "Guided-tour ticket",
        "ticketUrl": "https://www.palaumusica.cat/en",
        "address": "Carrer del Palau de la Música 4-6, 08003 Barcelona",
        "blurb": "A modernista concert hall of stained glass and mosaics — the great skylight alone justifies the tour."
      },
      {
        "name": "Passeig de Gràcia & La Pedrera",
        "lat": 41.3936,
        "lng": 2.1649,
        "elev": 35,
        "cats": [
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "La Pedrera entry ~€29 if you go in",
        "address": "Passeig de Gràcia 92, 08008 Barcelona",
        "blurb": "Barcelona's grandest avenue — Gaudí and Domènech façades facing off on the Block of Discord."
      },
      {
        "name": "Picasso Museum — El Born",
        "lat": 41.3851,
        "lng": 2.181,
        "elev": 12,
        "cats": [
          "art",
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 14,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://museupicassobcn.cat/en/plan-your-visit",
        "address": "Carrer de Montcada 15-23, 08003 Barcelona",
        "blurb": "Picasso's formative years in five medieval palaces, in the lanes of El Born."
      },
      {
        "name": "Bunkers del Carmel",
        "lat": 41.4194,
        "lng": 2.1667,
        "elev": 260,
        "cats": [
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Carrer de Marià Lavèrnia, 08032 Barcelona",
        "blurb": "Civil-war anti-aircraft batteries turned into the city's best free viewpoint."
      },
      {
        "name": "Ciutadella Park",
        "lat": 41.388,
        "lng": 2.1868,
        "elev": 8,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Passeig de Picasso 21, 08003 Barcelona",
        "blurb": "The downtown green lung — rowing boats on the lake, a monumental fountain, the zoo next door."
      },
      {
        "name": "Arc de Triomf",
        "lat": 41.3917,
        "lng": 2.1806,
        "elev": 12,
        "cats": [
          "architecture"
        ],
        "mins": 15,
        "visitTypicalMin": 25,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Passeig de Lluís Companys, 08003 Barcelona",
        "blurb": "A red-brick, Moorish-style arch from the 1888 Expo, at the top of a palm-lined promenade."
      }
    ]
  },
  "amsterdam": {
    "name": "Amsterdam",
    "country": "Netherlands",
    "starts": [
      {
        "label": "Amsterdam Centraal",
        "address": "Stationsplein, 1012 AB Amsterdam",
        "lat": 52.3791,
        "lng": 4.9003,
        "elev": 3
      },
      {
        "label": "Dam Square",
        "address": "Dam Square, 1012 JS Amsterdam",
        "lat": 52.3731,
        "lng": 4.8923,
        "elev": 2
      },
      {
        "label": "Museumplein",
        "address": "Museumplein, 1071 Amsterdam",
        "lat": 52.3567,
        "lng": 4.879,
        "elev": 2
      },
      {
        "label": "Jordaan — Westermarkt",
        "address": "Westermarkt, 1016 Amsterdam",
        "lat": 52.3745,
        "lng": 4.8837,
        "elev": 2
      },
      {
        "label": "De Pijp — Albert Cuyp",
        "address": "Albert Cuypstraat, De Pijp, 1073 Amsterdam",
        "lat": 52.356,
        "lng": 4.895,
        "elev": 2
      },
      {
        "label": "Leidseplein — Vondelpark",
        "address": "Leidseplein, 1017 PT Amsterdam",
        "lat": 52.3632,
        "lng": 4.8828,
        "elev": 2
      },
      {
        "label": "Amsterdam Noord — A'DAM",
        "address": "Overhoeksplein 5, 1031 KS Amsterdam",
        "lat": 52.3839,
        "lng": 4.9023,
        "elev": 3
      }
    ],
    "pois": [
      {
        "name": "Rijksmuseum",
        "lat": 52.36,
        "lng": 4.8852,
        "elev": 2,
        "cats": [
          "art",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 75,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "Free for under-18s; book a start time",
        "ticketUrl": "https://www.rijksmuseum.nl/en/tickets",
        "address": "Museumstraat 1, 1071 XX Amsterdam",
        "blurb": "Rembrandt's Night Watch and Vermeer's Milkmaid — 800 years of Dutch art in one palace of a museum."
      },
      {
        "name": "Van Gogh Museum",
        "lat": 52.3584,
        "lng": 4.8811,
        "elev": 2,
        "cats": [
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "Online only; free for under-18s",
        "ticketUrl": "https://www.vangoghmuseum.nl/en/tickets",
        "address": "Museumplein 6, 1071 DJ Amsterdam",
        "blurb": "The world's largest Van Gogh collection — the Sunflowers, The Bedroom, and his letters home."
      },
      {
        "name": "Anne Frank House",
        "lat": 52.3752,
        "lng": 4.884,
        "elev": 2,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 75,
        "visitQuickMin": 60,
        "entryCost": 16.5,
        "visitKind": "ticketed-indoor",
        "costNote": "Online only — released Tuesdays for six weeks ahead",
        "ticketUrl": "https://www.annefrank.org/en/museum/tickets/",
        "address": "Prinsengracht 263-267, 1015 GV Amsterdam",
        "blurb": "The secret annex where Anne Frank wrote her diary. Small, quiet, unforgettable."
      },
      {
        "name": "Jordaan & the Nine Streets",
        "lat": 52.373,
        "lng": 4.88,
        "elev": 2,
        "cats": [
          "architecture",
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Wolvenstraat, Jordaan, 1016 EM Amsterdam",
        "blurb": "The prettiest canal lanes — boutiques, brown cafés and houseboats in the old weavers' quarter."
      },
      {
        "name": "Vondelpark",
        "lat": 52.358,
        "lng": 4.8686,
        "elev": 2,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Vondelpark, 1071 Amsterdam",
        "blurb": "Amsterdam's beloved park — ponds, rose gardens and the whole city out on bikes."
      },
      {
        "name": "Albert Cuyp Market",
        "lat": 52.356,
        "lng": 4.895,
        "elev": 2,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Albert Cuypstraat, De Pijp, 1073 Amsterdam",
        "blurb": "The city's biggest street market, in De Pijp — fresh stroopwafels made in front of you."
      },
      {
        "name": "Canal Ring — the Golden Bend",
        "lat": 52.366,
        "lng": 4.888,
        "elev": 2,
        "cats": [
          "architecture",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Herengracht & Leidsestraat, 1017 Amsterdam",
        "blurb": "The grandest stretch of the Herengracht, where the richest merchants built the widest houses."
      },
      {
        "name": "NEMO Science Museum",
        "lat": 52.3742,
        "lng": 4.9123,
        "elev": 3,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 18,
        "visitKind": "ticketed-indoor",
        "costNote": "The rooftop terrace itself is free",
        "ticketUrl": "https://www.nemosciencemuseum.nl/en/",
        "address": "Oosterdok 2, 1011 VX Amsterdam",
        "blurb": "A green copper ship rising from the harbour — hands-on science inside, a free rooftop deck on top."
      },
      {
        "name": "A'DAM Lookout",
        "lat": 52.3839,
        "lng": 4.9023,
        "elev": 3,
        "cats": [
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 16.5,
        "visitKind": "ticketed-indoor",
        "costNote": "The over-the-edge swing costs extra",
        "ticketUrl": "https://www.adamlookout.com/tickets/",
        "address": "Overhoeksplein 5, 1031 KS Amsterdam",
        "blurb": "Across the IJ by free ferry — a 100 m tower with a 360° deck and a swing that tips you over the edge."
      },
      {
        "name": "Hortus Botanicus",
        "lat": 52.3664,
        "lng": 4.9086,
        "elev": 2,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 13.5,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.dehortus.nl/en/",
        "address": "Plantage Middenlaan 2a, 1018 DD Amsterdam",
        "blurb": "One of the world's oldest botanical gardens — palm houses and a butterfly greenhouse dating to 1638."
      },
      {
        "name": "Museumplein",
        "lat": 52.3567,
        "lng": 4.879,
        "elev": 2,
        "cats": [
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Museumplein, 1071 Amsterdam",
        "blurb": "The great green square between the Rijksmuseum, the Van Gogh Museum and the Concertgebouw."
      },
      {
        "name": "Westerpark & Westergas",
        "lat": 52.386,
        "lng": 4.874,
        "elev": 2,
        "cats": [
          "nature",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Haarlemmerweg, Westerpark, 1014 Amsterdam",
        "blurb": "A park built around the old gasworks — markets, cafés and a cinema inside the industrial halls."
      },
      {
        "name": "Dam Square & Royal Palace",
        "lat": 52.3731,
        "lng": 4.8923,
        "elev": 2,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "Palace entry ~€12.50 if you go in",
        "address": "Dam Square, 1012 JS Amsterdam",
        "blurb": "Amsterdam's front square — the Royal Palace, the National Monument and the Nieuwe Kerk."
      },
      {
        "name": "IJ Ferry to NDSM",
        "lat": 52.3802,
        "lng": 4.9007,
        "elev": 3,
        "cats": [
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "scenic-ride",
        "address": "Ferry terminal, De Ruijterkade behind Amsterdam Centraal",
        "blurb": "The free ferry across the IJ to the NDSM wharf — cranes, street art and the old shipyard, with the city skyline behind you on the way back."
      }
    ]
  },
  "tokyo": {
    "name": "Tokyo",
    "country": "Japan",
    "starts": [
      {
        "label": "Tokyo Station — Marunouchi",
        "address": "1 Chome Marunouchi, Chiyoda City, Tokyo",
        "lat": 35.6812,
        "lng": 139.7671,
        "elev": 5
      },
      {
        "label": "Asakusa — Sensō-ji",
        "address": "2-3-1 Asakusa, Taito City, Tokyo",
        "lat": 35.7148,
        "lng": 139.7967,
        "elev": 5
      },
      {
        "label": "Ueno Station",
        "address": "7 Chome Ueno, Taito City, Tokyo",
        "lat": 35.7141,
        "lng": 139.7774,
        "elev": 15
      },
      {
        "label": "Shinjuku Station",
        "address": "3 Chome Shinjuku, Shinjuku City, Tokyo",
        "lat": 35.6896,
        "lng": 139.7006,
        "elev": 35
      },
      {
        "label": "Shibuya Station",
        "address": "1 Chome Dogenzaka, Shibuya City, Tokyo",
        "lat": 35.6595,
        "lng": 139.7005,
        "elev": 20
      },
      {
        "label": "Harajuku Station",
        "address": "1 Chome Jingumae, Shibuya City, Tokyo",
        "lat": 35.6702,
        "lng": 139.7027,
        "elev": 35
      },
      {
        "label": "Akihabara Station",
        "address": "Sotokanda, Chiyoda City, Tokyo",
        "lat": 35.6984,
        "lng": 139.7731,
        "elev": 10
      },
      {
        "label": "Ginza",
        "address": "Ginza Crossing, 4 Chome Ginza, Chuo City, Tokyo",
        "lat": 35.6717,
        "lng": 139.765,
        "elev": 8
      }
    ],
    "pois": [
      {
        "name": "Sensō-ji — Asakusa",
        "lat": 35.7148,
        "lng": 139.7967,
        "elev": 5,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "2-3-1 Asakusa, Taito City, Tokyo",
        "blurb": "Tokyo's oldest temple — the giant red lantern of the Kaminarimon gate and the Nakamise shopping street."
      },
      {
        "name": "Tokyo National Museum — Ueno",
        "lat": 35.7188,
        "lng": 139.7765,
        "elev": 15,
        "cats": [
          "art",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 1100,
        "visitKind": "ticketed-indoor",
        "costNote": "Ueno Park itself is free",
        "address": "13-9 Uenokoen, Taito City, Tokyo",
        "blurb": "Japan's greatest treasures — samurai armour, ukiyo-e prints and tea bowls, in Ueno Park."
      },
      {
        "name": "Meiji Shrine & Yoyogi Park",
        "lat": 35.6764,
        "lng": 139.6993,
        "elev": 35,
        "cats": [
          "nature",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1-1 Yoyogikamizonocho, Shibuya City, Tokyo",
        "blurb": "A forest of 100,000 trees in the middle of the city, leading to the great wooden torii gate."
      },
      {
        "name": "Shibuya Crossing",
        "lat": 35.6595,
        "lng": 139.7005,
        "elev": 20,
        "cats": [
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Shibuya Scramble Crossing, Dogenzaka, Shibuya City, Tokyo",
        "blurb": "The world's busiest crossing — watch a scramble of thousands from the station windows above."
      },
      {
        "name": "Shibuya Sky",
        "lat": 35.6584,
        "lng": 139.7022,
        "elev": 20,
        "cats": [
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 45,
        "entryCost": 2700,
        "visitKind": "ticketed-indoor",
        "costNote": "Online price before 3pm; book ahead — slots sell out",
        "ticketUrl": "https://www.shibuya-scramble-square.com/sky/ticket/",
        "address": "Shibuya Scramble Square, 2-24-12 Shibuya, Shibuya City, Tokyo",
        "blurb": "An open-air rooftop 229 m above Shibuya — the crossing below, and Mt Fuji on clear days."
      },
      {
        "name": "Shinjuku Gyoen",
        "lat": 35.6852,
        "lng": 139.71,
        "elev": 35,
        "cats": [
          "nature"
        ],
        "mins": 30,
        "visitTypicalMin": 75,
        "visitQuickMin": 40,
        "entryCost": 500,
        "visitKind": "ticketed-indoor",
        "address": "11 Naitomachi, Shinjuku City, Tokyo",
        "blurb": "Tokyo's finest garden — French, English and Japanese gardens in one calm green space."
      },
      {
        "name": "teamLab Planets — Toyosu",
        "lat": 35.6491,
        "lng": 139.7898,
        "elev": 3,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 3800,
        "visitKind": "ticketed-indoor",
        "costNote": "Dynamic pricing ¥3,800–4,600; online only, no door sales",
        "ticketUrl": "https://teamlabplanets.dmm.com/en",
        "address": "6-1-16 Toyosu, Koto City, Tokyo",
        "blurb": "Wade barefoot through water filled with digital koi — book a timed slot well ahead."
      },
      {
        "name": "Imperial Palace East Gardens",
        "lat": 35.6865,
        "lng": 139.7575,
        "elev": 15,
        "cats": [
          "nature",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1-1 Chiyoda, Chiyoda City, Tokyo",
        "blurb": "The former Edo Castle grounds — moats, guardhouses and lawns, free in the centre of Tokyo."
      },
      {
        "name": "Akihabara",
        "lat": 35.7023,
        "lng": 139.7745,
        "elev": 10,
        "cats": [
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Sotokanda, Chiyoda City, Tokyo",
        "blurb": "Electric Town — arcades, anime shops and electronics stores stacked to the sky."
      },
      {
        "name": "Harajuku — Takeshita Street",
        "lat": 35.6714,
        "lng": 139.703,
        "elev": 35,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Takeshita Street, Jingumae, Shibuya City, Tokyo",
        "blurb": "Tokyo's youth-fashion funnel — crêpe stands and vintage shops, with Omotesandō's architecture beyond."
      },
      {
        "name": "Tokyo Skytree",
        "lat": 35.7101,
        "lng": 139.8107,
        "elev": 5,
        "cats": [
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 2800,
        "visitKind": "ticketed-indoor",
        "costNote": "Tembo Deck — price varies by date, roughly ¥1,800–3,600",
        "ticketUrl": "https://www.tokyo-skytree.jp/en/ticket/",
        "address": "1-1-2 Oshiage, Sumida City, Tokyo",
        "blurb": "At 634 m the tallest tower in the world — on clear mornings Mt Fuji fills the window."
      },
      {
        "name": "Yanaka — old town",
        "lat": 35.7277,
        "lng": 139.7659,
        "elev": 20,
        "cats": [
          "history",
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Yanaka, Taito City, Tokyo",
        "blurb": "The Tokyo that survived — temple lanes, wooden houses and the Yanaka Ginza shopping street."
      },
      {
        "name": "Tsukiji Outer Market",
        "lat": 35.6654,
        "lng": 139.7707,
        "elev": 5,
        "cats": [
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "4 Chome Tsukiji, Chuo City, Tokyo",
        "blurb": "The old wholesale market's outer lanes still feed the city — tamagoyaki, tuna and street snacks."
      },
      {
        "name": "Yurikamome to Odaiba",
        "lat": 35.6665,
        "lng": 139.7597,
        "elev": 8,
        "cats": [
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 55,
        "visitQuickMin": 35,
        "entryCost": 660,
        "visitKind": "scenic-ride",
        "costNote": "Approx. fare for the return trip",
        "address": "Shimbashi Station, Minato City, Tokyo",
        "blurb": "The driverless line spirals up and over Rainbow Bridge to Odaiba — take the front seat for the full bay panorama."
      }
    ]
  },
  "la": {
    "name": "Los Angeles",
    "country": "United States",
    "starts": [
      {
        "label": "Union Station",
        "address": "800 N Alameda St, Los Angeles",
        "lat": 34.056,
        "lng": -118.2365,
        "elev": 90
      },
      {
        "label": "Pershing Square",
        "address": "532 S Olive St, Los Angeles",
        "lat": 34.0486,
        "lng": -118.253,
        "elev": 95
      },
      {
        "label": "Grand Central Market",
        "address": "317 S Broadway, Los Angeles",
        "lat": 34.0508,
        "lng": -118.2488,
        "elev": 95
      },
      {
        "label": "The Broad — Bunker Hill",
        "address": "221 S Grand Ave, Los Angeles",
        "lat": 34.0545,
        "lng": -118.2505,
        "elev": 100
      },
      {
        "label": "Little Tokyo",
        "address": "E 1st St & San Pedro St, Little Tokyo, Los Angeles",
        "lat": 34.0499,
        "lng": -118.239,
        "elev": 90
      },
      {
        "label": "Arts District",
        "address": "7th Place & Mateo St, Arts District, Los Angeles",
        "lat": 34.0339,
        "lng": -118.2295,
        "elev": 85
      },
      {
        "label": "LA Live — South Park",
        "address": "800 W Olympic Blvd, Los Angeles",
        "lat": 34.043,
        "lng": -118.2673,
        "elev": 90
      },
      {
        "label": "Echo Park Lake",
        "address": "751 Echo Park Ave, Los Angeles",
        "lat": 34.0731,
        "lng": -118.2606,
        "elev": 125
      }
    ],
    "pois": [
      {
        "name": "The Broad",
        "lat": 34.0545,
        "lng": -118.2505,
        "elev": 100,
        "cats": [
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 120,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "General admission free — reserve ahead; special exhibitions extra",
        "address": "221 S Grand Ave, Los Angeles",
        "blurb": "Contemporary art in the honeycomb 'veil' on Bunker Hill — the Infinity Mirror Rooms are the queue-worthy bit."
      },
      {
        "name": "MOCA — Museum of Contemporary Art",
        "lat": 34.0533,
        "lng": -118.2507,
        "elev": 100,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 45,
        "entryCost": 18,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.moca.org/visit",
        "address": "250 S Grand Ave, Los Angeles",
        "blurb": "Post-1940 art across the street from The Broad — Rothko, Rauschenberg and big rotating shows."
      },
      {
        "name": "Grand Central Market",
        "lat": 34.0508,
        "lng": -118.2488,
        "elev": 95,
        "cats": [
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "317 S Broadway, Los Angeles",
        "blurb": "Downtown's food hall since 1917 — pupusas, ramen, oysters and a neon sign for every stall."
      },
      {
        "name": "Angels Flight & Bunker Hill Steps",
        "lat": 34.0513,
        "lng": -118.2502,
        "elev": 97,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 15,
        "visitTypicalMin": 20,
        "visitQuickMin": 10,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "The funicular ride itself is ~$1 if you take it",
        "address": "351 S Hill St, Los Angeles",
        "blurb": "The world's shortest railway, climbing Bunker Hill since 1901 — ride it or take the steps beside it."
      },
      {
        "name": "Bradbury Building",
        "lat": 34.0505,
        "lng": -118.2478,
        "elev": 95,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "304 S Broadway, Los Angeles",
        "blurb": "An 1893 office block hiding a sunlit atrium of marble stairs and ornate ironwork — Blade Runner's favourite interior."
      },
      {
        "name": "Walt Disney Concert Hall",
        "lat": 34.0553,
        "lng": -118.2499,
        "elev": 100,
        "cats": [
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "The exterior and garden are free; tours and concerts extra",
        "address": "111 S Grand Ave, Los Angeles",
        "blurb": "Frank Gehry's billowing steel sails — walk the free garden and the rooftop-level walkways around it."
      },
      {
        "name": "City Hall Observation Deck",
        "lat": 34.0537,
        "lng": -118.2427,
        "elev": 92,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "200 N Spring St, Los Angeles",
        "blurb": "A free 27th-floor deck on the 1928 City Hall tower — the whole basin on a clear day, weekdays only."
      },
      {
        "name": "Little Tokyo",
        "lat": 34.0499,
        "lng": -118.239,
        "elev": 90,
        "cats": [
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "E 1st St & San Pedro St, Little Tokyo, Los Angeles",
        "blurb": "Ramen counters, mochi shops and the Japanese Village Plaza lanterns — one of only three Japantowns left in the US."
      },
      {
        "name": "Japanese American National Museum",
        "lat": 34.0497,
        "lng": -118.2385,
        "elev": 90,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 16,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.janm.org/tickets",
        "address": "100 N Central Ave, Los Angeles",
        "blurb": "The story of Japanese America, including a preserved barracks from the Heart Mountain incarceration camp."
      },
      {
        "name": "Arts District",
        "lat": 34.0339,
        "lng": -118.2295,
        "elev": 85,
        "cats": [
          "food",
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "7th Place & Mateo St, Arts District, Los Angeles",
        "blurb": "Warehouses turned breweries, galleries and some of the city's best restaurants, along mural-covered streets."
      },
      {
        "name": "6th Street Viaduct",
        "lat": 34.0325,
        "lng": -118.2285,
        "elev": 82,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "E 6th St Viaduct, Los Angeles",
        "blurb": "The 2022 'Ribbon of Light' bridge over the LA River — arches, skyline views and a park taking shape below."
      },
      {
        "name": "Grand Park",
        "lat": 34.0563,
        "lng": -118.2468,
        "elev": 95,
        "cats": [
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "200 N Grand Ave, Los Angeles",
        "blurb": "Twelve acres of lawns and a pink-umbrella'd fountain terrace linking City Hall to the Music Center."
      },
      {
        "name": "Echo Park Lake",
        "lat": 34.0731,
        "lng": -118.2606,
        "elev": 125,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "751 Echo Park Ave, Los Angeles",
        "blurb": "Lotus beds, pedal boats and the downtown skyline framed over the water — LA's prettiest small lake."
      },
      {
        "name": "Olvera Street & El Pueblo",
        "lat": 34.0577,
        "lng": -118.2383,
        "elev": 88,
        "cats": [
          "history",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Olvera Street, El Pueblo de Los Angeles, Los Angeles",
        "blurb": "The city's birthplace — a Mexican marketplace street beside the oldest house in Los Angeles (1818)."
      },
      {
        "name": "Central Library",
        "lat": 34.0503,
        "lng": -118.2549,
        "elev": 95,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "630 W 5th St, Los Angeles",
        "blurb": "A 1926 landmark with a tiled pyramid tower, murals and a rotunda — the Maguire Gardens outside are a calm lunch spot."
      },
      {
        "name": "The Last Bookstore",
        "lat": 34.0477,
        "lng": -118.2496,
        "elev": 92,
        "cats": [
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "453 S Spring St, Los Angeles",
        "blurb": "A vast bookshop in an old bank — a tunnel made of books, vinyl upstairs, and the vault still in the wall."
      }
    ]
  },
  "chicago": {
    "name": "Chicago",
    "country": "United States",
    "starts": [
      {
        "label": "Millennium Park",
        "address": "201 E Randolph St, Chicago",
        "lat": 41.8826,
        "lng": -87.6226,
        "elev": 180
      },
      {
        "label": "Union Station",
        "address": "225 S Canal St, Chicago",
        "lat": 41.8786,
        "lng": -87.6359,
        "elev": 180
      },
      {
        "label": "Riverwalk — State Street",
        "address": "State St & Wacker Dr, Chicago",
        "lat": 41.888,
        "lng": -87.6278,
        "elev": 178
      },
      {
        "label": "Art Institute of Chicago",
        "address": "111 S Michigan Ave, Chicago",
        "lat": 41.8796,
        "lng": -87.6237,
        "elev": 180
      },
      {
        "label": "Navy Pier",
        "address": "600 E Grand Ave, Chicago",
        "lat": 41.8917,
        "lng": -87.6063,
        "elev": 180
      },
      {
        "label": "Museum Campus — Field Museum",
        "address": "1400 S DuSable Lake Shore Dr, Chicago",
        "lat": 41.8662,
        "lng": -87.617,
        "elev": 180
      },
      {
        "label": "Magnificent Mile — Water Tower",
        "address": "806 N Michigan Ave, Chicago",
        "lat": 41.8972,
        "lng": -87.6244,
        "elev": 180
      },
      {
        "label": "Buckingham Fountain — Grant Park",
        "address": "301 S Columbus Dr, Grant Park, Chicago",
        "lat": 41.8758,
        "lng": -87.6189,
        "elev": 180
      }
    ],
    "pois": [
      {
        "name": "Art Institute of Chicago",
        "lat": 41.8796,
        "lng": -87.6237,
        "elev": 180,
        "cats": [
          "art",
          "history"
        ],
        "mins": 45,
        "visitTypicalMin": 240,
        "visitQuickMin": 90,
        "entryCost": 35,
        "visitKind": "ticketed-indoor",
        "costNote": "Illinois residents $25; fast pass costs more",
        "ticketUrl": "https://www.artic.edu/tickets",
        "address": "111 S Michigan Ave, Chicago",
        "blurb": "American Gothic, Nighthawks and a wing of Impressionists — one of the great art museums, guarded by two bronze lions."
      },
      {
        "name": "Millennium Park & Cloud Gate",
        "lat": 41.8826,
        "lng": -87.6226,
        "elev": 180,
        "cats": [
          "nature",
          "architecture",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "201 E Randolph St, Chicago",
        "blurb": "The Bean, the Crown Fountain faces and Gehry's Pritzker bandshell in one downtown front garden."
      },
      {
        "name": "Chicago Riverwalk",
        "lat": 41.888,
        "lng": -87.6278,
        "elev": 178,
        "cats": [
          "views",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Chicago Riverwalk, Wacker Dr, Chicago",
        "blurb": "A 1.25-mile path along the green river between the towers — wine bars, kayak launches and bridge lifts."
      },
      {
        "name": "Chicago Cultural Center",
        "lat": 41.8836,
        "lng": -87.6248,
        "elev": 182,
        "cats": [
          "architecture",
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "78 E Washington St, Chicago",
        "blurb": "The world's largest Tiffany glass dome inside an 1897 landmark — free exhibitions, and free to walk in."
      },
      {
        "name": "Field Museum",
        "lat": 41.8662,
        "lng": -87.617,
        "elev": 180,
        "cats": [
          "history"
        ],
        "mins": 45,
        "visitTypicalMin": 240,
        "visitQuickMin": 90,
        "entryCost": 30,
        "visitKind": "ticketed-indoor",
        "costNote": "Basic admission; discovery pass with extras costs more",
        "ticketUrl": "https://www.fieldmuseum.org/tickets",
        "address": "1400 S DuSable Lake Shore Dr, Chicago",
        "blurb": "SUE the T. rex, Máximo the titanosaur and halls of natural history on the Museum Campus."
      },
      {
        "name": "Shedd Aquarium",
        "lat": 41.8676,
        "lng": -87.614,
        "elev": 180,
        "cats": [
          "nature"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 90,
        "entryCost": 40,
        "visitKind": "ticketed-indoor",
        "costNote": "Price varies by residency and date — non-resident adult shown",
        "ticketUrl": "https://www.sheddaquarium.org/plan-a-visit/buy-tickets",
        "address": "1200 S DuSable Lake Shore Dr, Chicago",
        "blurb": "Belugas, penguins and a Caribbean reef in a Beaux-Arts hall on the lake — book a timed slot ahead."
      },
      {
        "name": "Adler Planetarium",
        "lat": 41.8663,
        "lng": -87.6066,
        "elev": 180,
        "cats": [
          "views",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "The skyline view from the point outside is free",
        "ticketUrl": "https://www.adlerplanetarium.org/tickets/",
        "address": "1300 S DuSable Lake Shore Dr, Chicago",
        "blurb": "America's first planetarium at the end of the point — and the classic postcard skyline view back across the water."
      },
      {
        "name": "Navy Pier",
        "lat": 41.8917,
        "lng": -87.6063,
        "elev": 180,
        "cats": [
          "views",
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "Free to enter; the Centennial Wheel ride is extra (~$19)",
        "address": "600 E Grand Ave, Chicago",
        "blurb": "A half-mile pier into Lake Michigan — the big wheel, boat docks and fireworks in summer."
      },
      {
        "name": "Buckingham Fountain",
        "lat": 41.8758,
        "lng": -87.6189,
        "elev": 180,
        "cats": [
          "views"
        ],
        "mins": 15,
        "visitTypicalMin": 25,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "301 S Columbus Dr, Grant Park, Chicago",
        "blurb": "A wedding-cake rococo fountain the size of a city block, jetting lake water 150 feet up in season."
      },
      {
        "name": "Maggie Daley Park",
        "lat": 41.8827,
        "lng": -87.6189,
        "elev": 182,
        "cats": [
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "337 E Randolph St, Chicago",
        "blurb": "Play towers, a climbing wall and the winding skating ribbon, tucked between Millennium Park and the lake."
      },
      {
        "name": "Chicago Theatre & State Street",
        "lat": 41.8854,
        "lng": -87.6276,
        "elev": 180,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 15,
        "visitTypicalMin": 20,
        "visitQuickMin": 10,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "175 N State St, Chicago",
        "blurb": "The famous vertical CHICAGO sign from 1921, on the old theatre-and-shopping spine of the Loop."
      },
      {
        "name": "Skydeck Chicago — Willis Tower",
        "lat": 41.8789,
        "lng": -87.6359,
        "elev": 180,
        "cats": [
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 32,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://theskydeck.com/tickets/",
        "address": "233 S Wacker Dr, Chicago",
        "blurb": "103 floors up, with glass boxes — The Ledge — that hang 4 feet out from the tower over Wacker Drive."
      },
      {
        "name": "Pizzeria Uno — the original deep dish",
        "lat": 41.8903,
        "lng": -87.6307,
        "elev": 180,
        "cats": [
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 0,
        "visitKind": "food",
        "address": "29 E Ohio St, Chicago",
        "blurb": "Where deep-dish pizza was invented in 1943. Order ahead — a deep dish takes 45 minutes to bake."
      },
      {
        "name": "Tribune Tower & the Magnificent Mile",
        "lat": 41.8905,
        "lng": -87.6238,
        "elev": 180,
        "cats": [
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "435 N Michigan Ave, Chicago",
        "blurb": "A neo-Gothic tower studded with stones from the Taj Mahal and the Great Wall, at the head of Michigan Avenue."
      },
      {
        "name": "Harold Washington Library",
        "lat": 41.8763,
        "lng": -87.6282,
        "elev": 180,
        "cats": [
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "400 S State St, Chicago",
        "blurb": "A postmodern giant of a library — ride up to the free Winter Garden under the glass dome on the 9th floor."
      },
      {
        "name": "The Loop Elevated Circuit",
        "lat": 41.8837,
        "lng": -87.6262,
        "elev": 180,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 45,
        "visitQuickMin": 30,
        "entryCost": 2.5,
        "visitKind": "scenic-ride",
        "costNote": "One CTA fare rides the full elevated circuit",
        "address": "Washington St & Wabash Ave, Chicago",
        "blurb": "A full circuit of the elevated Loop — the downtown skyline at eye level, rattling over the streets it was built above."
      }
    ]
  },
  "boston": {
    "name": "Boston",
    "country": "United States",
    "starts": [
      {
        "label": "Boston Common — Park Street",
        "address": "Boston Common, Tremont St, Boston",
        "lat": 42.3564,
        "lng": -71.0623,
        "elev": 15
      },
      {
        "label": "Faneuil Hall",
        "address": "1 Faneuil Hall Sq, Boston",
        "lat": 42.3601,
        "lng": -71.0565,
        "elev": 5
      },
      {
        "label": "Boston Public Garden",
        "address": "Public Garden, Arlington St, Boston",
        "lat": 42.3542,
        "lng": -71.0703,
        "elev": 8
      },
      {
        "label": "South Station",
        "address": "700 Atlantic Ave, Boston",
        "lat": 42.3522,
        "lng": -71.0552,
        "elev": 5
      },
      {
        "label": "Copley Square",
        "address": "Copley Square, Boylston St, Boston",
        "lat": 42.35,
        "lng": -71.0756,
        "elev": 10
      },
      {
        "label": "North End — Hanover Street",
        "address": "Hanover St, North End, Boston",
        "lat": 42.3647,
        "lng": -71.0539,
        "elev": 8
      },
      {
        "label": "Long Wharf — Boston Harbor",
        "address": "Long Wharf, Boston",
        "lat": 42.3604,
        "lng": -71.0506,
        "elev": 3
      },
      {
        "label": "Beacon Hill — Charles Street",
        "address": "Charles St, Beacon Hill, Boston",
        "lat": 42.3589,
        "lng": -71.0707,
        "elev": 15
      }
    ],
    "pois": [
      {
        "name": "Museum of Fine Arts",
        "lat": 42.3394,
        "lng": -71.0939,
        "elev": 8,
        "cats": [
          "art"
        ],
        "mins": 45,
        "visitTypicalMin": 240,
        "visitQuickMin": 90,
        "entryCost": 27,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.mfa.org/tickets",
        "address": "465 Huntington Ave, Boston",
        "blurb": "Monet, van Gogh, Sargent and an Egyptian wing — Boston's encyclopaedic museum on the Fenway."
      },
      {
        "name": "Boston Public Library — McKim Building",
        "lat": 42.3494,
        "lng": -71.0783,
        "elev": 10,
        "cats": [
          "architecture",
          "art",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "700 Boylston St, Boston",
        "blurb": "A 'palace for the people' — Sargent's murals, a marble staircase and the hushed, green-lamped Bates Hall."
      },
      {
        "name": "Faneuil Hall & Quincy Market",
        "lat": 42.3601,
        "lng": -71.0565,
        "elev": 5,
        "cats": [
          "history",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "1 Faneuil Hall Sq, Boston",
        "blurb": "The 'Cradle of Liberty' upstairs, a chowder-and-lobster-roll food hall in the market halls below and beside it."
      },
      {
        "name": "Old State House",
        "lat": 42.3588,
        "lng": -71.0578,
        "elev": 8,
        "cats": [
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 15,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.revolutionaryspaces.org/tickets",
        "address": "206 Washington St, Boston",
        "blurb": "Boston's oldest public building (1713) — the Boston Massacre happened at its doorstep; the lion and unicorn still watch over it."
      },
      {
        "name": "Paul Revere House",
        "lat": 42.3637,
        "lng": -71.0537,
        "elev": 6,
        "cats": [
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 6,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.paulreverehouse.org/visit/",
        "address": "19 North Square, Boston",
        "blurb": "Downtown Boston's oldest house (c.1680), home of the midnight rider — small rooms, low beams, real atmosphere."
      },
      {
        "name": "North End — Hanover Street",
        "lat": 42.3647,
        "lng": -71.0539,
        "elev": 8,
        "cats": [
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Hanover St, North End, Boston",
        "blurb": "Boston's Little Italy — cannoli from the rival bakeries, espresso bars, and Old North Church at the end of the street."
      },
      {
        "name": "Boston Common & Public Garden",
        "lat": 42.3542,
        "lng": -71.0703,
        "elev": 8,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "Swan Boats ~$5 in season if you ride",
        "address": "Boston Common, Tremont St, Boston",
        "blurb": "America's oldest public park flows into the Victorian Public Garden — swan boats, weeping willows, Make Way for Ducklings."
      },
      {
        "name": "Beacon Hill & Acorn Street",
        "lat": 42.3584,
        "lng": -71.0708,
        "elev": 20,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Acorn St, Beacon Hill, Boston",
        "blurb": "Gas lamps, brick townhouses and cobbled Acorn Street — the most photographed lane in the city."
      },
      {
        "name": "Newbury Street",
        "lat": 42.3509,
        "lng": -71.0793,
        "elev": 8,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Newbury St, Back Bay, Boston",
        "blurb": "Eight blocks of brownstone boutiques and café terraces running from the Public Garden towards Mass Ave."
      },
      {
        "name": "Trinity Church",
        "lat": 42.3501,
        "lng": -71.0753,
        "elev": 10,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 10,
        "visitKind": "ticketed-indoor",
        "costNote": "Self-guided tour admission; free for worship",
        "ticketUrl": "https://trinitychurchboston.org/visit",
        "address": "206 Clarendon St, Boston",
        "blurb": "H.H. Richardson's Romanesque masterpiece on Copley Square — murals and stained glass inside, a landmark silhouette outside."
      },
      {
        "name": "Boston Harborwalk & Long Wharf",
        "lat": 42.3604,
        "lng": -71.0506,
        "elev": 3,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Long Wharf, Boston",
        "blurb": "Harbour air, ferry docks and the skyline behind you — the start of the 43-mile Harborwalk."
      },
      {
        "name": "New England Aquarium",
        "lat": 42.3591,
        "lng": -71.0493,
        "elev": 3,
        "cats": [
          "nature"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 75,
        "entryCost": 34,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://tickets.neaq.org/",
        "address": "1 Central Wharf, Boston",
        "blurb": "A four-storey ocean tank with a coral reef, penguins at the base and Myrtle the turtle somewhere in the green."
      },
      {
        "name": "USS Constitution — Charlestown",
        "lat": 42.3723,
        "lng": -71.0566,
        "elev": 3,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Ship entry free with photo ID; the museum runs on donations",
        "address": "Charlestown Navy Yard, Boston",
        "blurb": "'Old Ironsides' (1797), the world's oldest commissioned warship still afloat — walk her decks in the Navy Yard."
      },
      {
        "name": "Institute of Contemporary Art",
        "lat": 42.3525,
        "lng": -71.0434,
        "elev": 3,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 20,
        "visitKind": "ticketed-indoor",
        "costNote": "Free on Thursday evenings",
        "ticketUrl": "https://www.icaboston.org/tickets",
        "address": "25 Harbor Shore Dr, Boston",
        "blurb": "A cantilevered glass box on the Seaport waterfront — contemporary shows above, harbour steps below."
      },
      {
        "name": "Charles River Esplanade & Hatch Shell",
        "lat": 42.3573,
        "lng": -71.073,
        "elev": 5,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Hatch Shell, Charles River Esplanade, Boston",
        "blurb": "Lagoons, sailing docks and the Boston Pops' shell along the Charles — the city's front porch at sunset."
      }
    ]
  },
  "seattle": {
    "name": "Seattle",
    "country": "United States",
    "starts": [
      {
        "label": "Pike Place Market",
        "address": "85 Pike St, Seattle",
        "lat": 47.6097,
        "lng": -122.3422,
        "elev": 20
      },
      {
        "label": "Seattle Center — Space Needle",
        "address": "400 Broad St, Seattle",
        "lat": 47.6205,
        "lng": -122.3493,
        "elev": 25
      },
      {
        "label": "King Street Station",
        "address": "303 S Jackson St, Seattle",
        "lat": 47.5984,
        "lng": -122.3299,
        "elev": 15
      },
      {
        "label": "Westlake Center",
        "address": "400 Pine St, Seattle",
        "lat": 47.6122,
        "lng": -122.3376,
        "elev": 25
      },
      {
        "label": "Waterfront — Pier 57",
        "address": "1301 Alaskan Way, Pier 57, Seattle",
        "lat": 47.6062,
        "lng": -122.3426,
        "elev": 3
      },
      {
        "label": "South Lake Union",
        "address": "Westlake Ave N & Mercer St, Seattle",
        "lat": 47.6266,
        "lng": -122.3369,
        "elev": 10
      },
      {
        "label": "Capitol Hill — Cal Anderson Park",
        "address": "1635 11th Ave, Seattle",
        "lat": 47.6173,
        "lng": -122.3195,
        "elev": 100
      },
      {
        "label": "Olympic Sculpture Park",
        "address": "2901 Western Ave, Seattle",
        "lat": 47.6166,
        "lng": -122.3553,
        "elev": 10
      }
    ],
    "pois": [
      {
        "name": "Space Needle",
        "lat": 47.6205,
        "lng": -122.3493,
        "elev": 25,
        "cats": [
          "views"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 35,
        "visitKind": "ticketed-indoor",
        "costNote": "Price varies by day and time — book a slot ahead",
        "ticketUrl": "https://www.spaceneedle.com/buy-tickets",
        "address": "400 Broad St, Seattle",
        "blurb": "The 1962 World's Fair needle — a glass floor, the Sound on one side and Mount Rainier on a clear day."
      },
      {
        "name": "Chihuly Garden and Glass",
        "lat": 47.6206,
        "lng": -122.3505,
        "elev": 25,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 32,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.chihulygardenandglass.com/buy-tickets",
        "address": "305 Harrison St, Seattle",
        "blurb": "Dale Chihuly's blown-glass worlds under a 100-foot glasshouse, right at the Needle's feet."
      },
      {
        "name": "MoPOP — Museum of Pop Culture",
        "lat": 47.6217,
        "lng": -122.348,
        "elev": 25,
        "cats": [
          "art",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 31,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.mopop.org/tickets",
        "address": "325 5th Ave N, Seattle",
        "blurb": "Gehry's crumpled-metal landmark — Nirvana, Hendrix, sci-fi and horror under one roof; the monorail runs through it."
      },
      {
        "name": "Pike Place Market",
        "lat": 47.6097,
        "lng": -122.3422,
        "elev": 20,
        "cats": [
          "food",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "food",
        "address": "85 Pike St, Seattle",
        "blurb": "Flying fish, flower stalls and the first Starbucks — a working market since 1907, best before noon."
      },
      {
        "name": "Seattle Art Museum",
        "lat": 47.6073,
        "lng": -122.3381,
        "elev": 25,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 26,
        "visitKind": "ticketed-indoor",
        "costNote": "Suggested admission; first Thursdays free",
        "ticketUrl": "https://www.seattleartmuseum.org/tickets",
        "address": "1300 1st Ave, Seattle",
        "blurb": "Downtown's art museum — a hammering man outside, global collections and strong Pacific Northwest shows inside."
      },
      {
        "name": "Seattle Aquarium",
        "lat": 47.6074,
        "lng": -122.343,
        "elev": 3,
        "cats": [
          "nature"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 32,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.seattleaquarium.org/tickets",
        "address": "1483 Alaskan Way, Pier 59, Seattle",
        "blurb": "Sea otters, a giant Pacific octopus and a window into Elliott Bay on Pier 59 — the new Ocean Pavilion adds sharks and rays."
      },
      {
        "name": "Waterfront & the Great Wheel",
        "lat": 47.6062,
        "lng": -122.3426,
        "elev": 3,
        "cats": [
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "The Great Wheel ride is ~$17 if you take it",
        "address": "1301 Alaskan Way, Pier 57, Seattle",
        "blurb": "The rebuilt central waterfront — promenade, piers and the 175-foot wheel over Elliott Bay."
      },
      {
        "name": "Olympic Sculpture Park",
        "lat": 47.6166,
        "lng": -122.3553,
        "elev": 10,
        "cats": [
          "nature",
          "art",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "2901 Western Ave, Seattle",
        "blurb": "A zig-zag of lawns and monumental sculpture running down to the bay — free, and the sunset spot downtown."
      },
      {
        "name": "Seattle Central Library",
        "lat": 47.6067,
        "lng": -122.3325,
        "elev": 30,
        "cats": [
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "1000 4th Ave, Seattle",
        "blurb": "Rem Koolhaas's glass-and-steel stack of floating platforms — ride the chartreuse escalators to the 10th-floor reading room view."
      },
      {
        "name": "Smith Tower",
        "lat": 47.602,
        "lng": -122.3316,
        "elev": 18,
        "cats": [
          "views",
          "history",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 22,
        "visitKind": "ticketed-indoor",
        "address": "506 2nd Ave, Seattle",
        "blurb": "The city's first skyscraper (1914) — a speakeasy-style bar and wraparound deck on the 35th floor, in Pioneer Square."
      },
      {
        "name": "Pioneer Square & the Underground Tour",
        "lat": 47.6024,
        "lng": -122.3334,
        "elev": 15,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 75,
        "visitQuickMin": 60,
        "entryCost": 22,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.undergroundtour.com/",
        "address": "614 1st Ave, Pioneer Square, Seattle",
        "blurb": "Seattle's oldest neighbourhood, with a whole 1890s street level buried beneath it — the tour walks you through the underneath."
      },
      {
        "name": "Volunteer Park & the Water Tower",
        "lat": 47.6307,
        "lng": -122.315,
        "elev": 135,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1247 15th Ave E, Seattle",
        "blurb": "Olmsted lawns, a 1912 conservatory and a brick water tower you can climb for a free 360° over Capitol Hill."
      },
      {
        "name": "MOHAI — Museum of History & Industry",
        "lat": 47.6276,
        "lng": -122.3364,
        "elev": 8,
        "cats": [
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 22,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://mohai.org/tickets",
        "address": "860 Terry Ave N, Seattle",
        "blurb": "Seattle's story — gold rush, Boeing, grunge and tech — in a naval reserve building on Lake Union's shore."
      },
      {
        "name": "Kerry Park",
        "lat": 47.6295,
        "lng": -122.3599,
        "elev": 155,
        "cats": [
          "views"
        ],
        "mins": 15,
        "visitTypicalMin": 25,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "211 W Highland Dr, Seattle",
        "blurb": "The postcard: Needle in front, skyline behind, Rainier over it all on the clearest days. Small park, huge view."
      },
      {
        "name": "Wing Luke Museum — Chinatown-ID",
        "lat": 47.5982,
        "lng": -122.3229,
        "elev": 18,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 17,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.wingluke.org/visit",
        "address": "719 S King St, Seattle",
        "blurb": "The Asian Pacific American story in a 1910 immigrant hotel — guided tours reach rooms you can't see any other way."
      },
      {
        "name": "Chinatown–International District — food streets",
        "lat": 47.5982,
        "lng": -122.3258,
        "elev": 18,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "S King St & Maynard Ave S, Seattle",
        "blurb": "Dim sum houses, bakeries, bubble tea and the Uwajimaya food hall around King Street and Hing Hay Park — Seattle's original food neighbourhood, a few blocks from Pioneer Square."
      },
      {
        "name": "Seattle Center Monorail",
        "lat": 47.6122,
        "lng": -122.3376,
        "elev": 25,
        "cats": [
          "views",
          "history"
        ],
        "mins": 15,
        "visitTypicalMin": 25,
        "visitQuickMin": 15,
        "entryCost": 7,
        "visitKind": "scenic-ride",
        "costNote": "Separate fare — not covered by ORCA day passes",
        "address": "Westlake Center, Pine St & 4th Ave, Seattle",
        "blurb": "The 1962 World's Fair monorail — two minutes skimming through the MoPOP building to the Space Needle, and back."
      }
    ]
  },
  "dc": {
    "name": "Washington D.C.",
    "country": "United States",
    "starts": [
      {
        "label": "Union Station",
        "address": "50 Massachusetts Ave NE, Washington, DC",
        "lat": 38.8973,
        "lng": -77.0063,
        "elev": 15
      },
      {
        "label": "Washington Monument — National Mall",
        "address": "2 15th St NW, Washington, DC",
        "lat": 38.8895,
        "lng": -77.0353,
        "elev": 20
      },
      {
        "label": "Lincoln Memorial",
        "address": "2 Lincoln Memorial Cir NW, Washington, DC",
        "lat": 38.8893,
        "lng": -77.0502,
        "elev": 12
      },
      {
        "label": "Smithsonian — National Mall",
        "address": "National Mall, Madison Dr NW, Washington, DC",
        "lat": 38.8888,
        "lng": -77.0283,
        "elev": 18
      },
      {
        "label": "Gallery Place — Chinatown",
        "address": "7th St NW & F St NW, Washington, DC",
        "lat": 38.8983,
        "lng": -77.0219,
        "elev": 25
      },
      {
        "label": "US Capitol — West Front",
        "address": "East Capitol St NE, Washington, DC",
        "lat": 38.8899,
        "lng": -77.0091,
        "elev": 25
      },
      {
        "label": "Georgetown — Wisconsin & M",
        "address": "Wisconsin Ave NW & M St NW, Georgetown, Washington, DC",
        "lat": 38.9049,
        "lng": -77.0625,
        "elev": 25
      },
      {
        "label": "Dupont Circle",
        "address": "Dupont Circle, Washington, DC",
        "lat": 38.9097,
        "lng": -77.0434,
        "elev": 30
      }
    ],
    "pois": [
      {
        "name": "National Gallery of Art",
        "lat": 38.8913,
        "lng": -77.02,
        "elev": 18,
        "cats": [
          "art"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 75,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "6th St & Constitution Ave NW, Washington, DC",
        "blurb": "The only da Vinci painting in the Americas, plus Vermeers and a Calder-filled East Building — all free, like everything Smithsonian-side."
      },
      {
        "name": "National Museum of American History",
        "lat": 38.8913,
        "lng": -77.03,
        "elev": 18,
        "cats": [
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 75,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "1300 Constitution Ave NW, Washington, DC",
        "blurb": "The original Star-Spangled Banner, Julia Child's kitchen and the First Ladies' gowns."
      },
      {
        "name": "National Museum of Natural History",
        "lat": 38.8913,
        "lng": -77.0258,
        "elev": 18,
        "cats": [
          "history",
          "nature"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 75,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "10th St & Constitution Ave NW, Washington, DC",
        "blurb": "The Hope Diamond, a 45-foot whale model and elephants in the rotunda — the Mall's busiest museum."
      },
      {
        "name": "National Air and Space Museum",
        "lat": 38.8882,
        "lng": -77.0199,
        "elev": 15,
        "cats": [
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 75,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Free — timed-entry passes required",
        "address": "600 Independence Ave SW, Washington, DC",
        "blurb": "The Wright Flyer, Apollo 11's Columbia and a moon rock you can touch. Reserve the free passes ahead."
      },
      {
        "name": "Lincoln Memorial & Reflecting Pool",
        "lat": 38.8893,
        "lng": -77.0502,
        "elev": 12,
        "cats": [
          "history",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "2 Lincoln Memorial Cir NW, Washington, DC",
        "blurb": "Nineteen feet of marble Lincoln at the Mall's west end — stand on the steps where King spoke and look back down the pool."
      },
      {
        "name": "Vietnam & Korean War Memorials",
        "lat": 38.8913,
        "lng": -77.0477,
        "elev": 10,
        "cats": [
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "5 Henry Bacon Dr NW, Washington, DC",
        "blurb": "The black granite Wall with 58,000 names, and the Korean War's ghostly steel patrol in the trees beside it."
      },
      {
        "name": "Washington Monument",
        "lat": 38.8895,
        "lng": -77.0353,
        "elev": 20,
        "cats": [
          "views",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 45,
        "entryCost": 1,
        "visitKind": "ticketed-indoor",
        "costNote": "$1 reservation fee — tickets are released online ahead and go fast",
        "ticketUrl": "https://www.recreation.gov/ticket/facility/234635",
        "address": "2 15th St NW, Washington, DC",
        "blurb": "555 feet of marble obelisk — the elevator ride up gives the city's defining view, Mall in both directions."
      },
      {
        "name": "Tidal Basin & Jefferson Memorial",
        "lat": 38.8814,
        "lng": -77.0365,
        "elev": 5,
        "cats": [
          "nature",
          "views",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "701 E Basin Dr SW, Washington, DC",
        "blurb": "A domed memorial across a cherry-tree-ringed basin — peak blossom is late March, but the loop is lovely year-round."
      },
      {
        "name": "US Capitol & Library of Congress",
        "lat": 38.8899,
        "lng": -77.0091,
        "elev": 25,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Capitol tours are free — book ahead; the Library's reading room view is the hidden gem",
        "address": "East Capitol St NE, Washington, DC",
        "blurb": "The dome at the Mall's east end, and next door the Library of Congress — arguably the most beautiful interior in America."
      },
      {
        "name": "US Botanic Garden",
        "lat": 38.8884,
        "lng": -77.0129,
        "elev": 12,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "100 Maryland Ave SW, Washington, DC",
        "blurb": "A living plant museum at the Capitol's feet — jungle room, orchids, and a quiet garden court to reset in."
      },
      {
        "name": "Hirshhorn Museum & Sculpture Garden",
        "lat": 38.8882,
        "lng": -77.0229,
        "elev": 15,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "Independence Ave SW & 7th St SW, Washington, DC",
        "blurb": "A doughnut of modern art on the Mall — Rodin and Moore in the sunken garden across Jefferson Drive."
      },
      {
        "name": "Eastern Market",
        "lat": 38.8866,
        "lng": -76.9962,
        "elev": 15,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "225 7th St SE, Washington, DC",
        "blurb": "Capitol Hill's 1873 market hall — bluebuck pancakes at Market Lunch, flea-market rows outside on weekends."
      },
      {
        "name": "Georgetown & the C&O Canal",
        "lat": 38.9049,
        "lng": -77.0625,
        "elev": 25,
        "cats": [
          "food",
          "architecture",
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Wisconsin Ave NW & M St NW, Georgetown, Washington, DC",
        "blurb": "Federal townhouses, the canal towpath and cupcake queues on M Street — walk down to the waterfront park on the Potomac."
      },
      {
        "name": "National Portrait Gallery",
        "lat": 38.8978,
        "lng": -77.023,
        "elev": 22,
        "cats": [
          "art",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "800 F St NW, Washington, DC",
        "blurb": "Every president's portrait, plus the great glass-canopied Kogod Courtyard — downtown's calmest indoor pause."
      },
      {
        "name": "Renwick Gallery",
        "lat": 38.8989,
        "lng": -77.0424,
        "elev": 25,
        "cats": [
          "art",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "1661 Pennsylvania Ave NW, Washington, DC",
        "blurb": "Craft and contemporary art in an 1859 landmark across from the White House — big, joyful installations upstairs."
      }
    ]
  },
  "miami": {
    "name": "Miami",
    "country": "United States",
    "starts": [
      {
        "label": "South Pointe Park",
        "address": "1 Washington Ave, Miami Beach",
        "lat": 25.7654,
        "lng": -80.134,
        "elev": 2
      },
      {
        "label": "Ocean Drive — 10th Street",
        "address": "Ocean Dr & 10th St, Miami Beach",
        "lat": 25.7817,
        "lng": -80.1303,
        "elev": 2
      },
      {
        "label": "Lincoln Road Mall",
        "address": "Lincoln Rd & Washington Ave, Miami Beach",
        "lat": 25.7903,
        "lng": -80.14,
        "elev": 2
      },
      {
        "label": "Miami Beach Convention Center",
        "address": "1901 Convention Center Dr, Miami Beach",
        "lat": 25.7948,
        "lng": -80.1334,
        "elev": 2
      },
      {
        "label": "Española Way",
        "address": "Española Way & Washington Ave, Miami Beach",
        "lat": 25.7869,
        "lng": -80.1337,
        "elev": 2
      },
      {
        "label": "Collins Avenue — 41st Street",
        "address": "Collins Ave & 41st St, Miami Beach",
        "lat": 25.8147,
        "lng": -80.1224,
        "elev": 2
      },
      {
        "label": "Boardwalk — 24th Street",
        "address": "Miami Beach Boardwalk at 24th St, Miami Beach",
        "lat": 25.798,
        "lng": -80.1255,
        "elev": 2
      },
      {
        "label": "Washington Avenue — 5th Street",
        "address": "Washington Ave & 5th St, Miami Beach",
        "lat": 25.7748,
        "lng": -80.1345,
        "elev": 2
      }
    ],
    "pois": [
      {
        "name": "South Pointe Park",
        "lat": 25.7654,
        "lng": -80.134,
        "elev": 2,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1 Washington Ave, Miami Beach",
        "blurb": "Lawns and a pier at the island's tip — cruise ships slide past the cut, and the downtown skyline fills the bay side."
      },
      {
        "name": "Ocean Drive & the Art Deco District",
        "lat": 25.7817,
        "lng": -80.1303,
        "elev": 2,
        "cats": [
          "architecture",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Ocean Dr & 10th St, Miami Beach",
        "blurb": "800 pastel deco buildings from the 1930s, neon at dusk, and the Versace mansion behind its fence at 1116."
      },
      {
        "name": "Lummus Park",
        "lat": 25.7825,
        "lng": -80.13,
        "elev": 2,
        "cats": [
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1130 Ocean Dr, Miami Beach",
        "blurb": "The palm-shaded lawn between Ocean Drive and the sand — volleyball, workout bars and the beach right there."
      },
      {
        "name": "Lincoln Road Mall",
        "lat": 25.7903,
        "lng": -80.14,
        "elev": 2,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Lincoln Rd & Washington Ave, Miami Beach",
        "blurb": "A pedestrian mall of MiMo follies, café terraces and bookshops — Miami Beach's living room since the 1960s."
      },
      {
        "name": "The Bass",
        "lat": 25.7974,
        "lng": -80.1295,
        "elev": 2,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 15,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://thebass.org/tickets",
        "address": "2100 Collins Ave, Miami Beach",
        "blurb": "Contemporary art in a 1930s deco library building, fronted by Collins Park's lawn and rotunda."
      },
      {
        "name": "Miami Beach Botanical Garden",
        "lat": 25.7959,
        "lng": -80.1357,
        "elev": 2,
        "cats": [
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "2000 Convention Center Dr, Miami Beach",
        "blurb": "A free, shady 2.6-acre garden — Japanese garden, koi pond and palms, tucked behind the Convention Center."
      },
      {
        "name": "Holocaust Memorial",
        "lat": 25.7958,
        "lng": -80.1362,
        "elev": 2,
        "cats": [
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1933-1945 Meridian Ave, Miami Beach",
        "blurb": "A vast bronze arm reaches from a reflecting pool — one of the most moving memorials in the country, and quietly set apart."
      },
      {
        "name": "Española Way",
        "lat": 25.7869,
        "lng": -80.1337,
        "elev": 2,
        "cats": [
          "food",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Española Way & Washington Ave, Miami Beach",
        "blurb": "A pink, Mediterranean-revival village street from 1925 — string lights, tapas and gelato, closed to cars."
      },
      {
        "name": "The Wolfsonian–FIU",
        "lat": 25.784,
        "lng": -80.1323,
        "elev": 2,
        "cats": [
          "art",
          "history",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 12,
        "visitKind": "ticketed-indoor",
        "costNote": "Free on Friday evenings",
        "ticketUrl": "https://wolfsonian.org/visit/",
        "address": "1001 Washington Ave, Miami Beach",
        "blurb": "Design and propaganda from 1850–1950 — posters, furniture and machines in a 1927 storage warehouse on Washington Ave."
      },
      {
        "name": "New World Center & Soundscape Park",
        "lat": 25.7914,
        "lng": -80.1334,
        "elev": 2,
        "cats": [
          "architecture",
          "art"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "WALLCAST concerts in the park are free",
        "address": "500 17th St, Miami Beach",
        "blurb": "Gehry's concert hall for the New World Symphony — on concert nights the performance is projected on the huge park wall, free."
      },
      {
        "name": "Miami Beach Boardwalk",
        "lat": 25.798,
        "lng": -80.1255,
        "elev": 2,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Miami Beach Boardwalk at 24th St, Miami Beach",
        "blurb": "The wooden-then-paved path running the oceanfront — sunrise on one side, the deco skyline on the other."
      },
      {
        "name": "Joe's Stone Crab",
        "lat": 25.7689,
        "lng": -80.1354,
        "elev": 2,
        "cats": [
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 75,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "food",
        "costNote": "Stone crab season runs roughly Oct–May; the take-away window skips the queue",
        "address": "11 Washington Ave, Miami Beach",
        "blurb": "A South Beach institution since 1913 — stone crabs with mustard sauce, key lime pie to finish."
      },
      {
        "name": "Maurice Gibb Park & the Baywalk",
        "lat": 25.7925,
        "lng": -80.145,
        "elev": 2,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "18th St & Purdy Ave, Miami Beach",
        "blurb": "A bayside park in Sunset Harbour — the downtown skyline across the water and the city's best sunset seat."
      },
      {
        "name": "Sunset Harbour",
        "lat": 25.7939,
        "lng": -80.1443,
        "elev": 2,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Purdy Ave & 18th St, Sunset Harbour, Miami Beach",
        "blurb": "Where locals actually eat — bakeries, a beloved pub and marina-side cafés around Purdy Avenue."
      },
      {
        "name": "Metromover Downtown Loop",
        "lat": 25.7683,
        "lng": -80.196,
        "elev": 2,
        "cats": [
          "views",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 35,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "scenic-ride",
        "costNote": "Free — just hop on. Downtown, across the causeway from Miami Beach",
        "address": "Bayfront Park / Government Center stations, Downtown Miami",
        "blurb": "The free elevated loop around downtown — driverless cars circling above the streets with the bay and skyline in view."
      }
    ]
  },
  "vegas": {
    "name": "Las Vegas",
    "country": "United States",
    "starts": [
      {
        "label": "Bellagio — Central Strip",
        "address": "3600 Las Vegas Blvd S, Las Vegas",
        "lat": 36.1129,
        "lng": -115.1765,
        "elev": 640
      },
      {
        "label": "The Venetian — North Strip",
        "address": "3355 Las Vegas Blvd S, Las Vegas",
        "lat": 36.1212,
        "lng": -115.1697,
        "elev": 645
      },
      {
        "label": "Fremont Street — Downtown",
        "address": "Fremont St & Main St, Las Vegas",
        "lat": 36.1708,
        "lng": -115.1428,
        "elev": 610
      },
      {
        "label": "Welcome Sign — South Strip",
        "address": "5100 Las Vegas Blvd S, Las Vegas",
        "lat": 36.082,
        "lng": -115.1728,
        "elev": 625
      },
      {
        "label": "Caesars Palace",
        "address": "3500 Las Vegas Blvd S, Las Vegas",
        "lat": 36.1162,
        "lng": -115.1745,
        "elev": 638
      },
      {
        "label": "MGM Grand — South Strip",
        "address": "3799 Las Vegas Blvd S, Las Vegas",
        "lat": 36.1024,
        "lng": -115.1704,
        "elev": 630
      },
      {
        "label": "Arts District — Main Street",
        "address": "Main St & Charleston Blvd, Las Vegas",
        "lat": 36.157,
        "lng": -115.153,
        "elev": 615
      },
      {
        "label": "The LINQ Promenade",
        "address": "3545 Las Vegas Blvd S, Las Vegas",
        "lat": 36.1177,
        "lng": -115.1684,
        "elev": 642
      }
    ],
    "pois": [
      {
        "name": "Bellagio Fountains & Conservatory",
        "lat": 36.1129,
        "lng": -115.1765,
        "elev": 640,
        "cats": [
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "The Conservatory inside is free too — shows change with the seasons",
        "address": "3600 Las Vegas Blvd S, Las Vegas",
        "blurb": "Choreographed water over an 8-acre lake every half hour, and a free floral conservatory just inside the doors."
      },
      {
        "name": "Bellagio Gallery of Fine Art",
        "lat": 36.1126,
        "lng": -115.1767,
        "elev": 640,
        "cats": [
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 18,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://bellagio.mgmresorts.com/en/entertainment/gallery-of-fine-art.html",
        "address": "3600 Las Vegas Blvd S, Las Vegas",
        "blurb": "A small, serious gallery inside the resort — rotating exhibitions from major museums, mercifully calm for the Strip."
      },
      {
        "name": "High Roller — The LINQ",
        "lat": 36.1177,
        "lng": -115.1684,
        "elev": 642,
        "cats": [
          "views"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 45,
        "entryCost": 29,
        "visitKind": "ticketed-indoor",
        "costNote": "Daytime tickets are cheaper (~$24)",
        "ticketUrl": "https://www.caesars.com/linq/high-roller",
        "address": "3545 Las Vegas Blvd S, Las Vegas",
        "blurb": "At 550 feet the tallest observation wheel in North America — one slow 30-minute turn over the whole valley."
      },
      {
        "name": "Fremont Street Experience",
        "lat": 36.1708,
        "lng": -115.1428,
        "elev": 610,
        "cats": [
          "history",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Fremont St & Main St, Las Vegas",
        "blurb": "Old Vegas under a 1,500-foot LED canopy — the original neon casinos, free light shows on the hour after dark."
      },
      {
        "name": "The Mob Museum",
        "lat": 36.1728,
        "lng": -115.1412,
        "elev": 612,
        "cats": [
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 75,
        "entryCost": 30,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://themobmuseum.org/tickets/",
        "address": "300 Stewart Ave, Las Vegas",
        "blurb": "Organised crime and law enforcement in the old federal courthouse — the actual St. Valentine's Day Massacre wall."
      },
      {
        "name": "The Neon Museum",
        "lat": 36.1769,
        "lng": -115.1355,
        "elev": 612,
        "cats": [
          "history",
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 60,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "Evening visits cost more and sell out — book ahead",
        "ticketUrl": "https://neonmuseum.org/visit/",
        "address": "770 Las Vegas Blvd N, Las Vegas",
        "blurb": "The Neon Boneyard — rescued signs from the Stardust, the Moulin Rouge and a dozen lost casinos, best at dusk."
      },
      {
        "name": "Fremont East & Container Park",
        "lat": 36.1682,
        "lng": -115.1385,
        "elev": 610,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "707 Fremont St, Las Vegas",
        "blurb": "Downtown's bar-and-taco blocks, ending at a shopping park built from shipping containers with a fire-breathing mantis outside."
      },
      {
        "name": "Arts District — Main Street",
        "lat": 36.157,
        "lng": -115.153,
        "elev": 615,
        "cats": [
          "art",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Main St & Charleston Blvd, Las Vegas",
        "blurb": "18 blocks of galleries, vintage shops and breweries — First Friday turns the whole district into a street fair."
      },
      {
        "name": "The Venetian — Grand Canal",
        "lat": 36.1212,
        "lng": -115.1697,
        "elev": 645,
        "cats": [
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Gondola rides are extra",
        "address": "3355 Las Vegas Blvd S, Las Vegas",
        "blurb": "A half-scale Venice indoors — canals, gondoliers and a painted sky that never changes, plus St. Mark's Square outside."
      },
      {
        "name": "Caesars Palace & Forum Shops",
        "lat": 36.1162,
        "lng": -115.1745,
        "elev": 638,
        "cats": [
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "3500 Las Vegas Blvd S, Las Vegas",
        "blurb": "1966 Rome-by-way-of-Vegas — fountains, statues and the spiral-escalator Forum Shops under a sky that cycles day to night."
      },
      {
        "name": "Eiffel Tower Viewing Deck — Paris Las Vegas",
        "lat": 36.1125,
        "lng": -115.1722,
        "elev": 640,
        "cats": [
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 26,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.caesars.com/paris-las-vegas/things-to-do/attractions/eiffel-tower-viewing-deck",
        "address": "3655 Las Vegas Blvd S, Las Vegas",
        "blurb": "A half-scale Eiffel Tower with a deck 46 storeys up — the best seat for the Bellagio fountains across the street."
      },
      {
        "name": "Welcome to Fabulous Las Vegas Sign",
        "lat": 36.082,
        "lng": -115.1728,
        "elev": 625,
        "cats": [
          "views",
          "history"
        ],
        "mins": 15,
        "visitTypicalMin": 20,
        "visitQuickMin": 10,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "5100 Las Vegas Blvd S, Las Vegas",
        "blurb": "The 1959 neon landmark in the Strip's median — free parking lot, a short queue, and the definitive photo."
      },
      {
        "name": "Springs Preserve",
        "lat": 36.17,
        "lng": -115.19,
        "elev": 660,
        "cats": [
          "nature",
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 75,
        "entryCost": 19,
        "visitKind": "ticketed-indoor",
        "costNote": "Includes the Nevada State Museum on site",
        "ticketUrl": "https://www.springspreserve.org/",
        "address": "333 S Valley View Blvd, Las Vegas",
        "blurb": "180 acres of desert gardens and trails at the springs where the city began — the Vegas that existed before the neon."
      },
      {
        "name": "Pinball Hall of Fame",
        "lat": 36.0867,
        "lng": -115.183,
        "elev": 630,
        "cats": [
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "costNote": "Free entry — the machines take quarters, 25¢ to $1 a game",
        "address": "4925 Dean Martin Dr, Las Vegas",
        "blurb": "A warehouse of 700 working pinball and arcade machines from the 1950s on — bring quarters, everything is playable."
      }
    ]
  },
  "neworleans": {
    "name": "New Orleans",
    "country": "United States",
    "starts": [
      {
        "label": "Jackson Square",
        "address": "701 Decatur St, New Orleans",
        "lat": 29.9574,
        "lng": -90.0629,
        "elev": 2
      },
      {
        "label": "French Quarter — Bourbon Street",
        "address": "Bourbon St & St Peter St, New Orleans",
        "lat": 29.9592,
        "lng": -90.0653,
        "elev": 2
      },
      {
        "label": "French Market",
        "address": "1008 N Peters St, New Orleans",
        "lat": 29.9599,
        "lng": -90.0583,
        "elev": 2
      },
      {
        "label": "Canal Street — Streetcar",
        "address": "Canal St & Bourbon St, New Orleans",
        "lat": 29.9538,
        "lng": -90.0705,
        "elev": 2
      },
      {
        "label": "Frenchmen Street",
        "address": "Frenchmen St & Chartres St, New Orleans",
        "lat": 29.9638,
        "lng": -90.0578,
        "elev": 2
      },
      {
        "label": "Garden District — St. Charles Avenue",
        "address": "St Charles Ave & Washington Ave, New Orleans",
        "lat": 29.9366,
        "lng": -90.086,
        "elev": 3
      },
      {
        "label": "Riverfront — Moon Walk",
        "address": "Moon Walk, Riverfront at St Peter St, New Orleans",
        "lat": 29.9562,
        "lng": -90.0633,
        "elev": 3
      },
      {
        "label": "Warehouse District",
        "address": "Convention Center Blvd & Julia St, New Orleans",
        "lat": 29.9447,
        "lng": -90.0638,
        "elev": 2
      }
    ],
    "pois": [
      {
        "name": "Jackson Square & St. Louis Cathedral",
        "lat": 29.9574,
        "lng": -90.0629,
        "elev": 2,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "701 Decatur St, New Orleans",
        "blurb": "The Quarter's front room — artists along the fence, the 1751 cathedral, and café terraces on every side."
      },
      {
        "name": "French Market",
        "lat": 29.9599,
        "lng": -90.0583,
        "elev": 2,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "1008 N Peters St, New Orleans",
        "blurb": "America's oldest public market, running since 1791 — pralines, hot sauce, flea stalls and a farmers market at the far end."
      },
      {
        "name": "Café du Monde",
        "lat": 29.9573,
        "lng": -90.0618,
        "elev": 2,
        "cats": [
          "food"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "food",
        "address": "800 Decatur St, New Orleans",
        "blurb": "Beignets under a snowdrift of powdered sugar and chicory café au lait — open 24 hours, cash moves fastest."
      },
      {
        "name": "National WWII Museum",
        "lat": 29.9433,
        "lng": -90.0703,
        "elev": 2,
        "cats": [
          "history"
        ],
        "mins": 45,
        "visitTypicalMin": 240,
        "visitQuickMin": 90,
        "entryCost": 33,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.nationalww2museum.org/visit/tickets",
        "address": "945 Magazine St, New Orleans",
        "blurb": "The country's top-rated museum — vast pavilions on the war, from D-Day boats to a B-17 overhead. Genuinely needs the time."
      },
      {
        "name": "Ogden Museum of Southern Art",
        "lat": 29.9437,
        "lng": -90.0709,
        "elev": 2,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 15,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://ogdenmuseum.org/visit/",
        "address": "925 Camp St, New Orleans",
        "blurb": "The largest collection of Southern art anywhere, in a glass-and-stone landmark in the Warehouse District."
      },
      {
        "name": "New Orleans Jazz Museum — Old US Mint",
        "lat": 29.9616,
        "lng": -90.0579,
        "elev": 2,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 8,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://louisianastatemuseum.org/museum/new-orleans-jazz-museum",
        "address": "400 Esplanade Ave, New Orleans",
        "blurb": "Louis Armstrong's cornet and the birth of jazz, in the 1835 mint at the Quarter's quiet end — live shows in the courtyard."
      },
      {
        "name": "St. Louis Cemetery No. 1",
        "lat": 29.9596,
        "lng": -90.0712,
        "elev": 2,
        "cats": [
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 45,
        "entryCost": 25,
        "visitKind": "ticketed-indoor",
        "costNote": "Guided tour only — the ticket is the tour",
        "ticketUrl": "https://nolacatholiccemeteries.org/cemeteries/st-louis-cemetery-no-1/",
        "address": "425 Basin St, New Orleans",
        "blurb": "The 'city of the dead' — above-ground tombs from 1789, including Marie Laveau's. Entry is by guided tour only."
      },
      {
        "name": "Garden District & Lafayette Cemetery",
        "lat": 29.9366,
        "lng": -90.086,
        "elev": 3,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1420 Washington Ave, New Orleans",
        "blurb": "Greek Revival mansions under live oaks along St. Charles — the Commander's Palace corner is the classic starting point."
      },
      {
        "name": "Magazine Street",
        "lat": 29.936,
        "lng": -90.087,
        "elev": 3,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Magazine St, Garden District, New Orleans",
        "blurb": "Six miles of indie shops, galleries and po'boy spots running from the Garden District towards Audubon Park."
      },
      {
        "name": "Frenchmen Street",
        "lat": 29.9638,
        "lng": -90.0578,
        "elev": 2,
        "cats": [
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Frenchmen St & Chartres St, New Orleans",
        "blurb": "Where locals hear live music — a string of clubs in the Marigny, plus the night art market. Best after dark."
      },
      {
        "name": "Mississippi Riverfront & Moon Walk",
        "lat": 29.9562,
        "lng": -90.0633,
        "elev": 3,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Moon Walk, Riverfront at St Peter St, New Orleans",
        "blurb": "A levee-top promenade facing the great river bend — steamboats, the Crescent City Connection bridges and constant river traffic."
      },
      {
        "name": "Audubon Aquarium",
        "lat": 29.9502,
        "lng": -90.0634,
        "elev": 2,
        "cats": [
          "nature"
        ],
        "mins": 40,
        "visitTypicalMin": 150,
        "visitQuickMin": 75,
        "entryCost": 30,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://audubonnatureinstitute.org/tickets",
        "address": "1 Canal St, New Orleans",
        "blurb": "Gulf of Mexico sharks in a walk-through tunnel, a white alligator and penguins — freshly rebuilt on the riverfront."
      },
      {
        "name": "Historic New Orleans Collection",
        "lat": 29.9565,
        "lng": -90.0654,
        "elev": 2,
        "cats": [
          "history",
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "533 Royal St, New Orleans",
        "blurb": "A free museum complex on Royal Street — the city's history told through its own archives, with a serene courtyard."
      },
      {
        "name": "Backstreet Cultural Museum",
        "lat": 29.9647,
        "lng": -90.0665,
        "elev": 2,
        "cats": [
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 10,
        "visitKind": "ticketed-indoor",
        "address": "1531 St Philip St, New Orleans",
        "blurb": "Mardi Gras Indian suits in feathered glory, second lines and Social Aid & Pleasure Clubs — Tremé's living traditions, up close."
      },
      {
        "name": "Congo Square & Louis Armstrong Park",
        "lat": 29.9623,
        "lng": -90.0694,
        "elev": 2,
        "cats": [
          "history",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "701 N Rampart St, Louis Armstrong Park, New Orleans",
        "blurb": "Where enslaved people gathered to drum and dance on Sundays — the ground American music grew from, now a green park in Tremé."
      },
      {
        "name": "St. Charles Streetcar",
        "lat": 29.9538,
        "lng": -90.0705,
        "elev": 2,
        "cats": [
          "views",
          "history"
        ],
        "mins": 45,
        "visitTypicalMin": 75,
        "visitQuickMin": 45,
        "entryCost": 3,
        "visitKind": "scenic-ride",
        "costNote": "Jazzy Pass $3/day, or $1.25 per ride",
        "address": "Canal St & St. Charles Ave, New Orleans",
        "blurb": "The oldest continuously running streetcar line in the world, rolling past Garden District mansions under the oaks."
      }
    ]
  },
  "austin": {
    "name": "Austin",
    "country": "United States",
    "starts": [
      {
        "label": "Texas Capitol",
        "address": "1100 Congress Ave, Austin",
        "lat": 30.2742,
        "lng": -97.7403,
        "elev": 155
      },
      {
        "label": "Congress Avenue Bridge",
        "address": "S Congress Ave Bridge, Austin",
        "lat": 30.2613,
        "lng": -97.745,
        "elev": 140
      },
      {
        "label": "South Congress — SoCo",
        "address": "S Congress Ave & Monroe St, Austin",
        "lat": 30.2462,
        "lng": -97.749,
        "elev": 145
      },
      {
        "label": "Zilker Park",
        "address": "2131 William Barton Dr, Austin",
        "lat": 30.2669,
        "lng": -97.7729,
        "elev": 135
      },
      {
        "label": "Downtown — 6th Street",
        "address": "E 6th St & Congress Ave, Austin",
        "lat": 30.2672,
        "lng": -97.7394,
        "elev": 150
      },
      {
        "label": "Rainey Street",
        "address": "Rainey St, Austin",
        "lat": 30.259,
        "lng": -97.7389,
        "elev": 140
      },
      {
        "label": "Lady Bird Lake — East Boardwalk",
        "address": "Boardwalk at Lady Bird Lake, E Riverside Dr, Austin",
        "lat": 30.2466,
        "lng": -97.729,
        "elev": 135
      },
      {
        "label": "University of Texas — The Drag",
        "address": "Guadalupe St & W 24th St, Austin",
        "lat": 30.2861,
        "lng": -97.7417,
        "elev": 170
      }
    ],
    "pois": [
      {
        "name": "Texas State Capitol",
        "lat": 30.2742,
        "lng": -97.7403,
        "elev": 155,
        "cats": [
          "history",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "1100 Congress Ave, Austin",
        "blurb": "Pink granite, taller than the US Capitol, and free to wander — the rotunda portraits and the grounds' live oaks are the highlights."
      },
      {
        "name": "Lady Bird Lake & the Boardwalk",
        "lat": 30.2466,
        "lng": -97.729,
        "elev": 135,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "Boardwalk at Lady Bird Lake, E Riverside Dr, Austin",
        "blurb": "A boardwalk floating along the lake's south shore — skyline views, turtles below, and the Ann and Roy Butler trail all the way round."
      },
      {
        "name": "Congress Avenue Bats",
        "lat": 30.2613,
        "lng": -97.745,
        "elev": 140,
        "cats": [
          "views",
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "The colony flies at dusk, roughly March to October",
        "address": "S Congress Ave Bridge, Austin",
        "blurb": "1.5 million Mexican free-tailed bats pour out from under the bridge at sunset — watch from the bridge or the lawn below."
      },
      {
        "name": "Zilker Park & Barton Springs",
        "lat": 30.264,
        "lng": -97.771,
        "elev": 135,
        "cats": [
          "nature"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "Barton Springs Pool entry is ~$5–9 if you swim",
        "address": "2131 William Barton Dr, Austin",
        "blurb": "351 acres of green with a spring-fed pool that stays 68°F all year — Austin's backyard, full of dogs and frisbees."
      },
      {
        "name": "Blanton Museum of Art",
        "lat": 30.281,
        "lng": -97.7374,
        "elev": 165,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 20,
        "visitKind": "ticketed-indoor",
        "costNote": "Free on Tuesdays",
        "ticketUrl": "https://blantonmuseum.org/visit/",
        "address": "200 E Martin Luther King Jr Blvd, Austin",
        "blurb": "UT's art museum — Ellsworth Kelly's stone 'Austin' outside, and strong Latin American and contemporary collections inside."
      },
      {
        "name": "Bullock Texas State History Museum",
        "lat": 30.2802,
        "lng": -97.7389,
        "elev": 162,
        "cats": [
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 13,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.thestoryoftexas.com/visit/",
        "address": "1800 Congress Ave, Austin",
        "blurb": "Three floors of Texas — a 17th-century shipwreck hull downstairs and a lone-star-sized story upstairs."
      },
      {
        "name": "South Congress Avenue — SoCo",
        "lat": 30.2462,
        "lng": -97.749,
        "elev": 145,
        "cats": [
          "food",
          "architecture"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "S Congress Ave & Monroe St, Austin",
        "blurb": "Boot shops, the 'i love you so much' wall and the classic Capitol-down-Congress view — Austin's stroll street."
      },
      {
        "name": "6th Street",
        "lat": 30.2672,
        "lng": -97.7394,
        "elev": 150,
        "cats": [
          "history",
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "E 6th St & Congress Ave, Austin",
        "blurb": "Victorian-fronted blocks of live-music bars — sleepy by day, the 'Live Music Capital' strip by night."
      },
      {
        "name": "Rainey Street",
        "lat": 30.259,
        "lng": -97.7389,
        "elev": 140,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "Rainey St, Austin",
        "blurb": "Bungalow bars and food-truck lots under string lights, a block from the lake — the local alternative to 6th."
      },
      {
        "name": "The Contemporary Austin — Jones Center",
        "lat": 30.2703,
        "lng": -97.7423,
        "elev": 150,
        "cats": [
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 10,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://thecontemporaryaustin.org/visit/",
        "address": "700 Congress Ave, Austin",
        "blurb": "A compact downtown kunsthalle on Congress Ave — one or two sharp contemporary shows at a time, plus a rooftop deck."
      },
      {
        "name": "Pease Park",
        "lat": 30.2843,
        "lng": -97.7517,
        "elev": 155,
        "cats": [
          "nature"
        ],
        "mins": 20,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1100 Kingsbury St, Austin",
        "blurb": "Austin's first public park along Shoal Creek — Kingsbury Commons' treehouse canopy walk and a giant troll by the trail."
      },
      {
        "name": "Umlauf Sculpture Garden",
        "lat": 30.2633,
        "lng": -97.7656,
        "elev": 140,
        "cats": [
          "art",
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 35,
        "entryCost": 7,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.umlaufsculpture.org/visit",
        "address": "605 Azie Morton Rd, Austin",
        "blurb": "Bronze figures in a wooded garden by Barton Creek — quiet, shaded and five minutes from Zilker's crowds."
      },
      {
        "name": "Franklin Barbecue",
        "lat": 30.2701,
        "lng": -97.7313,
        "elev": 145,
        "cats": [
          "food"
        ],
        "mins": 30,
        "visitTypicalMin": 60,
        "visitQuickMin": 40,
        "entryCost": 0,
        "visitKind": "food",
        "costNote": "The queue is part of it — brisket sells out by early afternoon",
        "address": "900 E 11th St, Austin",
        "blurb": "The most famous brisket in Texas. Arrive early, bring a folding chair, and treat the line as a social event."
      },
      {
        "name": "LBJ Presidential Library",
        "lat": 30.2858,
        "lng": -97.7293,
        "elev": 170,
        "cats": [
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 14,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.lbjlibrary.org/visit",
        "address": "2313 Red River St, Austin",
        "blurb": "LBJ's Oval Office replica, the Vietnam-era tapes and a Great Society exhibition on the UT campus."
      },
      {
        "name": "The Driskill Hotel",
        "lat": 30.2686,
        "lng": -97.7418,
        "elev": 152,
        "cats": [
          "architecture",
          "history"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "604 Brazos St, Austin",
        "blurb": "An 1886 cattle-baron hotel on 6th — marble columns, stained glass and a bar where Texas politics has been done for a century."
      }
    ]
  },
  "sandiego": {
    "name": "San Diego",
    "country": "United States",
    "starts": [
      {
        "label": "Balboa Park — Plaza de Panama",
        "address": "Plaza de Panama, Balboa Park, San Diego",
        "lat": 32.7317,
        "lng": -117.1508,
        "elev": 120
      },
      {
        "label": "Gaslamp Quarter",
        "address": "5th Ave & Market St, Gaslamp Quarter, San Diego",
        "lat": 32.7115,
        "lng": -117.1603,
        "elev": 15
      },
      {
        "label": "Seaport Village — Embarcadero",
        "address": "849 W Harbor Dr, San Diego",
        "lat": 32.7094,
        "lng": -117.1707,
        "elev": 3
      },
      {
        "label": "Santa Fe Depot",
        "address": "1050 Kettner Blvd, San Diego",
        "lat": 32.7165,
        "lng": -117.1699,
        "elev": 8
      },
      {
        "label": "Little Italy",
        "address": "W Date St, Little Italy, San Diego",
        "lat": 32.7221,
        "lng": -117.1683,
        "elev": 20
      },
      {
        "label": "USS Midway — Broadway Pier",
        "address": "910 N Harbor Dr, San Diego",
        "lat": 32.7137,
        "lng": -117.1751,
        "elev": 3
      },
      {
        "label": "Balboa Park — Zoo Entrance",
        "address": "2920 Zoo Dr, San Diego",
        "lat": 32.7356,
        "lng": -117.149,
        "elev": 115
      },
      {
        "label": "East Village — Petco Park",
        "address": "100 Park Blvd, San Diego",
        "lat": 32.7073,
        "lng": -117.1569,
        "elev": 12
      }
    ],
    "pois": [
      {
        "name": "San Diego Zoo",
        "lat": 32.7353,
        "lng": -117.149,
        "elev": 110,
        "cats": [
          "nature"
        ],
        "mins": 45,
        "visitTypicalMin": 300,
        "visitQuickMin": 120,
        "entryCost": 72,
        "visitKind": "ticketed-indoor",
        "costNote": "1-day pass; price varies by date",
        "ticketUrl": "https://zoo.sandiegozoo.org/tickets",
        "address": "2920 Zoo Dr, San Diego",
        "blurb": "The world-famous zoo in Balboa Park — pandas are back, and the canyons make it a hike as much as a visit. A highlights pass is its own plan."
      },
      {
        "name": "San Diego Museum of Art",
        "lat": 32.732,
        "lng": -117.1504,
        "elev": 118,
        "cats": [
          "art"
        ],
        "mins": 35,
        "visitTypicalMin": 150,
        "visitQuickMin": 60,
        "entryCost": 20,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.sdmart.org/",
        "address": "1450 El Prado, Balboa Park, San Diego",
        "blurb": "Spanish old masters and South Asian art behind a plateresque façade modelled on Salamanca's university."
      },
      {
        "name": "Balboa Park Gardens & the Alcazar",
        "lat": 32.7317,
        "lng": -117.1508,
        "elev": 120,
        "cats": [
          "nature",
          "architecture"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1549 El Prado, Balboa Park, San Diego",
        "blurb": "The 1915 exposition's Spanish Colonial heart — the Botanical Building, lily pond and a dozen gardens, all free to wander."
      },
      {
        "name": "Spanish Village Art Center",
        "lat": 32.7343,
        "lng": -117.1513,
        "elev": 115,
        "cats": [
          "art"
        ],
        "mins": 20,
        "visitTypicalMin": 40,
        "visitQuickMin": 20,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1770 Village Pl, Balboa Park, San Diego",
        "blurb": "A colourful courtyard village of working artists' studios in the park — glassblowers, potters and painters since 1937."
      },
      {
        "name": "USS Midway Museum",
        "lat": 32.7137,
        "lng": -117.1751,
        "elev": 3,
        "cats": [
          "history"
        ],
        "mins": 40,
        "visitTypicalMin": 180,
        "visitQuickMin": 90,
        "entryCost": 31,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.midway.org/",
        "address": "910 N Harbor Dr, San Diego",
        "blurb": "A full aircraft carrier you can climb through — flight deck, island and 29 restored aircraft, with veteran docents everywhere."
      },
      {
        "name": "Maritime Museum & Star of India",
        "lat": 32.7203,
        "lng": -117.1736,
        "elev": 3,
        "cats": [
          "history"
        ],
        "mins": 35,
        "visitTypicalMin": 120,
        "visitQuickMin": 60,
        "entryCost": 24,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://sdmaritime.org/tickets/",
        "address": "1492 N Harbor Dr, San Diego",
        "blurb": "The world's oldest active sailing ship (1863) plus a fleet of steamers and a submarine, moored along the Embarcadero."
      },
      {
        "name": "Gaslamp Quarter",
        "lat": 32.7115,
        "lng": -117.1603,
        "elev": 15,
        "cats": [
          "architecture",
          "food",
          "history"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "5th Ave & Market St, Gaslamp Quarter, San Diego",
        "blurb": "Sixteen blocks of Victorian commercial buildings under the 1888 arch — dining and nightlife now, gold-rush-era bones underneath."
      },
      {
        "name": "Seaport Village & the Embarcadero",
        "lat": 32.7094,
        "lng": -117.1707,
        "elev": 3,
        "cats": [
          "food",
          "views"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "849 W Harbor Dr, San Diego",
        "blurb": "Bayfront shops and seafood along the promenade — walk north past the 'Kissing Statue' towards the Midway."
      },
      {
        "name": "Little Italy & the Mercato",
        "lat": 32.7221,
        "lng": -117.1683,
        "elev": 20,
        "cats": [
          "food"
        ],
        "mins": 25,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "food",
        "address": "W Date St, Little Italy, San Diego",
        "blurb": "California's biggest Little Italy — the Saturday Mercato farmers market, espresso bars and the Piazza della Famiglia."
      },
      {
        "name": "Waterfront Park & County Building",
        "lat": 32.7217,
        "lng": -117.1717,
        "elev": 5,
        "cats": [
          "nature",
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "address": "1600 Pacific Hwy, San Diego",
        "blurb": "Lawns and long splash fountains in front of the 1938 County Administration Center — a calm bay-view pause by the harbour."
      },
      {
        "name": "San Diego Central Library",
        "lat": 32.7085,
        "lng": -117.1544,
        "elev": 15,
        "cats": [
          "architecture"
        ],
        "mins": 20,
        "visitTypicalMin": 45,
        "visitQuickMin": 25,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "330 Park Blvd, San Diego",
        "blurb": "A domed reading room on the 9th floor with bay views, in the East Village's landmark library tower."
      },
      {
        "name": "Timken Museum of Art",
        "lat": 32.7321,
        "lng": -117.1497,
        "elev": 118,
        "cats": [
          "art"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 30,
        "entryCost": 0,
        "visitKind": "free-indoor",
        "address": "1500 El Prado, Balboa Park, San Diego",
        "blurb": "'The jewel box of Balboa Park' — Rembrandt, Rubens and Russian icons, always free and never crowded."
      },
      {
        "name": "Japanese Friendship Garden",
        "lat": 32.7298,
        "lng": -117.15,
        "elev": 105,
        "cats": [
          "nature"
        ],
        "mins": 25,
        "visitTypicalMin": 60,
        "visitQuickMin": 35,
        "entryCost": 14,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://www.niwa.org/visit",
        "address": "2215 Pan American E Rd, Balboa Park, San Diego",
        "blurb": "Sixteen acres of koi ponds, stone lanterns and a canyon trail in the park's lower garden — the quietest corner of Balboa."
      },
      {
        "name": "Petco Park & Park at the Park",
        "lat": 32.7073,
        "lng": -117.1569,
        "elev": 12,
        "cats": [
          "architecture",
          "views"
        ],
        "mins": 20,
        "visitTypicalMin": 30,
        "visitQuickMin": 15,
        "entryCost": 0,
        "visitKind": "outdoor",
        "costNote": "Park at the Park is free on non-game days",
        "address": "100 Park Blvd, San Diego",
        "blurb": "A ballpark woven into the East Village — the Western Metal Supply building is part of the foul line; the grass hill beyond centre field is a public park."
      },
      {
        "name": "Mingei International Museum",
        "lat": 32.7312,
        "lng": -117.1511,
        "elev": 118,
        "cats": [
          "art"
        ],
        "mins": 30,
        "visitTypicalMin": 90,
        "visitQuickMin": 45,
        "entryCost": 15,
        "visitKind": "ticketed-indoor",
        "ticketUrl": "https://mingei.org/visit",
        "address": "1439 El Prado, Balboa Park, San Diego",
        "blurb": "Folk art and design from 140 countries in the House of Charm on the Plaza de Panama — joyful, handmade and beautifully shown."
      }
    ]
  }
};
