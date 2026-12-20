import {
  FaBuilding,
  FaBullhorn,
  FaClipboardCheck,
  FaLock,
  FaPlug,
  FaRegMoneyBillAlt,
  FaUser,
  FaUsersCog,
} from "react-icons/fa";

export const settingsItems = [
  {
    category: "Company",
    title: "Your profile",
    description: "Your name and profile picture.",
    link: "/dashboard/settings/profile",
    icon: <FaUser size={18} />,
  },
  {
    category: "Company",
    title: "Business",
    description: "Legal details, logo and the company contact.",
    link: "/dashboard/settings/organization",
    icon: <FaBuilding size={18} />,
  },
  {
    category: "Company",
    title: "Feed and celebrations",
    description: "Birthdays, work anniversaries, welcomes, shoutouts and company values.",
    link: "/dashboard/settings/announcements",
    icon: <FaBullhorn size={18} />,
  },
  {
    category: "Company",
    title: "Integrations",
    description: "Google and Outlook calendars, Slack and calendar links.",
    link: "/dashboard/settings/integrations",
    icon: <FaPlug size={18} />,
  },
  {
    category: "Reimbursements",
    title: "Reimbursement approvals",
    description: "Who approves reimbursement requests.",
    link: "/dashboard/settings/expense-configuration",
    icon: <FaRegMoneyBillAlt size={18} />,
  },
  {
    category: "Security",
    title: "Team and security",
    description: "Users, roles and two-step sign-in.",
    link: "/dashboard/settings/access-control",
    icon: <FaUsersCog size={18} />,
  },
  {
    category: "Security",
    title: "Permissions",
    description: "What each role is allowed to do.",
    link: "/dashboard/settings/permissions",
    icon: <FaLock size={18} />,
  },
  {
    category: "Security",
    title: "Audit logs",
    description: "A record of changes and sign-ins.",
    link: "/dashboard/settings/audit-logs",
    icon: <FaClipboardCheck size={18} />,
  },
];
