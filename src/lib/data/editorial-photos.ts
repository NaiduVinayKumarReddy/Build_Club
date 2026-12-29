import type { GalleryItem } from "@/lib/types/domain";

type EditorialPhoto = Pick<GalleryItem, "id" | "title" | "category" | "caption" | "media_url"> & {
  alt: string;
};

const photo = (
  file: string,
  title: string,
  category: GalleryItem["category"],
  caption: string,
  alt: string
): EditorialPhoto => ({
  id: file,
  title,
  category,
  caption,
  alt,
  media_url: `/images/editorial/${file}.webp`,
});

export const EDITORIAL_PHOTOS = {
  tables: photo(
    "workshop-tables",
    "Nexora 2.2",
    "Hackathons",
    "Nexora 2.2 event — Hackathons",
    "Nexora 2.2 collaborative hackathon tables with laptops and hardware prototypes"
  ),
  rover: photo(
    "rover-chassis",
    "Autonomous Rover Chassis",
    "Hardware Builds",
    "Hardware Builds — Robotics & Sensors",
    "Autonomous rover prototype with aluminum frame and sensors on workbench"
  ),
  soldering: photo(
    "soldering-bench",
    "PCB & Soldering Bench",
    "Workshops",
    "Workshops — Electronics & Testing",
    "Soldering station, green PCB, and oscilloscope in electronics workshop"
  ),
  workbench: photo(
    "open-workbench",
    "Open Workbench Session",
    "Studio Life",
    "Studio Life — Shared Lab Table",
    "Shared engineering workbench with robotics chassis, circuit boards, and multimeter"
  ),
  fabrication: photo(
    "cad-fabrication",
    "CAD & 3D Fabrication",
    "Hardware Builds",
    "Hardware Builds — Mechanical Enclosures",
    "3D printer, calipers, and mechanical sketches on workshop desk"
  ),
} as const;

/** Shown in the gallery until the first photo is published in the CMS. */
export const DEFAULT_GALLERY: GalleryItem[] = Object.values(EDITORIAL_PHOTOS).map((item) => ({
  id: item.id,
  title: item.title,
  caption: item.caption,
  category: item.category,
  media_type: "image",
  media_url: item.media_url,
  thumbnail_url: null,
  captured_label: "",
  aspect_ratio: "landscape",
  featured: false,
  is_published: true,
  created_at: "",
}));
