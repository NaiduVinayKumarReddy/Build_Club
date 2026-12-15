-- BUILD CLUB — Seed Data for Development & Initial Production Setup
-- Run after 0001_initial_schema.sql

insert into public.club_settings (
  id, club_name, tagline, institution_name, institution_location, contact_email, membership_open, membership_cohort_label
) values (
  1,
  'BUILD CLUB',
  'IDEAS DON''T BUILD THEMSELVES. WE DO.',
  'Vishnu Institute of Technology',
  'Bhimavaram, Andhra Pradesh, India',
  '[Placeholder: buildclub@vishnu.edu.in]',
  true,
  '[Placeholder: Current Academic Cohort]'
) on conflict (id) do nothing;

insert into public.events (
  slug, title, summary, description, category, status, registration_status,
  event_date_label, venue, eligibility, capacity, registered_count, cover_image,
  schedule, requirements, featured, is_published
) values
(
  'vishnu-24-hour-hardware-code-jam',
  'Vishnu 24-Hour Hardware & Code Jam',
  'Form a squad of 2–4 builders, pick a real campus or open-hardware challenge, and ship a working demo in 24 hours.',
  'Our flagship studio sprint brings together students from CSE, ECE, EEE, Mechanical, and IT around shared workbenches. Teams move from rapid scoping through PCB breadboarding, firmware bring-up, and full-stack integration to live studio demos.',
  'Hackathon',
  'upcoming',
  'open',
  '[Placeholder: Upcoming Date & Time]',
  '[Placeholder: Campus Innovation Lab / Auditorium]',
  'All VIT Students (1st–4th Year)',
  80,
  42,
  '/images/event-hackathon.jpg',
  '[{"time":"09:30 IST","title":"Check-in & Problem Framing","detail":"Squad formation and bench assignment."},{"time":"10:00 IST (Day 2)","title":"Live Studio Demo Floor","detail":"Working prototype demonstrations."}]'::jsonb,
  '["Laptop with Git installed","Valid VIT student ID card"]'::jsonb,
  true,
  true
),
(
  'custom-pcb-design-with-kicad',
  'Custom PCB Design with KiCad',
  'Hands-on schematic capture, 2-layer routing, DRC verification, and Gerber export for your first custom board.',
  'Take an ESP32 sensor carrier schematic from symbol placement to a fabrication-ready 2-layer PCB layout.',
  'Workshop',
  'upcoming',
  'closing_soon',
  '[Placeholder: Upcoming Saturday, 14:00 IST]',
  '[Placeholder: Electronics Prototyping Bench]',
  'Open to all branches',
  40,
  35,
  '/images/project-mesh.jpg',
  '[{"time":"14:00 IST","title":"Schematic & 2-Layer Routing","detail":"From symbols to Gerbers."}]'::jsonb,
  '["Install KiCad 8 prior to session","Bring a mouse"]'::jsonb,
  false,
  true
)
on conflict (slug) do nothing;

insert into public.projects (
  slug, title, tagline, description, category, status, contributors, technologies, cover_image, build_notes, featured, is_published
) values
(
  'modular-campus-rover-v2',
  'Modular Campus Rover v2',
  'Carbon-aluminum 4WD rover platform built for autonomous navigation experiments, LiDAR mapping, and real-time telemetry.',
  'Designed and machined inside BUILD CLUB as a shared robotics testbed for Vishnu Institute of Technology students.',
  'Robotics & Hardware',
  'Active Build',
  '["[Placeholder: Robotics Squad Lead]","[Placeholder: Embedded Contributor]"]'::jsonb,
  '["ROS2","ESP32","KiCad","Fusion 360"]'::jsonb,
  '/images/project-rover.jpg',
  'Revision 2 consolidated motor drivers and IMU telemetry onto a 4-layer distribution board.',
  true,
  true
),
(
  'lora-campus-weather-mesh',
  'LoRa Campus Weather Mesh',
  'Low-power solar-assisted sub-GHz telemetry nodes transmitting micro-climate readings across campus blocks.',
  'A distributed environmental sensor network built to test long-range sub-GHz communication.',
  'IoT & Embedded',
  'Prototype',
  '["[Placeholder: ECE & CSE Squad]"]'::jsonb,
  '["ESP32","LoRa SX1262","KiCad","C++"]'::jsonb,
  '/images/project-mesh.jpg',
  'Preliminary line-of-sight testing across campus blocks completed.',
  true,
  true
),
(
  'kinetic-light-sculpture',
  'Kinetic Light Sculpture',
  'Suspended mechanical truss of brushed aluminum arms, translucent orange acrylic fins, and warm ceramic diffusers.',
  'An interdisciplinary creative-technology artifact blending mechanical linkage design and procedural light choreography.',
  'Creative Tech',
  'Shipped',
  '["[Placeholder: Creative Tech Group]"]'::jsonb,
  '["Three.js","DMX512","Stepper Control","GLSL"]'::jsonb,
  '/images/project-kinetic.jpg',
  'Laser-cut 5mm translucent orange acrylic fins paired with anodized petrol-green brackets.',
  true,
  true
)
on conflict (slug) do nothing;
