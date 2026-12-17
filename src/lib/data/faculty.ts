import teamData from "../../../data/team.json";

export type FacultyDivision = "IoT" | "Robotics";

export interface FacultyCoordinator {
  id: string;
  division: FacultyDivision;
  divisionTag: string;
  name: string;
  role: string;
  department: string;
  photo: string | null;
  bio: string;
  focusAreas: string[];
  labName: string;
  email?: string;
}

type RawTeamEntry = {
  id: string;
  name: string;
  role: string;
  team: string;
  photo: string | null;
  bio: string;
  links?: { email?: string };
};

const existingFaculty = (teamData as RawTeamEntry[]).find((m) =>
  /faculty coordinator/i.test(m.role)
);

const resolvedExistingName =
  existingFaculty?.name && !/coming soon|to be announced/i.test(existingFaculty.name)
    ? existingFaculty.name
    : null;

/**
 * Data source for our two Faculty Mentors (IoT & Robotics).
 * Replace `name` and `photo` (e.g. "/images/faculty-iot.webp") when confirmed.
 */
export const FACULTY_COORDINATORS: [FacultyCoordinator, FacultyCoordinator] = [
  {
    id: "fc-iot",
    division: "IoT",
    divisionTag: "IoT & Wireless Devices",
    name: "Name to be announced",
    role: "Faculty Mentor — IoT Projects",
    department: "Dept. of ECE / CSE · Vishnu Institute of Technology",
    photo: null,
    bio: "Helps students connect smart sensors, wireless ESP32 boards, and simple circuit layouts.",
    focusAreas: ["Smart sensors", "Wireless devices", "Circuit boards"],
    labName: "Electronics & IoT Bench",
  },
  {
    id: "fc-robotics",
    division: "Robotics",
    divisionTag: "Robotics & Building",
    name: resolvedExistingName ?? "Name to be announced",
    role: "Faculty Mentor — Robotics Projects",
    department: "Dept. of MECH / EEE · Vishnu Institute of Technology",
    photo: existingFaculty?.photo ?? null,
    bio:
      existingFaculty?.bio ||
      "Guides students building moving robots, motor controls, and 3D-printed parts while keeping lab tools safe.",
    focusAreas: ["Robots & rovers", "Motors & arms", "3D printing"],
    labName: "Robotics & Workshop Bay",
    email: existingFaculty?.links?.email,
  },
];
