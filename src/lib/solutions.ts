export type Status = "Live" | "In use" | "Ready to deploy" | "In development" | "Coming soon";

export type Category =
  | "AI & Communication"
  | "Business & CRM"
  | "IT & Support"
  | "HR & People"
  | "Admin & Operations"
  | "Inventory";

export type Solution = {
  slug: string;
  name: string;
  subtitle: string;
  category: Category;
  status: Status;
  icon: string;
  summary: string;
  features: string[];
  tech: string[];
  featured?: boolean;
};

export const solutions: Solution[] = [
  {
    slug: "oneapp",
    name: "OneApp",
    subtitle: "Unified AI Inbox",
    category: "AI & Communication",
    status: "In use",
    icon: "inbox",
    featured: true,
    summary:
      "A view-only unified inbox that brings Gmail, Outlook mail and calendar, WhatsApp, SMS and Telegram into one screen - with automatic AI summaries of every incoming message.",
    features: [
      "All email and message channels in a single display",
      "Automatic LLM summaries of emails and messages",
      "Administration module to manage credentials for each channel",
      "Role-based access: superadmin, admin and normal user",
      "Read-only by design - never sends or replies on connected accounts",
    ],
    tech: ["React", "Node.js", "LLM summarisation"],
  },
  {
    slug: "news-email-hub",
    name: "News & Email Hub",
    subtitle: "Mailbox summaries and daily headlines",
    category: "AI & Communication",
    status: "Ready to deploy",
    icon: "news",
    featured: true,
    summary:
      "Automatically summarises an official mailbox and collects the top ten headlines from Indian business newspapers on a schedule, delivered as ready-to-share files.",
    features: [
      "Email summary of an official mailbox using multiple LLMs",
      "Top ten newspaper headlines with clickable links",
      "Scheduled runs at a set date and time, with all data saved",
      "Output as Word or Excel files; WhatsApp delivery planned",
    ],
    tech: ["React", "Node.js", "IMAP", "Gemini / Claude / OpenAI"],
  },
  {
    slug: "asha-ai-interviewer",
    name: "Asha - AI Virtual Interviewer",
    subtitle: "Candidate interviews, hands-free",
    category: "AI & Communication",
    status: "In development",
    icon: "mic",
    featured: true,
    summary:
      "A virtual interviewer asks candidates a stored question set by camera and microphone, records the session and sends HR a summary with a recommendation.",
    features: [
      "Question sets kept per post - HR, Admin, IT, Accounts, Credit Analyst and more",
      "Candidate video and audio recorded and retained for 15 days",
      "Summary with suggestion sent to HR and the Director",
      "Multiple Indian languages; roles for superadmin, admin and HR",
      "Runs on local AI (Ollama) - no cloud token cost",
    ],
    tech: ["React", "Node.js", "3D avatar", "Local AI (Ollama)"],
  },
  {
    slug: "ai-calling-agent",
    name: "AI Calling Agent",
    subtitle: "Voice automation",
    category: "AI & Communication",
    status: "Coming soon",
    icon: "phone",
    summary:
      "An AI voice agent that places phone calls to people on instruction, as part of automating the wider workspace.",
    features: ["Place calls on instruction", "Reduce routine manual calling effort"],
    tech: ["AI voice agent"],
  },
  {
    slug: "crm-reporting-dashboard",
    name: "CRM & Reporting Dashboard",
    subtitle: "Customers, leads and reports in one place",
    category: "Business & CRM",
    status: "Live",
    icon: "chart",
    featured: true,
    summary:
      "A central web application for managing customer relationships and generating business reports - built for LAN first and now published online for access from anywhere.",
    features: [
      "Manage customer and lead records in one place",
      "Generate management and activity reports",
      "Access the system online from any location",
      "Android app that syncs with the web version - planned",
    ],
    tech: ["Python Flask", "Web dashboard", "Cloud hosted"],
  },
  {
    slug: "two-pager-generator",
    name: "2-Pager Generator",
    subtitle: "Company profiles in minutes",
    category: "Business & CRM",
    status: "Ready to deploy",
    icon: "doc",
    summary:
      "Generates standard two-page company profiles from a company name or a format file, supporting financial due-diligence and research work.",
    features: [
      "Create 2-Pager company profiles from just a company name",
      "Uses a standard Word format with bullet-point sections",
      "Output as Word (default) or Excel",
      "Roles for superadmin, admin and normal user; data export and restore",
    ],
    tech: ["React", "Node.js", "Multiple LLMs"],
  },
  {
    slug: "it-helpdesk",
    name: "MY IT Tool",
    subtitle: "IT ticketing and helpdesk",
    category: "IT & Support",
    status: "Ready to deploy",
    icon: "ticket",
    featured: true,
    summary:
      "A helpdesk system that lets employees log technical issues and lets the IT team track and resolve them with full accountability.",
    features: [
      "Role-based login for users, IT staff and administrators",
      "Ticket logging with file attachments",
      "Email and notification hooks for ticket updates",
      "Automatic backups of ticket data",
    ],
    tech: ["Web application", "Role-based access", "Automatic backups"],
  },
  {
    slug: "hrms",
    name: "HRMS",
    subtitle: "Human resource management system",
    category: "HR & People",
    status: "Ready to deploy",
    icon: "people",
    featured: true,
    summary:
      "A complete in-house system to manage employee information and HR processes such as attendance, leave and payroll.",
    features: [
      "Employee records, attendance check-in/out and leave approval workflow",
      "Payroll processing and employee self-service portal",
      "Dashboard, reports, audit logs and backup/restore",
      "Role-based access for admin, manager and employee",
    ],
    tech: ["React", "Node.js / Flask"],
  },
  {
    slug: "hr-web-portal",
    name: "HR Web Portal",
    subtitle: "Employee self-service portal",
    category: "HR & People",
    status: "Ready to deploy",
    icon: "id",
    summary:
      "A self-contained HR web portal for employee details, leave requests and staff communication.",
    features: [
      "Employee details, leave requests and reports",
      "Notice board and birthday reminders",
      "Four roles: Super Admin, Admin, HR Manager, Employee/Viewer",
      "Administration: backup/restore and account management",
    ],
    tech: ["React + Vite", "Node.js / Express"],
  },
  {
    slug: "myadmindesk",
    name: "MyAdminDesk",
    subtitle: "Admin department management",
    category: "Admin & Operations",
    status: "Live",
    icon: "desk",
    featured: true,
    summary:
      "One place for the admin department to manage AMC contracts, stationery, mobile SIM cards and insurance records - with expiry tracking and role-based access.",
    features: [
      "AMC records: location, service, vendor, period, expiry and renewal; CSV bulk import",
      "Stationery inventory and mobile SIM card assignments",
      "Car and life insurance records, amounts in Indian Rupees",
      "Dashboard with records summary, quick actions and recent activity",
      "Three roles - superadmin, admin and view/manage user - plus backup and restore",
    ],
    tech: ["React 18", "Node.js / Express", "REST API"],
  },
  {
    slug: "office-admin-app",
    name: "Office Admin App",
    subtitle: "Office administration with expiry alerts",
    category: "Admin & Operations",
    status: "Ready to deploy",
    icon: "bell",
    summary:
      "Office administration covering stationery, car insurance, maintenance and telecom, with automatic expiry alerts.",
    features: [
      "Modules for stationery, car insurance, maintenance and telecom",
      "Dashboard with expiry alerts and CSV/Excel export",
      "Search, filter and sort; file attachments",
      "Reports and administration: data export, restore and logs",
    ],
    tech: ["React", "Node.js"],
  },
  {
    slug: "contact-manager",
    name: "Contact Manager",
    subtitle: "Business contact directory",
    category: "Admin & Operations",
    status: "Ready to deploy",
    icon: "book",
    summary:
      "Store and organise business contacts so they can be searched and reused quickly across the office network.",
    features: [
      "Alphabetical A-Z navigation and real-time search",
      "Add, edit and delete contacts",
      "Import from and export to Excel",
      "Mobile responsive; access from any device on the network",
    ],
    tech: ["Node.js / Express", "Responsive web UI"],
  },
  {
    slug: "stockos",
    name: "StockOS",
    subtitle: "Inventory management",
    category: "Inventory",
    status: "Ready to deploy",
    icon: "box",
    summary: "A desktop inventory management application for tracking stock items and their movement.",
    features: [
      "Maintain item and stock records",
      "Track stock in and stock out",
      "Runs as a standalone desktop application",
    ],
    tech: ["Electron desktop app"],
  },
];

export const categories: Category[] = [
  "AI & Communication",
  "Business & CRM",
  "IT & Support",
  "HR & People",
  "Admin & Operations",
  "Inventory",
];

export const getSolution = (slug: string) => solutions.find((s) => s.slug === slug);
