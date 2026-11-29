// Single source of truth for the portfolio copy. Everything here is public by design:
// identity, skills and general areas of experience. No products, clients or project names.

export const site = {
  name: 'IZOO',
  brand: 'CX3 Development',
  url: 'https://izoo-dev.github.io',
  title: 'IZOO / Software developer at CX3 Development',
  description:
    'IZOO is a software developer at CX3 Development, building FiveM and QBCore resources in Lua, Node.js and Python backends, Discord tooling and desktop utilities.',
  github: { login: 'Izoo-dev', url: 'https://github.com/Izoo-dev' },
  website: 'https://cx3dev.com',
  discord: 'https://discord.gg/cx3',
};

export const nav = [
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'activity', label: 'Activity' },
  { id: 'contact', label: 'Contact' },
];

export const skills = [
  {
    key: 'languages',
    name: 'Languages',
    note: 'Day-to-day code, from game scripts to services',
    items: [
      { label: 'Lua', icon: 'lua' },
      { label: 'JavaScript', icon: 'javascript' },
      { label: 'Python', icon: 'python' },
      { label: 'HTML', icon: 'html' },
      { label: 'CSS', icon: 'css' },
    ],
  },
  {
    key: 'platforms',
    name: 'Platforms',
    note: 'Where the code runs',
    items: [
      { label: 'FiveM', icon: 'fivem' },
      { label: 'QBCore', icon: 'qbcore' },
      { label: 'Node.js', icon: 'nodejs' },
      { label: 'Discord.js', icon: 'discordjs' },
    ],
  },
  {
    key: 'data',
    name: 'Data and services',
    note: 'Storage and the interfaces around it',
    items: [
      { label: 'MySQL', icon: 'mysql' },
      { label: 'REST APIs', icon: 'api' },
      { label: 'Backend development', icon: 'backend' },
    ],
  },
  {
    key: 'engineering',
    name: 'Engineering',
    note: 'The work around the code',
    items: [
      { label: 'Desktop applications', icon: 'desktop' },
      { label: 'Automation', icon: 'automation' },
      { label: 'Server management', icon: 'server' },
      { label: 'Performance optimization', icon: 'performance' },
      { label: 'Software development', icon: 'software' },
    ],
  },
];

export const experience = [
  {
    title: 'FiveM server development',
    body: 'Client and server resources in Lua on QBCore: gameplay systems, framework integration, event design and NUI interfaces in HTML, CSS and JavaScript.',
    tags: ['Lua', 'QBCore', 'NUI'],
  },
  {
    title: 'Backend services and APIs',
    body: 'Node.js and Python services, REST APIs and MySQL schemas that connect game servers, websites and community tools.',
    tags: ['Node.js', 'Python', 'MySQL'],
  },
  {
    title: 'Discord bots',
    body: 'Discord.js bots for community operations: onboarding, moderation, server status and bridges between the game server and the community.',
    tags: ['Discord.js'],
  },
  {
    title: 'Desktop applications and automation',
    body: 'Desktop utilities and scripts for deployment, backups, logs and the other repetitive work that comes with running servers.',
    tags: ['Desktop', 'Automation'],
  },
  {
    title: 'Server management and performance',
    body: 'Keeping long-running servers stable: profiling resources, cutting tick and query cost, and making failures visible before players notice them.',
    tags: ['Profiling', 'Operations'],
  },
];

// Approved public projects only. Leave empty until a project is explicitly approved for
// publication; the Projects section and its navigation link stay hidden while this is empty.
export type Project = { name: string; summary: string; url: string; license: string; tags: string[] };
export const projects: Project[] = [];

export const contact = [
  { label: 'Discord', value: 'discord.gg/cx3', href: 'https://discord.gg/cx3', icon: 'discord', note: 'Fastest reply' },
  { label: 'Website', value: 'cx3dev.com', href: 'https://cx3dev.com', icon: 'web', note: 'CX3 Development' },
  { label: 'GitHub', value: 'github.com/Izoo-dev', href: 'https://github.com/Izoo-dev', icon: 'github', note: 'Public code' },
];

export const shell = {
  whoami: [
    ['cmd', 'whoami'],
    ['out', 'izoo  /  software developer, CX3 Development'],
    ['dim', 'github  Izoo-dev  since 2022'],
  ],
  stack: [
    ['cmd', 'stack --list'],
    ['key', 'lang     ', 'lua  javascript  python  html  css'],
    ['key', 'runtime  ', 'fivem  qbcore  node.js  discord.js'],
    ['key', 'data     ', 'mysql  rest'],
  ],
  focus: [
    ['cmd', 'focus'],
    ['out', 'fivem resources, backends, discord tooling,'],
    ['out', 'desktop utilities, automation, performance'],
  ],
  contact: [
    ['cmd', 'contact'],
    ['key', 'discord  ', 'discord.gg/cx3'],
    ['key', 'web      ', 'cx3dev.com'],
  ],
} as const;
