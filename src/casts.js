import {gifts} from './older.js'
import {treasures} from './blacktide.js'
const relics=['Top Hat','Champagne','Gold Bar','Microphone','Limousine','Chandelier','Briefcase','Roulette','Trophy',
 'Spyglass','Treasure Map','Lantern','Rum Barrel','Boarding Hook','Galleon','Parrot','Black Flag','Lifebuoy',
 'Trident','Conch','Starfish','Tentacle','Lighthouse','Coral Crown','Message in a Bottle','Shark','Whale']
const styles=['Cogwheels','Speedometer','Matchstick','Dice Cup','Cowboy Hat','Running Shoe','Snow Globe','Slingshot','Thermometer','Music Box',
 'Mask','Frog','Piggy Bank','Parachute','Abacus','Ice Cream','Sprout','Metronome','Boomerang','Ladder','Rubber Duck','Crash Helmet','Umbrella',
 'Scales','Boxing Glove','Signpost','Binoculars','Shovel','Palette','Printing Press','Crate','Kettlebell','Clipboard','Crystal Ball','Chip Tower',
 'Price Tag','Gift Box','Money Sack','Monocle','Pith Helmet','Truck','Lucky Cat','Camera','Chalkboard','Balloon']
export const newcomers=[...relics,...styles]
// The model that a card shows, by the number that the rules give it
export const models=[...gifts.map(g=>g[1]),...treasures.map(t=>t[1]),...newcomers]
