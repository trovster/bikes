export interface Bike {
  id: string;
  brand: string;
  model: string;
  category: string;
  accent: string;
  paint: string;
  headline: string;
  description: string;
  source: string;
}

export const bikes: readonly Bike[] = [
  {
    id: "santa-cruz-solo",
    brand: "Santa Cruz",
    model: "Solo",
    category: "Trail / Full suspension",
    accent: "#ff713d",
    paint: "#ff641b",
    headline: "The one that stayed.",
    description:
      "Playful geometry. Just enough travel. My original 2013 Solo — and still the best bike I’ve owned.",
    source: "santa-cruz-solo",
  },
  {
    id: "orbea-wild-fs",
    brand: "Orbea",
    model: "Wild FS",
    category: "Electric / Mountain",
    accent: "#a5bdab",
    paint: "#53675a",
    headline: "More miles. More smiles.",
    description:
      "An electric mountain bike with far more capability than I need. A little assistance goes a long way.",
    source: "going-electric",
  },
  {
    id: "canyon-roadlite",
    brand: "Canyon",
    model: "Roadlite",
    category: "Road / Endurance",
    accent: "#e8e5dc",
    paint: "#eeeeea",
    headline: "Finding a different pace.",
    description:
      "Bought in 2011 to help with recovery and fitness. More than 8,000 miles later, a love of road cycling stuck.",
    source: "road-cycling",
  },
  {
    id: "van-rysel-grvl-af",
    brand: "Van Rysel",
    model: "GRVL AF",
    category: "Gravel / Adventure",
    accent: "#efa9bd",
    paint: "#c56b8d",
    headline: "Take the long way home.",
    description:
      "A simple aluminium gravel bike for getting back out in 2026. Made for exploring the lanes around Lincolnshire.",
    source: "gone-gravelling",
  },
  {
    id: "timetry-dirt-jump",
    brand: "Timetry",
    model: "Dirt Jump",
    category: "Dirt jump / Singlespeed",
    accent: "#e4dec9",
    paint: "#ecece6",
    headline: "A little more airtime.",
    description:
      "After a few visits to the local dirt jumps, I wanted something between a trail bike and a BMX. This is it.",
    source: "bikes",
  },
  {
    id: "stanton-slackline",
    brand: "Stanton",
    model: "Slackline",
    category: "Trail / Steel hardtail",
    accent: "#b0b7c6",
    paint: "#737b87",
    headline: "Keeping things simple.",
    description:
      "A British steel hardtail for muddy winter trails. Less maintenance, a playful ride, and plenty of character.",
    source: "bikes",
  },
  {
    id: "blank-ammo-bmx",
    brand: "Blank",
    model: "Ammo",
    category: "BMX / Street",
    accent: "#c4c5ce",
    paint: "#a8a9b4",
    headline: "Small wheels. Big lessons.",
    description:
      "A brief adventure into BMX. A few rides, one broken ankle, and a story I won’t forget.",
    source: "a-bmx-story",
  },
  {
    id: "charge-plug",
    brand: "Charge",
    model: "Plug",
    category: "City / Singlespeed",
    accent: "#e7e4d9",
    paint: "#e2e4de",
    headline: "One gear. Just ride.",
    description:
      "A simple singlespeed for the commute, with the occasional 23-mile club recovery ride thrown in.",
    source: "bikes",
  },
  {
    id: "lapierre-zesty-silver",
    brand: "Lapierre",
    model: "Zesty 314",
    category: "Trail / Silver edition",
    accent: "#f47878",
    paint: "#c5c7c9",
    headline: "The full-suspension beginning.",
    description:
      "My first full-suspension bike with decent Fox suspension. The trails suddenly felt a lot more comfortable.",
    source: "bikes",
  },
  {
    id: "lapierre-zesty-black",
    brand: "Lapierre",
    model: "Zesty 314",
    category: "Trail / Black & gold",
    accent: "#d9b879",
    paint: "#29292a",
    headline: "Back for another lap.",
    description:
      "The next chapter of my Zesty years. A newer model, this time in black and gold.",
    source: "bikes",
  },
  {
    id: "canyon-nerve-al-fr",
    brand: "Canyon",
    model: "Nerve",
    category: "Mountain / Full suspension",
    accent: "#ec7773",
    paint: "#38383a",
    headline: "At home on the Chase.",
    description:
      "A capable, well-specced mountain bike for the trails at Cannock Chase. The bike before the Solo.",
    source: "bikes",
  },
  {
    id: "mondraker-finalist-pro-sl",
    brand: "Mondraker",
    model: "Finalist",
    category: "Cross-country / Hardtail",
    accent: "#7fb6e7",
    paint: "#c2c6cf",
    headline: "A return to my roots.",
    description:
      "A sleek cross-country hardtail for the more sedate trails. An experiment in going back to basics.",
    source: "bikes",
  },
];

export const bikeImage = (bike: Bike) => `/bikes/${bike.id}.webp`;
export const bikeName = (bike: Bike) => `${bike.brand} ${bike.model}`;
